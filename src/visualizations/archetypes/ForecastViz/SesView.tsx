import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  etsVarianceFactors,
  exponentialWeights,
  simpleExponentialSmoothing,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ForecastViz.module.css';
import { FanChart } from './FanChart.tsx';

const LENGTH = 60;
const HORIZON = 10;
const WEIGHT_BARS = 15;
const Z80 = 1.2816;
const Z95 = 1.96;

/** Daily milk sales (liters): a level that drifts slowly plus noise. */
function milkSales(seed: number): number[] {
  const random = new Random(seed);
  let level = 50;
  return Array.from({ length: LENGTH }, () => {
    level += random.normal(0, 1.2);
    return level + random.normal(0, 3);
  });
}

function sse(series: readonly number[], alpha: number, l0: number): number {
  return simpleExponentialSmoothing(series, alpha, l0).sse;
}

/**
 * Simple exponential smoothing value by value: the level jumps toward each
 * new observation a fraction alpha of the distance. The bars are the weights
 * of past observations and, at the end, the flat forecast with its fan.
 */
export function SesView({
  title,
  alpha: alpha0,
  initial,
  data,
  seed: seed0,
}: {
  title: string;
  alpha: number;
  initial?: number;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'alpha',
      label: 'Constante de suavizamiento',
      min: 0.01,
      max: 0.99,
      step: 0.01,
      default: alpha0,
      symbol: 'α',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const alpha = Number(parameters.values.alpha);
  const seed = useSeed(seed0);
  const series = useMemo(() => (data ? [...data] : milkSales(seed.seed)), [data, seed.seed]);
  const l0 = initial ?? series[0] ?? 0;
  const result = useMemo(() => simpleExponentialSmoothing(series, alpha, l0), [series, alpha, l0]);
  const best = useMemo(() => {
    let bestAlpha = 0.01;
    let bestSse = Infinity;
    for (let a = 0.01; a < 0.995; a += 0.01) {
      const s = sse(series, a, l0);
      if (s < bestSse) {
        bestSse = s;
        bestAlpha = a;
      }
    }
    return { alpha: bestAlpha, sse: bestSse };
  }, [series, l0]);
  const n = series.length;
  const { index, playback } = useStepTimeline({
    count: n,
    rate: data ? 0.8 : 6,
    resetKey: `${seed.seed}|${alpha}|${n}`,
  });
  const t = index - 1;
  const g = (v: number, d = 2) => formatNumber(v, d);
  const previous = t <= 0 ? l0 : (result.level[t - 1] ?? l0);
  const tex =
    t >= 0
      ? `\\ell_{${t + 1}} = ${g(alpha)} \\times ${g(series[t] ?? 0)} + ${g(1 - alpha)} \\times ${g(previous)} = ${g(result.level[t] ?? 0)}`
      : `\\ell_t = \\alpha\\, y_t + (1 - \\alpha)\\, \\ell_{t-1},\\quad \\ell_0 = ${g(l0)}`;
  const done = index >= n;
  const lastLevel = result.level[n - 1] ?? l0;
  const sigma = Math.sqrt(result.sse / n);
  const factors = etsVarianceFactors(
    { alpha, beta: 0, gamma: 0, phi: 1 },
    { error: 'A', trend: 'N', season: 'N' },
    1,
    HORIZON,
  );
  const band = (z: number) => ({
    start: n + 1,
    lower: factors.map((f) => lastLevel - z * sigma * Math.sqrt(f)),
    upper: factors.map((f) => lastLevel + z * sigma * Math.sqrt(f)),
  });
  const levelLine = series.map((_, i) => (i <= t ? (result.level[i] ?? NaN) : Number.NaN));
  const weights = exponentialWeights(alpha, Math.min(WEIGHT_BARS, n));
  const all = [...series, ...(done && !data ? [...band(Z95).lower, ...band(Z95).upper] : [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.08 || 1;
  const description =
    `Suavizamiento exponencial simple con α = ${g(alpha)}: ${index} de ${n} datos procesados, nivel actual ${t >= 0 ? g(result.level[t] ?? 0) : g(l0)}. ` +
    `Suma de cuadrados de los errores a un paso ${g(result.sse)}; el mínimo, ${g(best.sse)}, se alcanza con α = ${g(best.alpha)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Datos procesados', value: `${index} de ${n}` },
        {
          label: 'Nivel actual',
          value: t >= 0 ? g(result.level[t] ?? 0) : g(l0),
          color: DATA_COLORS.secondary,
        },
        { label: 'Suma de cuadrados de los errores a un paso', value: g(result.sse) },
        { label: 'α que minimiza esa suma', value: g(best.alpha), color: DATA_COLORS.highlight },
        {
          label: 'Pronóstico para todos los horizontes',
          value: done ? g(lastLevel) : 'al terminar',
        },
      ]}
      legend={[
        { label: 'Datos', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Nivel suavizado', color: DATA_COLORS.secondary, shape: 'line' },
        ...(done && !data
          ? [
              {
                label: 'Intervalos del 80 % y 95 %',
                color: DATA_COLORS.secondary,
                shape: 'square' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: 'Datos, pronóstico a un paso y nivel',
        columns: ['t', 'dato', 'pronóstico previo', 'nivel'],
        rows: series.map((y, i) => [
          i + 1,
          g(y),
          g(result.fitted[i] ?? 0),
          g(result.level[i] ?? 0),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <FanChart
        label={description}
        series={[
          {
            points: series.map((y, i) => ({ x: i + 1, y })),
            color: DATA_COLORS.primary,
            dots: true,
          },
          {
            points: levelLine.map((y, i) => ({ x: i + 1, y })),
            color: DATA_COLORS.secondary,
            width: 2.4,
            step: true,
          },
          ...(done
            ? [
                {
                  points: Array.from({ length: HORIZON + 1 }, (_, h) => ({
                    x: n + h,
                    y: lastLevel,
                  })),
                  color: DATA_COLORS.secondary,
                  width: 2.4,
                  dashed: true,
                },
              ]
            : []),
        ]}
        bands={
          done && !data
            ? [
                { ...band(Z95), opacity: 0.15 },
                { ...band(Z80), opacity: 0.25 },
              ]
            : []
        }
        xDomain={[1, n + (data ? 3 : HORIZON)]}
        yDomain={[lo - pad, hi + pad]}
        xLabel="día t"
        yLabel={data ? 'litros' : 'ventas de leche (litros)'}
      >
        {({ x, y }) =>
          t >= 0 ? (
            <g>
              <line
                x1={x(t + 1)}
                x2={x(t + 1)}
                y1={y(previous)}
                y2={y(series[t] ?? 0)}
                stroke={DATA_COLORS.highlight}
                strokeDasharray="3 3"
              />
              <circle
                cx={x(t + 1)}
                cy={y(result.level[t] ?? 0)}
                r={5}
                fill={DATA_COLORS.highlight}
              />
            </g>
          ) : null
        }
      </FanChart>
      <p className={styles.panelTitle}>Peso de cada dato pasado en el nivel actual</p>
      <ChartSvg
        label="Pesos exponenciales"
        aspect={0.18}
        minHeight={110}
        maxHeight={150}
        margins={{ left: 56, bottom: 34, top: 8 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const names = weights.map((_, j) => String(j));
          const x = scaleBand<string>()
            .domain(names)
            .range([left, left + width])
            .padding(0.2);
          const y = scaleLinear()
            .domain([0, Math.max(...weights)])
            .nice()
            .range([top + height, top]);
          return (
            <>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                gridLength={width}
                ticks={3}
                format={(v) => formatNumber(v, 2)}
              />
              {weights.map((w, j) => (
                <rect
                  key={j}
                  x={x(String(j))}
                  width={x.bandwidth()}
                  y={y(w)}
                  height={y(0) - y(w)}
                  fill={DATA_COLORS.secondary}
                />
              ))}
              {names.map((name) => (
                <text
                  key={name}
                  x={(x(name) ?? 0) + x.bandwidth() / 2}
                  y={top + height + 13}
                  textAnchor="middle"
                  className={styles.chartLabel}
                >
                  {name}
                </text>
              ))}
              <text
                x={left + width / 2}
                y={top + height + 28}
                textAnchor="middle"
                className={styles.chartLabel}
              >
                periodos hacia atrás j
              </text>
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
