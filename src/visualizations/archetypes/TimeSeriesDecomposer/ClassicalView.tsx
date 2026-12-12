import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { classicalDecomposition } from '../../../lib/timeseries/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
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
import { MONTHS, monthlySeasonal, range, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const YEARS = 8;
/** Trend positions revealed per step, so long monthly series do not take minutes. */
const MONTHLY_CHUNK = 6;

function seasonName(j: number, m: number): string {
  return m === 12 ? (MONTHS[j] ?? String(j + 1)) : m === 4 ? `T${j + 1}` : `estación ${j + 1}`;
}

/**
 * Classical decomposition one stage at a time: the centered moving average
 * sweeps the series to draw the trend, the seasonal indices are built from
 * the detrended values and the remainder is what is left.
 */
export function ClassicalView({
  title,
  type: type0,
  data,
  period,
  growing,
  seed: seed0,
}: {
  title: string;
  type: 'aditiva' | 'multiplicativa';
  data?: readonly number[];
  period?: number;
  growing: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'tipo',
      label: 'Tipo de descomposición',
      options: [
        { value: 'aditiva', label: 'Aditiva' },
        { value: 'multiplicativa', label: 'Multiplicativa' },
      ],
      default: type0,
    },
    ...(data
      ? []
      : [
          {
            type: 'toggle' as const,
            key: 'creciente',
            label: 'Amplitud estacional que crece con el nivel',
            default: growing,
          },
        ]),
  ];
  const parameters = useParameters(definitions);
  const type = parameters.values.tipo === 'multiplicativa' ? 'multiplicativa' : 'aditiva';
  const isGrowing = Boolean(parameters.values.creciente);
  const seed = useSeed(seed0);
  const m = data ? (period ?? 4) : 12;
  const series = useMemo(
    () => (data ? [...data] : monthlySeasonal(YEARS, isGrowing, seed.seed)),
    [data, isGrowing, seed.seed],
  );
  const result = useMemo(() => classicalDecomposition(series, m, type), [series, m, type]);
  const n = series.length;
  const trendPositions = result.trend
    .map((v, t) => (Number.isFinite(v) ? t : -1))
    .filter((t) => t >= 0);
  const chunk = data ? 1 : MONTHLY_CHUNK;
  const trendSteps = Math.ceil(trendPositions.length / chunk);
  const count = trendSteps + m + 1;
  const labels = [
    'Serie original',
    ...Array.from({ length: trendSteps }, (_, k) => {
      const t = trendPositions[Math.min(trendPositions.length - 1, (k + 1) * chunk - 1)] ?? 0;
      return `Tendencia hasta t = ${t + 1}`;
    }),
    ...Array.from({ length: m }, (_, j) => `Índice estacional de ${seasonName(j, m)}`),
    'Residuo',
  ];
  const { index, playback } = useStepTimeline({
    count,
    labels,
    rate: data ? 0.8 : 3,
    resetKey: `${seed.seed}|${type}|${isGrowing}|${n}`,
  });
  const trendShown = Math.min(trendPositions.length, index * chunk);
  const indicesShown = Math.max(0, Math.min(m, index - trendSteps));
  const showRemainder = index >= count;
  const lastTrendT = trendShown > 0 ? (trendPositions[trendShown - 1] ?? 0) : -1;
  const trendLine = result.trend.map((v, t) =>
    trendShown > 0 && t <= lastTrendT ? v : Number.NaN,
  );
  const neutral = type === 'aditiva' ? 0 : 1;
  const g = (v: number) => formatNumber(v, type === 'aditiva' ? 2 : 3);

  let tex: string;
  if (index === 0)
    tex = type === 'aditiva' ? 'y_t = T_t + S_t + R_t' : 'y_t = T_t \\times S_t \\times R_t';
  else if (indicesShown === 0) {
    const t = lastTrendT;
    const half = m / 2;
    const ends = m % 2 === 0;
    const lo = t - Math.floor(half);
    const hi = t + Math.floor(half);
    const first = series[lo] ?? 0;
    const last = series[hi] ?? 0;
    const middle = series.slice(ends ? lo + 1 : lo, ends ? hi : hi + 1);
    tex = ends
      ? `\\hat{T}_{${t + 1}} = \\tfrac{1}{${2 * m}}(${g(first)}) + \\tfrac{1}{${m}}(${middle.map(g).join(' + ')}) + \\tfrac{1}{${2 * m}}(${g(last)}) = ${g(result.trend[t] ?? 0)}`
      : `\\hat{T}_{${t + 1}} = \\tfrac{1}{${m}}(${middle.map(g).join(' + ')}) = ${g(result.trend[t] ?? 0)}`;
  } else if (!showRemainder) {
    const j = indicesShown - 1;
    tex = `\\hat{S}_{\\text{${seasonName(j, m)}}} = ${g(result.indices[j] ?? neutral)}`;
  } else {
    const t = trendPositions[Math.floor(trendPositions.length / 2)] ?? 0;
    tex =
      type === 'aditiva'
        ? `\\hat{R}_{${t + 1}} = ${g(series[t] ?? 0)} - ${g(result.trend[t] ?? 0)} - (${g(result.seasonal[t] ?? 0)}) = ${g(result.remainder[t] ?? 0)}`
        : `\\hat{R}_{${t + 1}} = \\frac{${g(series[t] ?? 0)}}{${g(result.trend[t] ?? 0)} \\times ${g(result.seasonal[t] ?? 1)}} = ${g(result.remainder[t] ?? 1)}`;
  }
  const remainder = result.remainder;
  const finiteRem = remainder.filter((v) => Number.isFinite(v));
  const remSpread =
    finiteRem.length > 0 ? Math.max(...finiteRem.map((v) => Math.abs(v - neutral))) : 0;
  const description =
    `Descomposición ${type} con periodo ${m}. Etapa: ${labels[index]}. ` +
    `Índices estacionales: ${result.indices.map((v, j) => `${seasonName(j, m)} ${g(v)}`).join(', ')}.`;
  const unit = data ? 'valor' : 'ventas mensuales';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Etapa', value: labels[index] ?? '' },
        { label: 'Periodo m', value: String(m) },
        {
          label: 'Mayor índice estacional',
          value: indicesShown
            ? g(Math.max(...result.indices.slice(0, indicesShown)))
            : 'sin calcular',
          color: DATA_COLORS.secondary,
        },
        {
          label: `Mayor desviación del residuo respecto a ${neutral}`,
          value: showRemainder ? g(remSpread) : 'sin calcular',
          color: DATA_COLORS.neutral,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Tendencia (promedio móvil centrado)',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
        { label: 'Índices estacionales', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Residuo', color: DATA_COLORS.neutral, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: `Descomposición ${type} por periodo`,
        columns: ['t', 'serie', 'tendencia', 'estacional', 'residuo'],
        rows: series.map((v, t) => [
          t + 1,
          g(v),
          Number.isFinite(result.trend[t] ?? NaN) ? g(result.trend[t] ?? 0) : 'no existe',
          g(result.seasonal[t] ?? neutral),
          Number.isFinite(remainder[t] ?? NaN) ? g(remainder[t] ?? 0) : 'no existe',
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.stage}>{labels[index]}</p>
      <SeriesChart
        label={`Serie y tendencia. ${description}`}
        series={[
          { points: toPoints(series), color: DATA_COLORS.primary, width: 1.6, dots: n <= 16 },
          ...(n <= 16
            ? [{ points: toPoints(series), color: DATA_COLORS.primary, width: 1.2 }]
            : []),
          { points: toPoints(trendLine), color: DATA_COLORS.highlight, width: 3 },
        ]}
        xDomain={[1, n]}
        yDomain={range(series)}
        xLabel={m === 12 ? 'mes t' : 'periodo t'}
        yLabel={unit}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Índices estacionales</p>
          <ChartSvg
            label="Índices estacionales"
            aspect={0.55}
            minHeight={170}
            maxHeight={220}
            margins={{ left: 52, bottom: 40 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const names = Array.from({ length: m }, (_, j) => seasonName(j, m));
              const x = scaleBand<string>()
                .domain(names)
                .range([left, left + width])
                .padding(0.2);
              const values = result.indices;
              const lo = Math.min(neutral, ...values);
              const hi = Math.max(neutral, ...values);
              const pad = (hi - lo) * 0.12 || 1;
              const y = scaleLinear()
                .domain([lo - pad, hi + pad])
                .range([top + height, top]);
              return (
                <>
                  <Axis scale={y} orientation="left" position={left} gridLength={width} ticks={4} />
                  <line
                    x1={left}
                    x2={left + width}
                    y1={y(neutral)}
                    y2={y(neutral)}
                    stroke={DATA_COLORS.muted}
                  />
                  {names.map((name, j) => {
                    const value = values[j] ?? neutral;
                    const shown = j < indicesShown;
                    const isLast = j === indicesShown - 1 && !showRemainder;
                    return (
                      <g key={name}>
                        {shown && (
                          <rect
                            x={x(name)}
                            width={x.bandwidth()}
                            y={Math.min(y(value), y(neutral))}
                            height={Math.abs(y(value) - y(neutral))}
                            fill={isLast ? DATA_COLORS.highlight : DATA_COLORS.secondary}
                          />
                        )}
                        <text
                          x={(x(name) ?? 0) + x.bandwidth() / 2}
                          y={top + height + 14}
                          textAnchor="middle"
                          className={styles.chartLabel}
                        >
                          {m === 12 ? name.slice(0, 1) : name}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>Residuo</p>
          <SeriesChart
            label="Residuo de la descomposición"
            series={[
              {
                points: toPoints(showRemainder ? remainder : remainder.map(() => Number.NaN)),
                color: DATA_COLORS.neutral,
                width: 1.6,
                dots: n <= 16,
              },
            ]}
            xDomain={[1, n]}
            yDomain={range([...finiteRem, neutral])}
            xLabel={m === 12 ? 'mes t' : 'periodo t'}
            yLabel={type === 'aditiva' ? 'residuo' : 'residuo (cociente)'}
            aspect={0.55}
            minHeight={170}
            maxHeight={220}
          >
            {({ x, y }) => (
              <line
                x1={x(1)}
                x2={x(n)}
                y1={y(neutral)}
                y2={y(neutral)}
                stroke={DATA_COLORS.muted}
                strokeDasharray="4 3"
              />
            )}
          </SeriesChart>
        </div>
      </div>
      <p className={styles.caption}>
        La tendencia se obtiene con el promedio móvil centrado de {m % 2 === 0 ? `2 × ${m}` : m}{' '}
        términos, por eso no existe en los primeros y los últimos {Math.floor(m / 2)} periodos.
      </p>
    </VizFrame>
  );
}
