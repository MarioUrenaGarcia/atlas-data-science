import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { hodrickPrescott } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { range, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const QUARTERS = 80;
const EXPONENT_STEP = 0.25;

export type HpSeries = 'economia' | 'caminata';

/** Quarterly activity index: smooth growth, a business cycle of a few years and noise; or a random walk. */
function makeSeries(kind: HpSeries, seed: number): number[] {
  const random = new Random(seed);
  if (kind === 'caminata') {
    let y = 100;
    return Array.from({ length: QUARTERS }, () => (y += random.normal(0.5, 1.5)));
  }
  let c1 = 0;
  let c2 = 0;
  return Array.from({ length: QUARTERS }, (_, t) => {
    const cycle = 1.5 * c1 - 0.7 * c2 + random.normal(0, 0.8);
    c2 = c1;
    c1 = cycle;
    return 100 + 0.6 * t + cycle;
  });
}

function sumSquares(values: readonly number[]): number {
  return values.reduce((a, v) => a + v * v, 0);
}

/**
 * Hodrick-Prescott trend of an activity index. The playback raises λ by
 * powers of ten up to the chosen value, so the trend goes from following the
 * data to a nearly straight line; below, the cycle that remains.
 */
export function HodrickPrescottView({
  title,
  lambda: lambda0,
  series: series0,
  data,
  seed: seed0,
}: {
  title: string;
  lambda: number;
  series: HpSeries;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'exponente',
      label: 'Suavidad: exponente de λ = 10 elevado a',
      min: 0,
      max: 6,
      step: EXPONENT_STEP,
      default: Math.round(Math.log10(Math.max(1, lambda0)) / EXPONENT_STEP) * EXPONENT_STEP,
      symbol: 'log₁₀ λ',
      digits: 2,
    },
    ...(data
      ? []
      : [
          {
            type: 'select' as const,
            key: 'serie',
            label: 'Serie',
            options: [
              { value: 'economia', label: 'Índice de actividad con ciclo' },
              { value: 'caminata', label: 'Caminata aleatoria con deriva' },
            ],
            default: series0,
          },
        ]),
  ];
  const parameters = useParameters(definitions);
  const exponent = Number(parameters.values.exponente);
  const kind = (parameters.values.serie as HpSeries | undefined) ?? series0;
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (data ? [...data] : makeSeries(kind, seed.seed)),
    [data, kind, seed.seed],
  );
  // With given data the exact λ is kept; the slider only moves it in powers of ten.
  const targetLambda =
    data && Math.abs(Math.log10(lambda0) - exponent) < EXPONENT_STEP / 2 ? lambda0 : 10 ** exponent;
  const steps = Math.round(exponent / EXPONENT_STEP);
  const lambdas = Array.from({ length: steps + 1 }, (_, i) =>
    i === steps ? targetLambda : 10 ** (i * EXPONENT_STEP),
  );
  const { index, playback } = useStepTimeline({
    count: steps,
    labels: lambdas.map((l) => `λ = ${formatNumber(l, l < 10 ? 2 : 0)}`),
    rate: 3,
    resetKey: `${seed.seed}|${exponent}|${kind}`,
  });
  const lambda = lambdas[index] ?? targetLambda;
  const trend = useMemo(() => hodrickPrescott(series, lambda), [series, lambda]);
  const cycle = series.map((v, t) => v - (trend[t] ?? 0));
  const second = trend.slice(2).map((v, t) => v - 2 * (trend[t + 1] ?? 0) + (trend[t] ?? 0));
  const fit = sumSquares(cycle);
  const rough = sumSquares(second);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const tex = `\\min_\\tau \\underbrace{${g(fit)}}_{\\sum (y_t - \\tau_t)^2} + ${g(lambda, lambda < 10 ? 2 : 0)} \\times \\underbrace{${g(rough, 4)}}_{\\sum (\\Delta^2 \\tau_t)^2}`;
  const description =
    `Filtro de Hodrick-Prescott con λ = ${g(lambda, lambda < 10 ? 2 : 0)}: suma de cuadrados del ciclo ${g(fit)}, ` +
    `de las segundas diferencias de la tendencia ${g(rough, 4)}.`;
  const short = series.length <= 12;
  const unit = data ? 'valor' : 'índice de actividad';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'λ actual', value: g(lambda, lambda < 10 ? 2 : 0), color: DATA_COLORS.highlight },
        { label: 'Suma de cuadrados del ciclo', value: g(fit), color: DATA_COLORS.secondary },
        {
          label: 'Suma de cuadrados de las segundas diferencias',
          value: g(rough, 4),
          color: DATA_COLORS.tertiary,
        },
        ...(short ? [{ label: 'Tendencia', value: trend.map((v) => g(v)).join(', ') }] : []),
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Tendencia HP', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Ciclo', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: `Serie, tendencia y ciclo con λ = ${g(lambda, 0)}`,
        columns: ['t', 'serie', 'tendencia', 'ciclo'],
        rows: series.map((v, t) => [t + 1, g(v), g(trend[t] ?? 0), g(cycle[t] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          { points: toPoints(series), color: DATA_COLORS.primary, width: 1.3, dots: short },
          { points: toPoints(trend), color: DATA_COLORS.highlight, width: 3, dots: short },
        ]}
        xDomain={[1, series.length]}
        yDomain={range(series)}
        xLabel={data ? 'periodo t' : 'trimestre t'}
        yLabel={unit}
      />
      <p className={styles.panelTitle}>Ciclo: serie menos tendencia</p>
      <SeriesChart
        label="Ciclo del filtro"
        series={[
          { points: toPoints(cycle), color: DATA_COLORS.secondary, width: 1.8, dots: short },
        ]}
        xDomain={[1, series.length]}
        yDomain={range([...cycle, 0])}
        xLabel={data ? 'periodo t' : 'trimestre t'}
        yLabel="ciclo"
        aspect={0.28}
      >
        {({ x, y }) => (
          <line x1={x(1)} x2={x(series.length)} y1={y(0)} y2={y(0)} stroke={DATA_COLORS.muted} />
        )}
      </SeriesChart>
    </VizFrame>
  );
}
