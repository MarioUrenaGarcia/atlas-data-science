import { useCallback, useMemo } from 'react';
import { fisherF } from '../../../lib/distributions/continuous.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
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
import type { RegressionConfig } from './schema.ts';
import { drawFTest, type FTestKind } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const MAX_SAMPLES = 2000;
const SAMPLES_PER_SECOND = 4;
const INITIAL_SAMPLES = 100;
const QUICK = 200;
const BINS = 40;
const ALPHA = 0.05;
/** Points where the density is evaluated to find the top of the vertical axis. */
const PEAK_GRID = 200;
const f2 = (x: number) => formatNumber(x, 2);

interface FTestViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * The F test of a linear model. Each step draws a new sample, fits the
 * full and the reduced model and records the F statistic. Under the null
 * hypothesis the histogram follows the F distribution drawn in the chart
 * and about 5 % of the statistics pass the critical value; with real
 * effects the histogram moves to the right and the test rejects more often.
 */
export function FTestView({ config, conceptId, title }: FTestViewProps) {
  const kind: FTestKind = config.prueba ?? 'global';
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('b1', 'Efecto verdadero de x₁', 'β₁', 0, 1.5, 0.05, initial.b1 ?? 0.5, 2),
      num('b2', 'Efecto verdadero de x₂', 'β₂', 0, 1.5, 0.05, initial.b2 ?? 0, 2),
      num('b3', 'Efecto verdadero de x₃', 'β₃', 0, 1.5, 0.05, initial.b3 ?? 0, 2),
      num('n', 'Observaciones por muestra', 'n', 8, 200, 1, initial.n ?? 30, 0),
      num('ruido', 'Desviación del error', 'σ', 0.2, 4, 0.1, initial.ruido ?? 1.5, 1),
    ],
    [initial.b1, initial.b2, initial.b3, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const effects = useMemo<[number, number, number]>(() => [Number(v.b1), Number(v.b2), Number(v.b3)], [v.b1, v.b2, v.b3]);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback((random: Random) => drawFTest(random, n, effects, sigma, kind), [n, effects, sigma, kind]);
  const { samples, stepMany, playback } = useSamples(seed, `${kind}|${n}|${effects.join('|')}|${sigma}`, draw, { max: MAX_SAMPLES, rate: SAMPLES_PER_SECOND, initial: INITIAL_SAMPLES });
  const df1 = kind === 'global' ? 3 : 2;
  const df2 = n - 4;
  const distribution = useMemo(() => fisherF(df1, df2), [df1, df2]);
  const critical = distribution.quantile(1 - ALPHA);
  const last = samples[samples.length - 1];
  const rejections = samples.filter((s) => s.pValue < ALPHA).length;
  const xMax = Math.max(critical * 2.5, ...(last ? [last.f * 1.15] : []));
  const binWidth = xMax / BINS;
  const counts = Array.from({ length: BINS }, () => 0);
  samples.forEach((s) => {
    const b = Math.floor(s.f / binWidth);
    if (b >= 0 && b < BINS) counts[b] = (counts[b] ?? 0) + 1;
  });
  const bars = counts.map((c, i) => ({ x0: i * binWidth, x1: (i + 1) * binWidth, value: c / Math.max(1, samples.length) / binWidth }));
  const densityPeak = Math.max(...Array.from({ length: PEAK_GRID }, (_, i) => distribution.pdf(((i + 0.5) * xMax) / PEAK_GRID)));
  const yTop = Math.max(densityPeak, ...(samples.length > 20 ? bars.map((b) => b.value) : [])) * 1.15;
  const hypothesis = kind === 'global' ? 'β₁ = β₂ = β₃ = 0' : 'β₂ = β₃ = 0, dado x₁';
  const description = last
    ? `Prueba F ${kind === 'global' ? 'global' : 'parcial'} de ${hypothesis} con ${n} observaciones. Última muestra: F = ${f2(last.f)} con ${df1} y ${df2} grados de libertad, valor p ${formatProbability(last.pValue)}. ` +
      `${rejections} de ${samples.length} muestras rechazan con α = 0.05; el valor crítico es ${f2(critical)}.`
    : 'Sin muestras todavía.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Hipótesis nula', value: hypothesis },
        { label: 'F de la última muestra', value: last ? f2(last.f) : 'sin datos', color: DATA_COLORS.secondary },
        { label: 'Valor p', value: last ? formatProbability(last.pValue) : 'sin datos' },
        { label: 'Valor crítico con α = 0.05', value: f2(critical) },
        { label: 'Muestras que rechazan', value: `${rejections} de ${samples.length} (${formatNumber((100 * rejections) / Math.max(1, samples.length), 1)} %)`, color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: `Distribución F con ${df1} y ${df2} grados de libertad`, color: DATA_COLORS.text, shape: 'line' as const },
        { label: 'Región de rechazo', color: DATA_COLORS.negative },
        { label: 'F de cada muestra (histograma)', color: DATA_COLORS.primary },
        { label: 'F de la última muestra', color: DATA_COLORS.secondary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          kind === 'global'
            ? `F = \\frac{\\text{SSR}/3}{\\text{SSE}/(n - 4)} = ${last ? f2(last.f) : '\\cdot'},\\quad p = ${last ? formatProbability(last.pValue) : '\\cdot'}`
            : `F = \\frac{(\\text{SSE}_r - \\text{SSE}_c)/2}{\\text{SSE}_c/(n - 4)} = ${last ? f2(last.f) : '\\cdot'},\\quad p = ${last ? formatProbability(last.pValue) : '\\cdot'}`
        }
      />
      <FunctionPlot
        xDomain={[0, xMax]}
        yDomain={[0, yTop]}
        aspect={0.5}
        xLabel="estadístico F"
        label={description}
        curves={[{ f: (x) => (x <= 0 ? 0 : distribution.pdf(x)), color: DATA_COLORS.text, width: 2, from: 0.001 }]}
        background={({ x, y, box }) => (
          <g>
            <rect aria-hidden="true" x={x(critical)} y={box.inner.top} width={Math.max(0, x(xMax) - x(critical))} height={box.inner.height} fill={DATA_COLORS.negative} fillOpacity={0.08} />
            {samples.length > 1 && <Bars bars={bars} xScale={x} yScale={y} color={DATA_COLORS.primary} opacity={0.45} animate={false} />}
          </g>
        )}
        overlay={(scales) => <YAxisTitle box={scales.box} text="densidad" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <line x1={x(critical)} x2={x(critical)} y1={y(0)} y2={y(yTop)} stroke={DATA_COLORS.negative} strokeDasharray="5 4" />
            {last && <circle cx={x(Math.min(last.f, xMax))} cy={y(0) - 7} r={7} fill={DATA_COLORS.secondary} />}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
