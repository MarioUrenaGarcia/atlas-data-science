import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { ar1Covariance, estimatorCovariances, gls } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols, wls } from '../../../lib/regression/linear.ts';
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
import { ar1Errors } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

export type EfficiencyMode = 'ponderados' | 'generalizados';

const MAX_SAMPLES = 600;
const SAMPLES_PER_SECOND = 5;
const INITIAL_SAMPLES = 60;
const QUICK = 200;
const INTERCEPT = 3;
const SLOPE = 1.5;
const X_MIN = 1;
const X_MAX = 10;
/** Predictor value where the error spread equals sigma in the weighted mode. */
const X_REFERENCE = 5;
/** Vertical jitter of the dots in each strip of estimates. */
const JITTER = 0.28;
/** Fixed seed of the irregular design, so every sample and every visitor share the same predictor values. */
const DESIGN_SEED = 20240611;

type Predictor = 'tendencia' | 'irregular';
const PREDICTOR_LABELS: Record<Predictor, string> = {
  tendencia: 'tendencia en el tiempo',
  irregular: 'predictor irregular',
};

/** Predictor values: equally spaced like a time trend, or independent uniform draws from a fixed generator. */
function designValues(n: number, predictor: Predictor): number[] {
  const random = new Random(DESIGN_SEED);
  return Array.from({ length: n }, (_, i) =>
    predictor === 'tendencia' ? X_MIN + ((X_MAX - X_MIN) * i) / Math.max(1, n - 1) : random.uniform(X_MIN, X_MAX),
  );
}
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

interface Draw {
  y: number[];
  ols: [number, number];
  other: [number, number];
  seOls: number;
  /** Position of the dot inside its strip, drawn once so the cloud does not shimmer. */
  jitter: [number, number];
}

interface EfficiencyViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: EfficiencyMode;
}

/**
 * Ordinary against weighted or generalized least squares through repeated
 * samples on a fixed design. In the weighted mode the error spread grows
 * like x^gamma and the weights are 1 / x^(2 gamma); in the generalized mode
 * the errors of a time trend follow an AR(1) process with known rho. The
 * left panel shows the last sample with both fitted lines; the right one
 * accumulates the slope estimates of each method around the true slope.
 * Both methods are unbiased, but the cloud of the second one is narrower,
 * and with autocorrelation the standard error that least squares reports is
 * smaller than its true spread.
 */
export function EfficiencyView({ config, conceptId, title, mode }: EfficiencyViewProps) {
  const initial = config.valores ?? {};
  const weighted = mode === 'ponderados';
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      ...(weighted
        ? []
        : [
            {
              type: 'select' as const,
              key: 'predictor',
              label: 'Predictor',
              options: (Object.keys(PREDICTOR_LABELS) as Predictor[]).map((value) => ({ value, label: PREDICTOR_LABELS[value] })),
              default: initial.predictor === 1 ? 'irregular' : 'tendencia',
            },
          ]),
      weighted
        ? num('gamma', 'Exponente de la dispersión', 'γ', 0, 2, 0.1, initial.gamma ?? 1.5, 1)
        : num('rho', 'Autocorrelación de los errores', 'ρ', -0.9, 0.95, 0.05, initial.rho ?? 0.8, 2),
      num('n', 'Observaciones por muestra', 'n', 8, 100, 1, initial.n ?? 30, 0),
      num('ruido', 'Desviación de referencia del error', 'σ', 0.2, 4, 0.1, initial.ruido ?? 1.5, 1),
    ],
    [weighted, initial.predictor, initial.gamma, initial.rho, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const predictor: Predictor = !weighted && v.predictor === 'irregular' ? 'irregular' : 'tendencia';
  const gamma = Number(v.gamma ?? 0);
  const rho = Number(v.rho ?? 0);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const xs = useMemo(() => designValues(n, predictor), [n, predictor]);
  const sds = useMemo(() => xs.map((x) => (weighted ? sigma * (x / X_REFERENCE) ** gamma : sigma)), [xs, weighted, sigma, gamma]);
  const x = useMemo(() => designMatrix([xs]), [xs]);
  const covariance = useMemo(
    () => (weighted ? sds.map((s, i) => sds.map((_, j) => (i === j ? s * s : 0))) : ar1Covariance(n, rho).map((row) => row.map((c) => c * sigma * sigma))),
    [weighted, sds, n, rho, sigma],
  );
  const exact = useMemo(() => estimatorCovariances(x, covariance), [x, covariance]);
  const correlation = useMemo(() => ar1Covariance(n, rho), [n, rho]);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Draw => {
      const errors = weighted ? sds.map((s) => random.normal(0, s)) : ar1Errors(random, n, rho, sigma);
      const y = xs.map((value, i) => INTERCEPT + SLOPE * value + (errors[i] ?? 0));
      const plain = ols(x, y);
      const better = weighted ? wls(x, y, sds.map((s) => 1 / (s * s))) : gls(x, y, correlation);
      return {
        y,
        ols: [plain?.coefficients[0] ?? NaN, plain?.coefficients[1] ?? NaN],
        other: [better?.coefficients[0] ?? NaN, better?.coefficients[1] ?? NaN],
        seOls: plain?.standardErrors[1] ?? NaN,
        jitter: [random.uniform(-JITTER, JITTER), random.uniform(-JITTER, JITTER)],
      };
    },
    [weighted, sds, n, rho, sigma, xs, x, correlation],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${mode}|${predictor}|${n}|${gamma}|${rho}|${sigma}`, draw, { max: MAX_SAMPLES, rate: SAMPLES_PER_SECOND, initial: INITIAL_SAMPLES });
  const mean = (values: number[]) => values.reduce((s, value) => s + value, 0) / Math.max(1, values.length);
  const sd = (values: number[]) => {
    const m = mean(values);
    return Math.sqrt(values.reduce((s, value) => s + (value - m) ** 2, 0) / Math.max(1, values.length - 1));
  };
  const olsSlopes = samples.map((s) => s.ols[1]);
  const otherSlopes = samples.map((s) => s.other[1]);
  const sdOls = Math.sqrt(exact?.ols[1]?.[1] ?? NaN);
  const sdOther = Math.sqrt(exact?.gls[1]?.[1] ?? NaN);
  const sdReported = Math.sqrt(exact?.olsReported[1]?.[1] ?? NaN);
  const last = samples[samples.length - 1];
  const name = weighted ? 'MCP' : 'MCG';
  const span = Math.max(4 * sdOls, 4 * sdOther, 0.05);
  const slopeDomain: [number, number] = [SLOPE - span, SLOPE + span];
  const yValues = last?.y ?? xs.map((value) => INTERCEPT + SLOPE * value);
  const yLow = Math.min(...yValues, INTERCEPT + SLOPE * X_MIN);
  const yHigh = Math.max(...yValues, INTERCEPT + SLOPE * X_MAX);
  const yPad = (yHigh - yLow) * 0.1 || 1;
  const maxSd = Math.max(...sds);
  const description =
    `${samples.length} muestras de ${n} observaciones ${weighted ? `con dispersión proporcional a x elevado a ${f2(gamma)}` : `con ${PREDICTOR_LABELS[predictor]} y errores AR(1) de autocorrelación ${f2(rho)}`}. ` +
    `Desviación de la pendiente entre muestras: mínimos cuadrados ordinarios ${f3(sd(olsSlopes))} (exacta ${f3(sdOls)}), ${name} ${f3(sd(otherSlopes))} (exacta ${f3(sdOther)}). ` +
    `Error estándar que reportan los mínimos cuadrados ordinarios en promedio ${f3(mean(samples.map((s) => s.seOls)))}.`;
  const formula = weighted
    ? `\\hat{\\boldsymbol\\beta}_{\\text{MCP}} = (\\mathbf{X}^\\top\\mathbf{W}\\mathbf{X})^{-1}\\mathbf{X}^\\top\\mathbf{W}\\mathbf{y},\\; w_i = \\frac{1}{x_i^{${f2(2 * gamma)}}}\\qquad \\frac{\\operatorname{Var}(\\hat\\beta_1^{\\text{MCO}})}{\\operatorname{Var}(\\hat\\beta_1^{\\text{MCP}})} = \\frac{${f3(sdOls)}^2}{${f3(sdOther)}^2} = ${f2((sdOls / sdOther) ** 2)}`
    : `\\hat{\\boldsymbol\\beta}_{\\text{MCG}} = (\\mathbf{X}^\\top\\boldsymbol\\Sigma^{-1}\\mathbf{X})^{-1}\\mathbf{X}^\\top\\boldsymbol\\Sigma^{-1}\\mathbf{y},\\; \\Sigma_{ts} = \\sigma^2 ${f2(rho)}^{|t-s|}\\qquad \\operatorname{sd}(\\hat\\beta_1^{\\text{MCO}}) = ${f3(sdOls)},\\; \\text{reportada } ${f3(sdReported)}`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: 'Desviación de la pendiente MCO', value: `${f3(sd(olsSlopes))} (exacta ${f3(sdOls)})`, color: DATA_COLORS.primary },
        { label: `Desviación de la pendiente ${name}`, value: `${f3(sd(otherSlopes))} (exacta ${f3(sdOther)})`, color: DATA_COLORS.secondary },
        { label: 'Eficiencia relativa', value: f2((sdOls / sdOther) ** 2) },
        { label: 'Media de las pendientes MCO y ' + name, value: `${f3(mean(olsSlopes))} y ${f3(mean(otherSlopes))}` },
        ...(weighted ? [] : [{ label: 'Error estándar que reporta MCO', value: `${f3(mean(samples.map((s) => s.seOls)))} (esperado ${f3(sdReported)})` }]),
      ]}
      legend={[
        { label: 'Mínimos cuadrados ordinarios (MCO)', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: weighted ? 'Mínimos cuadrados ponderados (MCP)' : 'Mínimos cuadrados generalizados (MCG)', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Recta y pendiente verdaderas', color: DATA_COLORS.muted, shape: 'dashed' as const },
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
          xDomain={[X_MIN - 0.5, X_MAX + 0.5]}
          yDomain={[yLow - yPad, yHigh + yPad]}
          aspect={0.8}
          xLabel={predictor === 'tendencia' && !weighted ? 'tiempo t' : 'x'}
          label={`Última muestra con las rectas de ambos métodos. ${description}`}
          curves={[
            { f: (value) => INTERCEPT + SLOPE * value, color: DATA_COLORS.muted, width: 1.5, dashed: true },
            ...(last
              ? [
                  { f: (value: number) => last.ols[0] + last.ols[1] * value, color: DATA_COLORS.primary, width: 2.5 },
                  { f: (value: number) => last.other[0] + last.other[1] * value, color: DATA_COLORS.secondary, width: 2.5 },
                ]
              : []),
          ]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="y" />}
        >
          {(scales) => (
            <g aria-hidden="true">
              {!weighted && predictor === 'tendencia' && <polyline points={xs.map((value, i) => `${scales.x(value)},${scales.y(yValues[i] ?? 0)}`).join(' ')} fill="none" stroke={DATA_COLORS.muted} strokeWidth={1} />}
              {xs.map((value, i) => (
                <circle
                  key={i}
                  cx={scales.x(value)}
                  cy={scales.y(yValues[i] ?? 0)}
                  r={weighted ? 2 + 4 * Math.min(1, (sds[0] ?? 1) / (sds[i] ?? 1)) : 3.5}
                  fill={DATA_COLORS.text}
                  fillOpacity={weighted ? 0.25 + 0.6 * ((maxSd - (sds[i] ?? 0)) / Math.max(1e-9, maxSd)) : 0.7}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={slopeDomain}
          yDomain={[-0.6, 1.6]}
          aspect={0.8}
          xLabel="pendiente estimada"
          label={`Pendientes estimadas en cada muestra: arriba mínimos cuadrados ordinarios, abajo ${name}`}
          curves={[]}
          overlay={(scales) => (
            <g>
              <text x={scales.x(slopeDomain[0]) + 6} y={scales.y(1.45)} fontSize={12} fill={DATA_COLORS.primary}>
                MCO
              </text>
              <text x={scales.x(slopeDomain[0]) + 6} y={scales.y(0.45)} fontSize={12} fill={DATA_COLORS.secondary}>
                {name}
              </text>
            </g>
          )}
        >
          {(scales) => (
            <g aria-hidden="true">
              <line x1={scales.x(SLOPE)} x2={scales.x(SLOPE)} y1={scales.y(-0.6)} y2={scales.y(1.6)} stroke={DATA_COLORS.muted} strokeWidth={1.5} strokeDasharray="5 4" />
              {[1, 0].map((row) => {
                const sdRow = row === 1 ? sdOls : sdOther;
                return (
                  <rect
                    key={row}
                    x={scales.x(SLOPE - 2 * sdRow)}
                    y={scales.y(row + 0.4)}
                    width={scales.x(SLOPE + 2 * sdRow) - scales.x(SLOPE - 2 * sdRow)}
                    height={scales.y(row - 0.4) - scales.y(row + 0.4)}
                    fill={row === 1 ? DATA_COLORS.primary : DATA_COLORS.secondary}
                    fillOpacity={0.1}
                  />
                );
              })}
              {samples.map((s, i) => (
                <g key={i}>
                  <circle cx={scales.x(s.ols[1])} cy={scales.y(1 + s.jitter[0])} r={2.6} fill={DATA_COLORS.primary} fillOpacity={0.55} />
                  <circle cx={scales.x(s.other[1])} cy={scales.y(s.jitter[1])} r={2.6} fill={DATA_COLORS.secondary} fillOpacity={0.55} />
                </g>
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
