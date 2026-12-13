import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  centeredMovingAverage,
  ols,
  savitzkyGolay,
  savitzkyGolayCoefficients,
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
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { range, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const LENGTH = 120;
const PEAKS = [
  { center: 30, width: 4, height: 10 },
  { center: 62, width: 2.5, height: 14 },
  { center: 90, width: 6, height: 8 },
];

/** Intensity of light by wavelength channel: three peaks of different widths plus noise. */
function signal(seed: number, noise: boolean): { observed: number[]; truth: number[] } {
  const random = new Random(seed);
  const truth = Array.from(
    { length: LENGTH },
    (_, t) =>
      2 +
      PEAKS.reduce((a, p) => a + p.height * Math.exp(-(((t - p.center) / p.width) ** 2) / 2), 0),
  );
  return { truth, observed: truth.map((v) => v + (noise ? random.normal(0, 0.6) : 0)) };
}

/**
 * A Savitzky-Golay filter sliding along a signal: at each position a
 * polynomial is fitted to the window and its value at the center is kept.
 * The moving average of the same window is shown for comparison, and the bars
 * are the fixed weights the filter applies.
 */
export function SavitzkyGolayView({
  title,
  half: half0,
  degree: degree0,
  data,
  seed: seed0,
}: {
  title: string;
  half: number;
  degree: number;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'k',
      label: 'Puntos a cada lado',
      min: 1,
      max: 15,
      step: 1,
      default: half0,
      symbol: 'k',
    },
    {
      type: 'number',
      key: 'd',
      label: 'Grado del polinomio',
      min: 0,
      max: 4,
      step: 1,
      default: degree0,
      symbol: 'd',
    },
  ];
  const parameters = useParameters(definitions);
  const k = Math.min(Number(parameters.values.k), data ? Math.floor((data.length - 1) / 2) : 15);
  const degree = Math.min(Number(parameters.values.d), 2 * k);
  const seed = useSeed(seed0);
  const base = useMemo(
    () => (data ? { observed: [...data], truth: [] as number[] } : signal(seed.seed, true)),
    [data, seed.seed],
  );
  const series = base.observed;
  const n = series.length;
  const sg = useMemo(() => savitzkyGolay(series, k, degree), [series, k, degree]);
  const ma = useMemo(() => centeredMovingAverage(series, 2 * k + 1), [series, k]);
  const weights = savitzkyGolayCoefficients(k, degree);
  const positions = series.map((_, t) => t).filter((t) => t - k >= 0 && t + k < n);
  const { index, playback } = useStepTimeline({
    count: positions.length,
    rate: data ? 1 : 10,
    resetKey: `${seed.seed}|${k}|${degree}`,
  });
  const center = index > 0 ? (positions[index - 1] ?? -1) : -1;
  const localCurve = useMemo(() => {
    if (center < 0) return [];
    const xs = Array.from({ length: 2 * k + 1 }, (_, j) => j - k);
    const fit = ols(
      xs.map((x) => Array.from({ length: degree + 1 }, (_, p) => x ** p)),
      xs.map((x) => series[center + x] ?? 0),
    );
    const c = fit?.coefficients ?? [];
    return Array.from({ length: 41 }, (_, i) => {
      const x = -k + (2 * k * i) / 40;
      return { x: center + 1 + x, y: c.reduce((a, b, p) => a + b * x ** p, 0) };
    });
  }, [center, k, degree, series]);
  const shownSg = sg.map((v, t) => (t <= center ? v : Number.NaN));
  const g = (v: number) => formatNumber(v, data ? 2 : 2);
  const peakIndex = data ? series.indexOf(Math.max(...series)) : (PEAKS[1]?.center ?? 0);
  const terms = weights.map((w, j) => `(${formatNumber(w, 3)})(${g(series[center - k + j] ?? 0)})`);
  const shownTerms =
    terms.length > 5 ? [...terms.slice(0, 2), '\\dots', ...terms.slice(-2)] : terms;
  const tex =
    center >= 0
      ? `\\hat{y}_{${center + 1}} = ${shownTerms.join(' + ')} = ${g(sg[center] ?? 0)}`
      : `\\hat{y}_t = \\sum_{j=-${k}}^{${k}} c_j\\, y_{t+j},\\quad d = ${degree}`;
  const description =
    `Savitzky-Golay con ${2 * k + 1} puntos y grado ${degree}. En el pico más alto (t = ${peakIndex + 1}) ` +
    `el dato vale ${g(series[peakIndex] ?? 0)}, Savitzky-Golay ${g(sg[peakIndex] ?? NaN)} y el promedio móvil ${g(ma[peakIndex] ?? NaN)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Ventana', value: `${2 * k + 1} puntos` },
        ...(data
          ? []
          : [
              { label: 'Altura verdadera del pico más alto', value: g(base.truth[peakIndex] ?? 0) },
            ]),
        {
          label: 'Savitzky-Golay en el pico',
          value: Number.isFinite(sg[peakIndex] ?? NaN) ? g(sg[peakIndex] ?? 0) : 'sin valor',
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Promedio móvil en el pico',
          value: Number.isFinite(ma[peakIndex] ?? NaN) ? g(ma[peakIndex] ?? 0) : 'sin valor',
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Señal medida', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Savitzky-Golay', color: DATA_COLORS.secondary, shape: 'line' },
        {
          label: 'Promedio móvil de la misma ventana',
          color: DATA_COLORS.tertiary,
          shape: 'dashed',
        },
        { label: 'Polinomio de la ventana actual', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pesos del filtro',
        columns: ['posición j', 'peso c_j'],
        rows: weights.map((w, j) => [j - k, formatNumber(w, 4)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          { points: toPoints(series), color: DATA_COLORS.primary, width: 1, dots: Boolean(data) },
          { points: toPoints(ma), color: DATA_COLORS.tertiary, width: 1.8, dashed: true },
          { points: toPoints(shownSg), color: DATA_COLORS.secondary, width: 2.6 },
          { points: localCurve, color: DATA_COLORS.highlight, width: 3 },
        ]}
        xDomain={[1, n]}
        yDomain={range(series)}
        xLabel={data ? 'periodo t' : 'canal de longitud de onda'}
        yLabel={data ? 'valor' : 'intensidad'}
      />
      <p className={styles.panelTitle}>Pesos c_j del filtro</p>
      <ChartSvg
        label="Pesos del filtro de Savitzky-Golay"
        aspect={0.18}
        minHeight={110}
        maxHeight={150}
        margins={{ left: 56, bottom: 30, top: 8 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const names = weights.map((_, j) => String(j - k));
          const x = scaleBand<string>()
            .domain(names)
            .range([left, left + width])
            .padding(0.2);
          const lo = Math.min(0, ...weights);
          const hi = Math.max(0, ...weights);
          const y = scaleLinear()
            .domain([lo, hi])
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
                  x={x(String(j - k))}
                  width={x.bandwidth()}
                  y={Math.min(y(0), y(w))}
                  height={Math.abs(y(w) - y(0))}
                  fill={w < 0 ? DATA_COLORS.negative : DATA_COLORS.secondary}
                />
              ))}
              {names.length <= 11 &&
                names.map((name) => (
                  <text
                    key={name}
                    x={(x(name) ?? 0) + x.bandwidth() / 2}
                    y={top + height + 14}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {name}
                  </text>
                ))}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
