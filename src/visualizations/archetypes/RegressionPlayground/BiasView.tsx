import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

export type BiasMode = 'variable-omitida' | 'error-de-medicion';

const MAX_SAMPLES = 600;
const SAMPLES_PER_SECOND = 5;
const INITIAL_SAMPLES = 60;
const QUICK = 200;
const INTERCEPT = 1;
/** True coefficient of x1 in the omitted variable mode. */
const BETA_ONE = 1;
/** True slope in the measurement error mode. */
const BETA_MEASURED = 2;
const JITTER = 0.28;
const X_LIMIT = 3.5;
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

type ErrorTarget = 'x' | 'y';

interface Point {
  x: number;
  y: number;
  /** Second predictor in the omitted variable mode, true predictor value in the measurement mode. */
  other: number;
  /** Response without measurement error. */
  clean: number;
}

interface Draw {
  points: Point[];
  /** Slope of the faulty regression: short model, or observed x. */
  faulty: [number, number];
  /** Slope of the correct regression: long model, or true x. */
  correct: [number, number];
  jitter: [number, number];
}

interface BiasViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: BiasMode;
}

/**
 * Two sources of bias in a slope, shown through repeated samples. In the
 * omitted variable mode y depends on x1 and on a correlated x2, and the short
 * regression on x1 alone centers on beta1 + beta2 rho instead of beta1. In
 * the measurement error mode the predictor is observed with noise and the
 * slope shrinks toward zero by the reliability ratio; noise in the response
 * only widens the spread. The left panel shows the last sample with both
 * fitted lines; the right panel accumulates the slopes of both regressions.
 */
export function BiasView({ config, conceptId, title, mode }: BiasViewProps) {
  const initial = config.valores ?? {};
  const omitted = mode === 'variable-omitida';
  const definitions = useMemo<ParameterDefinition[]>(
    () =>
      omitted
        ? [
            num('rho', 'Correlación entre x₁ y x₂', 'ρ', -0.95, 0.95, 0.05, initial.rho ?? 0.6, 2),
            num('beta2', 'Efecto de la variable omitida', 'β₂', -2, 2, 0.1, initial.beta2 ?? 1.5, 1),
            num('n', 'Observaciones por muestra', 'n', 10, 200, 1, initial.n ?? 50, 0),
          ]
        : [
            {
              type: 'select' as const,
              key: 'donde',
              label: 'Variable medida con error',
              options: [
                { value: 'x', label: 'la explicativa x' },
                { value: 'y', label: 'la respuesta y' },
              ],
              default: initial.donde === 1 ? 'y' : 'x',
            },
            num('error', 'Desviación del error de medición', 'σᵤ', 0, 2, 0.05, initial.error ?? 0.8, 2),
            num('n', 'Observaciones por muestra', 'n', 10, 200, 1, initial.n ?? 50, 0),
          ],
    [omitted, initial.rho, initial.beta2, initial.n, initial.donde, initial.error],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const rho = Number(v.rho ?? 0);
  const beta2 = Number(v.beta2 ?? 0);
  const errorSd = Number(v.error ?? 0);
  const target: ErrorTarget = v.donde === 'y' ? 'y' : 'x';
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Draw => {
      const points: Point[] = [];
      for (let i = 0; i < n; i += 1) {
        if (omitted) {
          const x1 = random.normal(0, 1);
          const x2 = rho * x1 + Math.sqrt(1 - rho * rho) * random.normal(0, 1);
          const y = INTERCEPT + BETA_ONE * x1 + beta2 * x2 + random.normal(0, 1);
          points.push({ x: x1, y, other: x2, clean: y });
        } else {
          const truth = random.normal(0, 1);
          const noise = random.normal(0, errorSd);
          const y = INTERCEPT + BETA_MEASURED * truth + random.normal(0, 1);
          points.push(target === 'x' ? { x: truth + noise, y, other: truth, clean: y } : { x: truth, y: y + noise, other: truth, clean: y });
        }
      }
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const faultyFit = ols(designMatrix([xs]), ys);
      const correctFit = omitted ? ols(designMatrix([xs, points.map((p) => p.other)]), ys) : ols(designMatrix([points.map((p) => p.other)]), points.map((p) => p.clean));
      return {
        points,
        faulty: [faultyFit?.coefficients[0] ?? NaN, faultyFit?.coefficients[1] ?? NaN],
        correct: [correctFit?.coefficients[0] ?? NaN, correctFit?.coefficients[1] ?? NaN],
        jitter: [random.uniform(-JITTER, JITTER), random.uniform(-JITTER, JITTER)],
      };
    },
    [omitted, n, rho, beta2, errorSd, target],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${mode}|${n}|${rho}|${beta2}|${errorSd}|${target}`, draw, {
    max: MAX_SAMPLES,
    rate: SAMPLES_PER_SECOND,
    initial: INITIAL_SAMPLES,
  });
  const mean = (values: number[]) => values.reduce((s, value) => s + value, 0) / Math.max(1, values.length);
  const sd = (values: number[]) => {
    const m = mean(values);
    return Math.sqrt(values.reduce((s, value) => s + (value - m) ** 2, 0) / Math.max(1, values.length - 1));
  };
  const reliability = target === 'x' ? 1 / (1 + errorSd * errorSd) : 1;
  const truth = omitted ? BETA_ONE : BETA_MEASURED;
  const expectedFaulty = omitted ? BETA_ONE + beta2 * rho : BETA_MEASURED * reliability;
  const faultySlopes = samples.map((s) => s.faulty[1]);
  const correctSlopes = samples.map((s) => s.correct[1]);
  const last = samples[samples.length - 1];
  const faultyName = omitted ? 'regresión corta (sin x₂)' : target === 'x' ? 'con x medida' : 'con y medida';
  const correctName = omitted ? 'regresión larga (con x₂)' : 'con los valores verdaderos';
  const spread = Math.max(sd(faultySlopes), sd(correctSlopes), 0.05);
  const low = Math.min(truth, expectedFaulty) - 4 * spread;
  const high = Math.max(truth, expectedFaulty) + 4 * spread;
  const points = last?.points ?? [];
  const yAll = points.map((p) => p.y);
  const yLow = Math.min(-4, ...yAll);
  const yHigh = Math.max(6, ...yAll);
  const description =
    `${samples.length} muestras de ${n} observaciones. Pendiente media ${faultyName}: ${f3(mean(faultySlopes))} (esperada ${f3(expectedFaulty)}); ` +
    `${correctName}: ${f3(mean(correctSlopes))} (verdadera ${f2(truth)}). ` +
    (omitted ? `Correlación ${f2(rho)} y efecto omitido ${f2(beta2)}.` : `Error de medición en ${target} con desviación ${f2(errorSd)}.`);
  const formula = omitted
    ? `\\mathbb{E}[\\tilde\\beta_1] = \\beta_1 + \\beta_2\\,\\delta = ${f2(BETA_ONE)} + (${f2(beta2)})(${f2(rho)}) = ${f2(expectedFaulty)}`
    : target === 'x'
      ? `\\operatorname{plim}\\hat\\beta_1 = \\lambda\\beta_1,\\quad \\lambda = \\frac{\\sigma_{x^*}^2}{\\sigma_{x^*}^2 + \\sigma_u^2} = \\frac{1}{1 + ${f2(errorSd)}^2} = ${f2(reliability)} \\;\\Rightarrow\\; ${f2(expectedFaulty)}`
      : `\\text{error en } y:\\; \\mathbb{E}[\\hat\\beta_1] = \\beta_1 = ${f2(BETA_MEASURED)},\\; \\text{solo crece la varianza}`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: `Pendiente media ${faultyName}`, value: `${f3(mean(faultySlopes))} (esperada ${f3(expectedFaulty)})`, color: DATA_COLORS.secondary },
        { label: `Pendiente media ${correctName}`, value: `${f3(mean(correctSlopes))} (verdadera ${f2(truth)})`, color: DATA_COLORS.primary },
        { label: 'Sesgo esperado', value: f3(expectedFaulty - truth) },
        { label: 'Desviación entre muestras', value: `${f3(sd(faultySlopes))} y ${f3(sd(correctSlopes))}` },
        ...(omitted ? [] : [{ label: 'Razón de confiabilidad λ', value: f2(reliability) }]),
      ]}
      legend={[
        { label: faultyName, color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: correctName, color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Pendiente verdadera', color: DATA_COLORS.muted, shape: 'dashed' as const },
        ...(omitted ? [{ label: 'Observaciones con x₂ > 0', color: DATA_COLORS.tertiary, shape: 'circle' as const }] : []),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={formula} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <FunctionPlot
          xDomain={[-X_LIMIT, X_LIMIT]}
          yDomain={[yLow, yHigh]}
          aspect={0.8}
          xLabel={omitted ? 'x₁' : target === 'x' ? 'x medida' : 'x'}
          label={`Última muestra con las rectas de ambas regresiones. ${description}`}
          curves={[
            { f: (value) => INTERCEPT + truth * value, color: DATA_COLORS.muted, width: 1.5, dashed: true },
            ...(last
              ? [
                  { f: (value: number) => last.faulty[0] + last.faulty[1] * value, color: DATA_COLORS.secondary, width: 2.5 },
                  { f: (value: number) => last.correct[0] + last.correct[1] * value, color: DATA_COLORS.primary, width: 2.5 },
                ]
              : []),
          ]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="y" />}
        >
          {(scales) => (
            <g aria-hidden="true">
              {!omitted &&
                target === 'x' &&
                points.map((p, i) => (
                  <line key={`u${i}`} x1={scales.x(p.other)} x2={scales.x(p.x)} y1={scales.y(p.y)} y2={scales.y(p.y)} stroke={DATA_COLORS.muted} strokeWidth={1} strokeOpacity={0.6} />
                ))}
              {points.map((p, i) => (
                <circle
                  key={i}
                  cx={scales.x(p.x)}
                  cy={scales.y(p.y)}
                  r={3.2}
                  fill={omitted && p.other > 0 ? DATA_COLORS.tertiary : DATA_COLORS.text}
                  fillOpacity={0.65}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={[low, high]}
          yDomain={[-0.6, 1.6]}
          aspect={0.8}
          xLabel="pendiente estimada"
          label={`Pendientes estimadas en cada muestra: arriba ${faultyName}, abajo ${correctName}`}
          curves={[]}
          overlay={(scales) => (
            <g>
              <text x={scales.x(low) + 6} y={scales.y(1.45)} fontSize={12} fill={DATA_COLORS.secondary}>
                {omitted ? 'corta' : target === 'x' ? 'x medida' : 'y medida'}
              </text>
              <text x={scales.x(low) + 6} y={scales.y(0.45)} fontSize={12} fill={DATA_COLORS.primary}>
                {omitted ? 'larga' : 'verdaderos'}
              </text>
            </g>
          )}
        >
          {(scales) => (
            <g aria-hidden="true">
              <line x1={scales.x(truth)} x2={scales.x(truth)} y1={scales.y(-0.6)} y2={scales.y(1.6)} stroke={DATA_COLORS.muted} strokeWidth={1.5} strokeDasharray="5 4" />
              <line x1={scales.x(expectedFaulty)} x2={scales.x(expectedFaulty)} y1={scales.y(0.6)} y2={scales.y(1.4)} stroke={DATA_COLORS.secondary} strokeWidth={2} />
              {samples.map((s, i) => (
                <g key={i}>
                  <circle cx={scales.x(s.faulty[1])} cy={scales.y(1 + s.jitter[0])} r={2.6} fill={DATA_COLORS.secondary} fillOpacity={0.55} />
                  <circle cx={scales.x(s.correct[1])} cy={scales.y(s.jitter[1])} r={2.6} fill={DATA_COLORS.primary} fillOpacity={0.55} />
                </g>
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
