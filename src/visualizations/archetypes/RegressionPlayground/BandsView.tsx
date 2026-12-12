import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { bandsAt, simpleRegression } from '../../../lib/regression/linear.ts';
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
import { DEFAULT_NAMES, simulateLine } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const GRID = 81;
const X_RANGE: [number, number] = [0, 10];
const INTERCEPT = 10;
const SLOPE = 1.2;
const MAX_NEW = 400;
const NEW_PER_SECOND = 4;
const QUICK = 50;
/** Mixed into the seed so the new observations are independent of the fitted sample. */
const NEW_SALT = 0x6e3a;
const f2 = (x: number) => formatNumber(x, 2);

interface BandsViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Confidence band for the mean response and prediction band for a single
 * new observation around the fitted line. Both widen away from the mean
 * of x; the prediction band adds the error variance, so it stays wide even
 * with many data. The reproduction draws new observations from the same
 * process and counts how many fall inside the prediction band.
 */
export function BandsView({ config, conceptId, title }: BandsViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Observaciones del ajuste', 'n', 4, 200, 1, initial.n ?? 15, 0),
      num('ruido', 'Desviación del error', 'σ', 0.2, 5, 0.1, initial.ruido ?? 1.5, 1),
      num('nivel', 'Nivel de confianza', '1 - α', 0.5, 0.99, 0.01, initial.nivel ?? 0.95, 2),
      num('consulta', `Valor de ${names.x} para leer las bandas`, 'x₀', X_RANGE[0], X_RANGE[1] + 4, 0.5, initial.consulta ?? 5, 1),
    ],
    [names.x, initial.n, initial.ruido, initial.nivel, initial.consulta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const level = Number(v.nivel);
  const query = Number(v.consulta);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const sample = useMemo(() => simulateLine(new Random(seed.seed), n, INTERCEPT, SLOPE, sigma), [seed.seed, n, sigma]);
  const fit = useMemo(() => simpleRegression(sample.map((p) => p.x), sample.map((p) => p.y)), [sample]);
  const drawNew = useCallback(
    (random: Random) => {
      const x = random.uniform(X_RANGE[0], X_RANGE[1]);
      return { x, y: INTERCEPT + SLOPE * x + random.normal(0, sigma) };
    },
    [sigma],
  );
  const extraSeed = useMemo(() => ({ ...seed, seed: (seed.seed ^ NEW_SALT) >>> 0 }), [seed]);
  const { samples: fresh, stepMany, playback } = useSamples(extraSeed, `${n}|${sigma}`, drawNew, { max: MAX_NEW, rate: NEW_PER_SECOND, initial: 0 });
  const xDomain: [number, number] = [X_RANGE[0] - 0.5, X_RANGE[1] + 4.5];
  const grid = Array.from({ length: GRID }, (_, i) => xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / (GRID - 1));
  const bands = fit ? grid.map((x) => ({ x, ...bandsAt(fit, x, level) })) : [];
  const inside = fit ? fresh.filter((p) => Math.abs(p.y - (fit.intercept + fit.slope * p.x)) <= bandsAt(fit, p.x, level).prediction).length : 0;
  const atQuery = fit ? bandsAt(fit, query, level) : null;
  const yDomain: [number, number] = [INTERCEPT - 4 * sigma - 2, INTERCEPT + SLOPE * xDomain[1] + 4 * sigma + 2];
  const description = atQuery
    ? `Recta ajustada con ${n} observaciones. En ${names.x} = ${f2(query)} la media estimada es ${f2(atQuery.mean)}, ` +
      `la banda de confianza de ${formatNumber(level * 100, 0)} % mide más o menos ${f2(atQuery.confidence)} y la de predicción más o menos ${f2(atQuery.prediction)}. ` +
      `${inside} de ${fresh.length} observaciones nuevas caen dentro de la banda de predicción.`
    : 'Hacen falta observaciones con valores distintos de x.';
  const path = (key: 'confidence' | 'prediction', x: (v: number) => number, y: (v: number) => number) =>
    [...bands.map((b) => `${x(b.x)},${y(b.mean + b[key])}`), ...bands.slice().reverse().map((b) => `${x(b.x)},${y(b.mean - b[key])}`)].join(' ');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: `Media estimada en x₀ = ${f2(query)}`, value: atQuery ? f2(atQuery.mean) : 'sin datos' },
        { label: 'Semiancho de la banda de confianza', value: atQuery ? f2(atQuery.confidence) : 'sin datos', color: DATA_COLORS.secondary },
        { label: 'Semiancho de la banda de predicción', value: atQuery ? f2(atQuery.prediction) : 'sin datos', color: DATA_COLORS.primary },
        { label: 'Nuevas dentro de la banda de predicción', value: `${inside} de ${fresh.length}`, color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Banda de confianza de la media', color: DATA_COLORS.secondary },
        { label: 'Banda de predicción de una observación', color: DATA_COLORS.primary },
        { label: 'Observaciones del ajuste', color: DATA_COLORS.text, shape: 'circle' as const },
        { label: 'Observaciones nuevas', color: DATA_COLORS.tertiary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat{y}_0 \\pm t\\,s\\sqrt{\\tfrac{1}{n} + \\tfrac{(x_0 - \\bar{x})^2}{S_{xx}}} = ${atQuery ? `${f2(atQuery.mean)} \\pm ${f2(atQuery.confidence)}` : ''},\\qquad \\hat{y}_0 \\pm t\\,s\\sqrt{1 + \\tfrac{1}{n} + \\tfrac{(x_0 - \\bar{x})^2}{S_{xx}}} = ${atQuery ? `${f2(atQuery.mean)} \\pm ${f2(atQuery.prediction)}` : ''}`}
      />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        aspect={0.62}
        xLabel={names.x}
        label={description}
        curves={fit ? [{ f: (x) => fit.intercept + fit.slope * x, color: DATA_COLORS.text, width: 2.2 }] : []}
        background={({ x, y }) =>
          fit ? (
            <g aria-hidden="true">
              <polygon points={path('prediction', x, y)} fill={DATA_COLORS.primary} fillOpacity={0.14} />
              <polygon points={path('confidence', x, y)} fill={DATA_COLORS.secondary} fillOpacity={0.32} />
              <rect x={x(X_RANGE[1])} y={y(yDomain[1])} width={x(xDomain[1]) - x(X_RANGE[1])} height={y(yDomain[0]) - y(yDomain[1])} fill={DATA_COLORS.grid} fillOpacity={0.35} />
            </g>
          ) : null
        }
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {fresh.map((p, i) => (
              <circle key={`n${i}`} cx={x(p.x)} cy={y(p.y)} r={3} fill={DATA_COLORS.tertiary} fillOpacity={0.7} />
            ))}
            {sample.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={4.5} fill={DATA_COLORS.text} />
            ))}
            {atQuery && (
              <g>
                <line x1={x(query)} x2={x(query)} y1={y(atQuery.mean - atQuery.prediction)} y2={y(atQuery.mean + atQuery.prediction)} stroke={DATA_COLORS.primary} strokeWidth={2} />
                <line x1={x(query)} x2={x(query)} y1={y(atQuery.mean - atQuery.confidence)} y2={y(atQuery.mean + atQuery.confidence)} stroke={DATA_COLORS.secondary} strokeWidth={5} />
              </g>
            )}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
