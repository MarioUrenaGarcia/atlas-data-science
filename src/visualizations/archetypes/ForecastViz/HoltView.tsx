import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { etsVarianceFactors, holt } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';
import { FanChart } from './FanChart.tsx';

const LENGTH = 60;
const HORIZON = 24;
const Z80 = 1.2816;
const Z95 = 1.96;

/** Monthly subscriptions (thousands) whose growth slows down halfway through. */
function subscriptions(seed: number): number[] {
  const random = new Random(seed);
  return Array.from({ length: LENGTH }, (_, t) => {
    const base = t < 30 ? 100 + 2 * t : 160 + 0.8 * (t - 30);
    return base + random.normal(0, 2.5);
  });
}

/**
 * Holt's method observation by observation: the forecast made one step
 * before, the new datum, and the corrections of level and slope. At the end
 * the forecast line extends with its fan; with damping, it bends toward a
 * plateau and the undamped line is drawn for comparison.
 */
export function HoltView({
  title,
  alpha: alpha0,
  beta: beta0,
  damped,
  phi: phi0,
  initial,
  data,
  seed: seed0,
}: {
  title: string;
  alpha: number;
  beta: number;
  damped: boolean;
  phi: number;
  initial?: { level: number; trend: number };
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'alpha',
      label: 'Suavizamiento del nivel',
      min: 0.01,
      max: 0.99,
      step: 0.01,
      default: alpha0,
      symbol: 'α',
      digits: 2,
    },
    {
      type: 'number',
      key: 'beta',
      label: 'Suavizamiento de la pendiente',
      min: 0,
      max: 0.99,
      step: 0.01,
      default: beta0,
      symbol: 'β',
      digits: 2,
    },
    ...(damped
      ? [
          {
            type: 'number' as const,
            key: 'phi',
            label: 'Amortiguamiento',
            min: 0.8,
            max: 1,
            step: 0.01,
            default: phi0,
            symbol: 'φ',
            digits: 2,
          },
        ]
      : []),
  ];
  const parameters = useParameters(definitions);
  const alpha = Number(parameters.values.alpha);
  const beta = Number(parameters.values.beta);
  const phi = damped ? Number(parameters.values.phi) : 1;
  const seed = useSeed(seed0);
  const series = useMemo(() => (data ? [...data] : subscriptions(seed.seed)), [data, seed.seed]);
  const n = series.length;
  const horizon = data ? 3 : HORIZON;
  const fit = useMemo(
    () => holt(series, alpha, beta, horizon, phi, initial),
    [series, alpha, beta, horizon, phi, initial],
  );
  const plain = useMemo(
    () => holt(series, alpha, beta, horizon, 1, initial),
    [series, alpha, beta, horizon, initial],
  );
  const { index, playback } = useStepTimeline({
    count: n,
    rate: data ? 0.8 : 5,
    resetKey: `${seed.seed}|${alpha}|${beta}|${phi}|${n}`,
  });
  const t = index - 1;
  const g = (v: number, d = 2) => formatNumber(v, d);
  const l0 = initial?.level ?? series[0] ?? 0;
  const b0 = initial?.trend ?? (series[1] ?? l0) - l0;
  const prevL = t <= 0 ? l0 : (fit.level[t - 1] ?? l0);
  const prevB = t <= 0 ? b0 : (fit.trend[t - 1] ?? b0);
  const phiTex = damped ? `${g(phi)} \\times ` : '';
  const tex =
    t >= 0
      ? `\\ell_{${t + 1}} = ${g(alpha)}(${g(series[t] ?? 0)}) + ${g(1 - alpha)}(${g(prevL)} + ${phiTex}${g(prevB)}) = ${g(fit.level[t] ?? 0)},\\quad b_{${t + 1}} = ${g(fit.trend[t] ?? 0)}`
      : `\\ell_t = \\alpha y_t + (1 - \\alpha)(\\ell_{t-1} + ${damped ? '\\phi ' : ''}b_{t-1}),\\quad b_t = \\beta(\\ell_t - \\ell_{t-1}) + (1 - \\beta)${damped ? '\\phi ' : ''}b_{t-1}`;
  const done = index >= n;
  const lastL = fit.level[n - 1] ?? 0;
  const lastB = fit.trend[n - 1] ?? 0;
  const plateau = damped && phi < 1 ? lastL + (phi * lastB) / (1 - phi) : Number.NaN;
  const sigma = Math.sqrt(fit.sse / n);
  const factors = etsVarianceFactors(
    { alpha, beta, gamma: 0, phi },
    { error: 'A', trend: damped ? 'Ad' : 'A', season: 'N' },
    1,
    horizon,
  );
  const band = (z: number) => ({
    start: n + 1,
    lower: fit.forecast.map((f, h) => f - z * sigma * Math.sqrt(factors[h] ?? 1)),
    upper: fit.forecast.map((f, h) => f + z * sigma * Math.sqrt(factors[h] ?? 1)),
  });
  const levelLine = series.map((_, i) => (i <= t ? (fit.level[i] ?? NaN) : Number.NaN));
  const showFan = done && !data;
  const all = [
    ...series,
    ...(done ? [...fit.forecast, ...plain.forecast] : []),
    ...(showFan ? [...band(Z95).lower, ...band(Z95).upper] : []),
  ];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.06 || 1;
  const forecastPoints = (values: readonly number[]) => [
    { x: n, y: series[n - 1] ?? lastL },
    ...values.map((y, h) => ({ x: n + h + 1, y })),
  ];
  const description =
    `Método de Holt${damped ? ` amortiguado con φ = ${g(phi)}` : ''} con α = ${g(alpha)} y β = ${g(beta)}: ${index} de ${n} datos. ` +
    `Nivel final ${g(lastL)}, pendiente final ${g(lastB)}; pronóstico a ${horizon} pasos ${g(fit.forecast[horizon - 1] ?? 0)}` +
    (damped && phi < 1 ? `, meseta ${g(plateau)}.` : '.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Datos procesados', value: `${index} de ${n}` },
        {
          label: 'Nivel',
          value: g(t >= 0 ? (fit.level[t] ?? 0) : l0),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Pendiente',
          value: g(t >= 0 ? (fit.trend[t] ?? 0) : b0),
          color: DATA_COLORS.tertiary,
        },
        {
          label: `Pronóstico a ${horizon} pasos`,
          value: done ? g(fit.forecast[horizon - 1] ?? 0) : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        ...(damped && phi < 1
          ? [{ label: 'Meseta del pronóstico', value: done ? g(plateau) : 'al terminar' }]
          : []),
      ]}
      legend={[
        { label: 'Datos', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Nivel', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Pronóstico', color: DATA_COLORS.highlight, shape: 'line' },
        ...(damped
          ? [{ label: 'Holt sin amortiguar', color: DATA_COLORS.muted, shape: 'dashed' as const }]
          : []),
        ...(showFan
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
        caption: 'Nivel y pendiente por periodo',
        columns: ['t', 'dato', 'pronóstico previo', 'nivel', 'pendiente'],
        rows: series.map((y, i) => [
          i + 1,
          g(y),
          g(fit.fitted[i] ?? 0),
          g(fit.level[i] ?? 0),
          g(fit.trend[i] ?? 0),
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
            width: 2.2,
          },
          ...(done && damped
            ? [
                {
                  points: forecastPoints(plain.forecast),
                  color: DATA_COLORS.muted,
                  width: 1.6,
                  dashed: true,
                },
              ]
            : []),
          ...(done
            ? [{ points: forecastPoints(fit.forecast), color: DATA_COLORS.highlight, width: 2.6 }]
            : []),
        ]}
        bands={
          showFan
            ? [
                { ...band(Z95), opacity: 0.15 },
                { ...band(Z80), opacity: 0.25 },
              ]
            : []
        }
        xDomain={[1, n + horizon]}
        yDomain={[lo - pad, hi + pad]}
        xLabel="mes t"
        yLabel="suscripciones (miles)"
      >
        {({ x, y }) => (
          <g>
            {t >= 0 && (
              <circle
                cx={x(t + 1)}
                cy={y(fit.fitted[t] ?? 0)}
                r={5}
                fill="none"
                stroke={DATA_COLORS.highlight}
                strokeWidth={2}
              >
                <title>{`Pronóstico previo ${g(fit.fitted[t] ?? 0)}`}</title>
              </circle>
            )}
            {done && damped && phi < 1 && Number.isFinite(plateau) && (
              <line
                x1={x(n)}
                x2={x(n + horizon)}
                y1={y(plateau)}
                y2={y(plateau)}
                stroke={DATA_COLORS.tertiary}
                strokeDasharray="2 4"
                strokeWidth={1.5}
              />
            )}
          </g>
        )}
      </FanChart>
      <p className={styles.panelTitle}>Pendiente estimada en cada periodo</p>
      <SeriesChart
        label="Pendiente de Holt"
        series={[
          {
            points: fit.trend.map((b, i) => ({ x: i + 1, y: i <= t ? b : Number.NaN })),
            color: DATA_COLORS.tertiary,
            width: 2,
          },
        ]}
        xDomain={[1, n]}
        yDomain={[Math.min(0, ...fit.trend) - 0.5, Math.max(...fit.trend) + 0.5]}
        xLabel="mes t"
        yLabel="pendiente"
        aspect={0.22}
        minHeight={130}
        maxHeight={180}
      />
    </VizFrame>
  );
}
