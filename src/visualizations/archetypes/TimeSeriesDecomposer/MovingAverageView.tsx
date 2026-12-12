import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { centeredMovingAverage, weightedMovingAverage } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { monthlySeasonal, range, sd, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

export type AverageKind = 'simple' | 'ponderado' | 'centrado';
export type WeightScheme = 'iguales' | 'lineales' | 'recientes';
export type AverageSeries = 'salto' | 'semanal' | 'estacional' | 'tendencia';

const SERIES_NAMES: Record<AverageSeries, string> = {
  salto: 'Ingresos diarios con un salto de nivel',
  semanal: 'Ingresos diarios con patrón semanal',
  estacional: 'Ventas mensuales con estacionalidad',
  tendencia: 'Ingresos con tendencia lineal',
};

function makeSeries(kind: AverageSeries, seed: number): number[] {
  const random = new Random(seed);
  const weekly = [6, 2, 0, -1, -2, -4, -1];
  switch (kind) {
    case 'salto':
      return Array.from({ length: 120 }, (_, t) => (t < 60 ? 50 : 70) + random.normal(0, 4));
    case 'semanal':
      return Array.from(
        { length: 84 },
        (_, t) => 55 + (weekly[t % 7] ?? 0) * 2 + random.normal(0, 2),
      );
    case 'estacional':
      return monthlySeasonal(8, false, seed);
    case 'tendencia':
      return Array.from({ length: 100 }, (_, t) => 30 + 0.5 * t + random.normal(0, 3));
  }
}

/** Weights from the oldest to the most recent position of the window. */
function windowWeights(kind: AverageKind, scheme: WeightScheme, k: number): number[] {
  if (kind === 'centrado') {
    if (k % 2 === 1) return Array.from({ length: k }, () => 1);
    return Array.from({ length: k + 1 }, (_, j) => (j === 0 || j === k ? 0.5 : 1));
  }
  if (kind === 'simple' || scheme === 'iguales') return Array.from({ length: k }, () => 1);
  if (scheme === 'lineales') return Array.from({ length: k }, (_, j) => j + 1);
  return Array.from({ length: k }, (_, j) => 0.5 ** (k - 1 - j));
}

/**
 * A window that slides along the series leaving behind the moving average.
 * The bars above the chart are the weights of the window; the header writes
 * the average of the current window with its numbers.
 */
export function MovingAverageView({
  title,
  kind: kind0,
  window: k0,
  scheme: scheme0,
  series: series0,
  compare: compare0,
  data,
  seed: seed0,
}: {
  title: string;
  kind: AverageKind;
  window: number;
  scheme: WeightScheme;
  series: AverageSeries;
  compare: boolean;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'k',
      label: kind0 === 'centrado' ? 'Orden m del promedio' : 'Ventana k',
      min: 2,
      max: data ? Math.max(2, data.length - 1) : 30,
      step: 1,
      default: k0,
      symbol: kind0 === 'centrado' ? 'm' : 'k',
    },
    ...(kind0 === 'ponderado'
      ? [
          {
            type: 'select' as const,
            key: 'pesos',
            label: 'Esquema de pesos',
            options: [
              { value: 'iguales', label: 'Iguales' },
              { value: 'lineales', label: 'Lineales (1, 2, ..., k)' },
              { value: 'recientes', label: 'Cada dato vale el doble que el anterior' },
            ],
            default: scheme0,
          },
        ]
      : []),
    ...(data
      ? []
      : [
          {
            type: 'select' as const,
            key: 'serie',
            label: 'Serie',
            options: (Object.keys(SERIES_NAMES) as AverageSeries[]).map((v) => ({
              value: v,
              label: SERIES_NAMES[v],
            })),
            default: series0,
          },
        ]),
    {
      type: 'toggle',
      key: 'comparar',
      label: kind0 === 'simple' ? 'Mostrar el promedio centrado' : 'Mostrar el promedio simple',
      default: compare0,
    },
  ];
  const parameters = useParameters(definitions);
  const k = Number(parameters.values.k);
  const scheme = (parameters.values.pesos as WeightScheme | undefined) ?? scheme0;
  const seriesKind = (parameters.values.serie as AverageSeries | undefined) ?? series0;
  const compare = Boolean(parameters.values.comparar);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (data ? [...data] : makeSeries(seriesKind, seed.seed)),
    [data, seriesKind, seed.seed],
  );
  const weights = windowWeights(kind0, scheme, k);
  const smooth = useMemo(() => {
    if (kind0 === 'centrado') return centeredMovingAverage(series, k);
    return weightedMovingAverage(series, windowWeights(kind0, scheme, k));
  }, [series, kind0, k, scheme]);
  const other = useMemo(() => {
    if (kind0 === 'simple') return centeredMovingAverage(series, k);
    return weightedMovingAverage(
      series,
      Array.from({ length: k }, () => 1),
    );
  }, [series, kind0, k]);
  const n = series.length;
  const { index, playback } = useStepTimeline({
    count: n,
    rate: data ? 1 : 8,
    resetKey: `${seed.seed}|${k}|${scheme}|${seriesKind}|${kind0}`,
  });
  const t = index - 1;
  const span = weights.length;
  // Position of the window: trailing for simple and weighted, centered otherwise.
  const startOf = (pos: number) =>
    kind0 === 'centrado' ? pos - Math.floor(span / 2) : pos - span + 1;
  const start = startOf(t);
  const shownSmooth = smooth.map((v, i) => (i <= t ? v : Number.NaN));
  const g = (v: number) => formatNumber(v, data ? 2 : 1);
  const total = weights.reduce((a, b) => a + b, 0);
  const current = smooth[t];
  let tex =
    kind0 === 'centrado'
      ? `\\hat{T}_t = \\text{promedio centrado de orden } ${k}`
      : `\\hat{y}_t = \\frac{\\sum_j w_j\\, y_{t-j}}{\\sum_j w_j}`;
  if (t >= 0 && current !== undefined && Number.isFinite(current)) {
    const terms = weights.map((w, j) => {
      const y = series[start + j] ?? 0;
      return w === 1 ? g(y) : `${g(w)} \\times ${g(y)}`;
    });
    const shown = terms.length > 7 ? [...terms.slice(0, 3), '\\dots', ...terms.slice(-3)] : terms;
    tex = `${kind0 === 'centrado' ? `\\hat{T}_{${t + 1}}` : `\\hat{y}_{${t + 1}}`} = \\frac{${shown.join(' + ')}}{${g(total)}} = ${g(current)}`;
  } else if (t >= 0) {
    tex = `\\text{en } t = ${t + 1} \\text{ la ventana no cabe: no hay promedio}`;
  }
  const finiteSmooth = smooth.filter(Number.isFinite);
  const lag =
    kind0 === 'centrado' ? 0 : weights.reduce((a, w, j) => a + w * (span - 1 - j), 0) / total;
  const name =
    kind0 === 'simple'
      ? 'Promedio simple'
      : kind0 === 'ponderado'
        ? 'Promedio ponderado'
        : 'Promedio centrado';
  const otherName = kind0 === 'simple' ? 'Promedio centrado' : 'Promedio simple';
  const description =
    `${name} con ${kind0 === 'centrado' ? `orden ${k}` : `ventana ${k}`} sobre ${data ? 'la serie dada' : SERIES_NAMES[seriesKind].toLowerCase()}. ` +
    `Desviación de la serie ${g(sd(series))}, del promedio ${g(sd(finiteSmooth))}; retraso ${g(lag)} periodos.`;
  const unit = data
    ? 'valor'
    : seriesKind === 'estacional'
      ? 'ventas mensuales'
      : 'ingresos por día';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Posición', value: t >= 0 ? `t = ${t + 1}` : 'inicio' },
        {
          label: 'Valor del promedio',
          value: current !== undefined && Number.isFinite(current) ? g(current) : 'sin valor',
          color: DATA_COLORS.highlight,
        },
        { label: 'Desviación de la serie', value: g(sd(series)), color: DATA_COLORS.primary },
        {
          label: 'Desviación del promedio',
          value: g(sd(finiteSmooth)),
          color: DATA_COLORS.secondary,
        },
        { label: 'Retraso con tendencia lineal', value: `${g(lag)} periodos` },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: name, color: DATA_COLORS.secondary, shape: 'line' },
        ...(compare
          ? [{ label: otherName, color: DATA_COLORS.tertiary, shape: 'dashed' as const }]
          : []),
        { label: 'Ventana actual', color: DATA_COLORS.highlight, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: `${name} por periodo`,
        columns: ['t', 'serie', name, ...(compare ? [otherName] : [])],
        rows: series.map((v, i) => [
          i + 1,
          g(v),
          Number.isFinite(smooth[i] ?? NaN) ? g(smooth[i] ?? 0) : 'sin valor',
          ...(compare ? [Number.isFinite(other[i] ?? NaN) ? g(other[i] ?? 0) : 'sin valor'] : []),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.panelTitle}>
        Pesos de la ventana (del dato más antiguo al más reciente)
      </p>
      <ChartSvg
        label="Pesos de la ventana"
        aspect={0.12}
        minHeight={80}
        maxHeight={110}
        margins={{ left: 52, bottom: 22, top: 8 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const names = weights.map((_, j) => String(j));
          const x = scaleBand<string>()
            .domain(names)
            .range([left, left + width])
            .padding(0.2);
          const y = scaleLinear()
            .domain([0, Math.max(...weights) / total])
            .range([top + height, top]);
          return (
            <>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                ticks={2}
                format={(v) => formatNumber(v, 2)}
              />
              {weights.map((w, j) => (
                <rect
                  key={j}
                  x={x(String(j))}
                  width={x.bandwidth()}
                  y={y(w / total)}
                  height={y(0) - y(w / total)}
                  fill={DATA_COLORS.highlight}
                />
              ))}
            </>
          );
        }}
      </ChartSvg>
      <SeriesChart
        label={description}
        series={[
          { points: toPoints(series), color: DATA_COLORS.primary, width: 1.2, dots: Boolean(data) },
          ...(compare
            ? [
                {
                  points: toPoints(other.map((v, i) => (i <= t ? v : Number.NaN))),
                  color: DATA_COLORS.tertiary,
                  width: 2,
                  dashed: true,
                },
              ]
            : []),
          { points: toPoints(shownSmooth), color: DATA_COLORS.secondary, width: 2.6 },
        ]}
        xDomain={[1, n]}
        yDomain={range(series)}
        xLabel={seriesKind === 'estacional' && !data ? 'mes t' : 'día t'}
        yLabel={unit}
      >
        {({ x, box }) =>
          t >= 0 ? (
            <rect
              x={x(Math.max(1, start + 1) - 0.5)}
              width={Math.max(
                0,
                x(Math.min(n, start + span) + 0.5) - x(Math.max(1, start + 1) - 0.5),
              )}
              y={box.inner.top}
              height={box.inner.height}
              fill={DATA_COLORS.highlight}
              opacity={0.18}
            />
          ) : null
        }
      </SeriesChart>
    </VizFrame>
  );
}
