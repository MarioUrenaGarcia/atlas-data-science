import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { coefficientIntervals, simpleRegression } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Bars } from '../../core/svg/Bars.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { DEFAULT_NAMES, simulateLine } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const MAX_SAMPLES = 1000;
const SAMPLES_PER_SECOND = 4;
const INITIAL_SAMPLES = 40;
const QUICK = 100;
const BINS = 30;
const INTERCEPT = 10;
const f3 = (x: number) => formatNumber(x, 3);

interface Draw {
  slope: number;
  intercept: number;
  standardError: number;
  t: number;
  pValue: number;
  interval: [number, number];
}

interface InferenceViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * The sampling distribution of the estimated slope. Each step draws a new
 * sample from the same true line, fits it and records the slope, its
 * standard error, the t statistic and the 95 % interval. The histogram of
 * slopes is centered at the true slope with the spread the standard error
 * predicts, and about 95 % of the intervals cover the true value.
 */
export function InferenceView({ config, conceptId, title }: InferenceViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('pendiente', 'Pendiente verdadera', 'β₁', -2, 2, 0.05, initial.pendiente ?? 0.5, 2),
      num('ruido', 'Desviación del error', 'σ', 0.2, 6, 0.1, initial.ruido ?? 2, 1),
      num('n', 'Observaciones por muestra', 'n', 4, 100, 1, initial.n ?? 15, 0),
    ],
    [initial.pendiente, initial.ruido, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const beta1 = Number(v.pendiente);
  const sigma = Number(v.ruido);
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Draw & { points: { x: number; y: number }[] } => {
      const points = simulateLine(random, n, INTERCEPT, beta1, sigma);
      const fit = simpleRegression(points.map((p) => p.x), points.map((p) => p.y));
      const interval = fit ? (coefficientIntervals(fit)[1] ?? [NaN, NaN]) : [NaN, NaN];
      return {
        points,
        slope: fit?.slope ?? NaN,
        intercept: fit?.intercept ?? NaN,
        standardError: fit?.standardErrors[1] ?? NaN,
        t: fit?.tStatistics[1] ?? NaN,
        pValue: fit?.pValues[1] ?? NaN,
        interval: [interval[0] ?? NaN, interval[1] ?? NaN],
      };
    },
    [n, beta1, sigma],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${n}|${beta1}|${sigma}`, draw, {
    max: MAX_SAMPLES,
    rate: SAMPLES_PER_SECOND,
    initial: INITIAL_SAMPLES,
  });
  const last = samples[samples.length - 1];
  const covered = samples.filter((s) => s.interval[0] <= beta1 && beta1 <= s.interval[1]).length;
  // Theoretical standard error of the slope with equally spaced x on [0, 10].
  const sxx = Array.from({ length: n }, (_, i) => (10 * i) / Math.max(1, n - 1)).reduce((s, x) => s + (x - 5) ** 2, 0);
  const theoreticalSe = sigma / Math.sqrt(sxx);
  const width = 4 * theoreticalSe;
  const lo = beta1 - width;
  const hi = beta1 + width;
  const counts = Array.from({ length: BINS }, () => 0);
  samples.forEach((s) => {
    const b = Math.floor(((s.slope - lo) / (hi - lo)) * BINS);
    if (b >= 0 && b < BINS) counts[b] = (counts[b] ?? 0) + 1;
  });
  const binWidth = (hi - lo) / BINS;
  const density = counts.map((c, i) => ({ x0: lo + i * binWidth, x1: lo + (i + 1) * binWidth, value: c / Math.max(1, samples.length) / binWidth }));
  const normalDensity = (x: number) => Math.exp(-0.5 * ((x - beta1) / theoreticalSe) ** 2) / (theoreticalSe * Math.sqrt(2 * Math.PI));
  const yTop = Math.max(normalDensity(beta1), ...density.map((d) => d.value)) * 1.15;
  const description = last
    ? `${samples.length} muestras de ${n} observaciones con pendiente verdadera ${f3(beta1)}. Última muestra: pendiente ${f3(last.slope)}, error estándar ${f3(last.standardError)}, t = ${formatNumber(last.t, 2)} y valor p ${f3(last.pValue)}. ` +
      `${covered} de ${samples.length} intervalos de 95 % cubren la pendiente verdadera.`
    : 'Sin muestras todavía.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: 'Pendiente de la última muestra', value: last ? f3(last.slope) : 'sin datos', color: DATA_COLORS.secondary },
        { label: 'Error estándar estimado', value: last ? f3(last.standardError) : 'sin datos' },
        { label: 'Estadístico t y valor p', value: last ? `${formatNumber(last.t, 2)}, ${f3(last.pValue)}` : 'sin datos' },
        { label: 'Intervalo de 95 %', value: last ? `${f3(last.interval[0])} a ${f3(last.interval[1])}` : 'sin datos' },
        { label: 'Intervalos que cubren β₁', value: `${covered} de ${samples.length} (${formatNumber((100 * covered) / Math.max(1, samples.length), 1)} %)`, color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Muestra actual y su recta', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Recta verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
        { label: 'Pendientes estimadas (histograma)', color: DATA_COLORS.primary },
        { label: 'Distribución teórica de la pendiente', color: DATA_COLORS.text, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          last
            ? `t = \\frac{\\hat\\beta_1 - 0}{\\widehat{\\text{se}}(\\hat\\beta_1)} = \\frac{${f3(last.slope)}}{${f3(last.standardError)}} = ${formatNumber(last.t, 2)},\\qquad \\hat\\beta_1 \\pm t_{0.975,\\,${n - 2}}\\,\\widehat{\\text{se}} = [${f3(last.interval[0])},\\ ${f3(last.interval[1])}]`
            : 't = \\hat\\beta_1 / \\widehat{\\text{se}}(\\hat\\beta_1)'
        }
      />
      <FunctionPlot
        xDomain={[0, 10]}
        yDomain={[INTERCEPT - 4 * sigma - Math.abs(beta1) * 2, INTERCEPT + 10 * Math.abs(beta1) + 4 * sigma]}
        aspect={0.45}
        minHeight={180}
        xLabel={names.x}
        label={description}
        curves={[
          { f: (x) => INTERCEPT + beta1 * x, color: DATA_COLORS.tertiary, width: 1.5, dashed: true },
          ...(last ? [{ f: (x: number) => last.intercept + last.slope * x, color: DATA_COLORS.secondary, width: 2.5 }] : []),
        ]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {last?.points.map((p, i) => <circle key={i} cx={x(p.x)} cy={y(p.y)} r={4} fill={DATA_COLORS.secondary} fillOpacity={0.8} />)}
          </g>
        )}
      </FunctionPlot>
      <FunctionPlot
        xDomain={[lo, hi]}
        yDomain={[0, yTop]}
        aspect={0.35}
        minHeight={170}
        xLabel="pendiente estimada en cada muestra"
        label={`Histograma de ${samples.length} pendientes estimadas`}
        curves={[{ f: normalDensity, color: DATA_COLORS.text, width: 1.8 }]}
        background={({ x, y }) => <Bars bars={density} xScale={x} yScale={y} color={DATA_COLORS.primary} opacity={0.6} animate={false} />}
        overlay={(scales) => <YAxisTitle box={scales.box} text="densidad" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <line x1={x(beta1)} x2={x(beta1)} y1={y(0)} y2={y(yTop)} stroke={DATA_COLORS.tertiary} strokeDasharray="5 4" />
            {last && <circle cx={x(last.slope)} cy={y(0) - 6} r={6} fill={DATA_COLORS.secondary} />}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
