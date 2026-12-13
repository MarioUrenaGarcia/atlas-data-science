import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  etsVarianceFactors,
  holtWinters,
  type SeasonalForm,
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

const YEARS = 8;
const PERIOD = 12;
const HORIZON = 24;
const Z80 = 1.2816;
const Z95 = 1.96;
const MONTHS = ['e', 'f', 'm', 'a', 'm', 'j', 'j', 'a', 's', 'o', 'n', 'd'];
const SHAPE = [-0.6, -0.55, -0.35, -0.1, 0.2, 0.55, 1, 0.9, 0.3, -0.25, -0.5, -0.6];

/** Monthly hotel nights (thousands) with growth and a summer peak that is fixed or grows with the level. */
function hotelNights(seed: number, growing: boolean): number[] {
  const random = new Random(seed);
  return Array.from({ length: YEARS * PERIOD }, (_, t) => {
    const level = 100 + 1.5 * t;
    const s = SHAPE[t % PERIOD] ?? 0;
    return (
      level + (growing ? level * 0.3 * s : 40 * s) + random.normal(0, growing ? 0.02 * level : 3)
    );
  });
}

/**
 * Holt-Winters year by year: level, slope and seasonal indices update with
 * each observation, and at the end the forecast of two years follows the
 * last pattern. The selector switches between additive and multiplicative
 * seasonality.
 */
export function HoltWintersView({
  title,
  form: form0,
  alpha: alpha0,
  beta: beta0,
  gamma: gamma0,
  growing,
  seed: seed0,
}: {
  title: string;
  form: SeasonalForm;
  alpha: number;
  beta: number;
  gamma: number;
  growing: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'forma',
      label: 'Estacionalidad',
      options: [
        { value: 'aditiva', label: 'Aditiva' },
        { value: 'multiplicativa', label: 'Multiplicativa' },
      ],
      default: form0,
    },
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
    {
      type: 'number',
      key: 'gamma',
      label: 'Suavizamiento estacional',
      min: 0,
      max: 0.99,
      step: 0.01,
      default: gamma0,
      symbol: 'γ',
      digits: 2,
    },
    { type: 'toggle', key: 'creciente', label: 'Pico que crece con el nivel', default: growing },
  ];
  const parameters = useParameters(definitions);
  const form = parameters.values.forma as SeasonalForm;
  const alpha = Number(parameters.values.alpha);
  const beta = Number(parameters.values.beta);
  const gamma = Number(parameters.values.gamma);
  const isGrowing = Boolean(parameters.values.creciente);
  const seed = useSeed(seed0);
  const series = useMemo(() => hotelNights(seed.seed, isGrowing), [seed.seed, isGrowing]);
  const fit = useMemo(
    () => holtWinters(series, PERIOD, alpha, beta, gamma, form, HORIZON),
    [series, alpha, beta, gamma, form],
  );
  const n = series.length;
  const { index: year, playback } = useStepTimeline({
    count: YEARS,
    labels: Array.from({ length: YEARS + 1 }, (_, k) =>
      k === 0 ? 'Valores iniciales' : `Año ${k} procesado`,
    ),
    rate: 0.8,
    resetKey: `${seed.seed}|${form}|${alpha}|${beta}|${gamma}|${isGrowing}`,
  });
  const upTo = year * PERIOD;
  const t = upTo - 1;
  const done = year >= YEARS;
  const neutral = form === 'aditiva' ? 0 : 1;
  const indices = Array.from({ length: PERIOD }, (_, j) => {
    if (t < j) return neutral;
    // Index of season j as last updated at or before t.
    const pos = j + PERIOD * Math.floor((t - j) / PERIOD);
    return fit.seasonal[pos] ?? neutral;
  });
  const g = (v: number, d = 2) => formatNumber(v, d);
  const residuals = series.map((y, i) =>
    form === 'aditiva' ? y - (fit.fitted[i] ?? 0) : y / (fit.fitted[i] ?? 1) - 1,
  );
  const sse = fit.sse;
  const tex =
    t >= 0
      ? `\\ell_{${t + 1}} = ${g(fit.level[t] ?? 0)},\\ b_{${t + 1}} = ${g(fit.trend[t] ?? 0)},\\ s_{\\text{jul}} = ${g(indices[6] ?? neutral, 3)}`
      : form === 'aditiva'
        ? '\\hat{y}_{t+h|t} = \\ell_t + h\\,b_t + s_{t+h-m(k+1)}'
        : '\\hat{y}_{t+h|t} = (\\ell_t + h\\,b_t)\\, s_{t+h-m(k+1)}';
  const sigma = Math.sqrt(sse / n);
  const factors = etsVarianceFactors(
    { alpha, beta, gamma, phi: 1 },
    { error: 'A', trend: 'A', season: 'A' },
    PERIOD,
    HORIZON,
  );
  const showFan = done && form === 'aditiva';
  const band = (z: number) => ({
    start: n + 1,
    lower: fit.forecast.map((f, h) => f - z * sigma * Math.sqrt(factors[h] ?? 1)),
    upper: fit.forecast.map((f, h) => f + z * sigma * Math.sqrt(factors[h] ?? 1)),
  });
  const all = [
    ...series,
    ...(done ? fit.forecast : []),
    ...(showFan ? [...band(Z95).lower, ...band(Z95).upper] : []),
  ];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.06;
  const description =
    `Holt-Winters ${form} con α = ${g(alpha)}, β = ${g(beta)} y γ = ${g(gamma)}: ${year} de ${YEARS} años procesados. ` +
    `Suma de cuadrados de los errores a un paso ${g(sse, 0)}; índice de julio ${g(indices[6] ?? neutral, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Años procesados', value: `${year} de ${YEARS}` },
        {
          label: 'Nivel',
          value: t >= 0 ? g(fit.level[t] ?? 0) : 'inicial',
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Pendiente',
          value: t >= 0 ? g(fit.trend[t] ?? 0) : 'inicial',
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Índice de julio',
          value: g(indices[6] ?? neutral, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Suma de cuadrados de los errores a un paso', value: g(sse, 0) },
      ]}
      legend={[
        { label: 'Noches de hotel', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Pronóstico a un paso', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Pronóstico de dos años', color: DATA_COLORS.highlight, shape: 'line' },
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
        caption: 'Estados y residuos por mes',
        columns: ['t', 'dato', 'pronóstico previo', 'nivel', 'pendiente', 'índice', 'residuo'],
        rows: series.map((y, i) => [
          i + 1,
          g(y),
          g(fit.fitted[i] ?? 0),
          g(fit.level[i] ?? 0),
          g(fit.trend[i] ?? 0),
          g(fit.seasonal[i] ?? 0, 3),
          g(residuals[i] ?? 0, 3),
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
            width: 1.3,
          },
          {
            points: fit.fitted.map((y, i) => ({ x: i + 1, y: i < upTo ? y : Number.NaN })),
            color: DATA_COLORS.secondary,
            width: 1.6,
            dashed: true,
          },
          ...(done
            ? [
                {
                  points: fit.forecast.map((y, h) => ({ x: n + h + 1, y })),
                  color: DATA_COLORS.highlight,
                  width: 2.4,
                },
              ]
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
        xDomain={[1, n + HORIZON]}
        yDomain={[lo - pad, hi + pad]}
        xLabel="mes t"
        yLabel="noches de hotel (miles)"
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Índices estacionales actuales</p>
          <ChartSvg
            label="Índices estacionales"
            aspect={0.55}
            minHeight={160}
            maxHeight={210}
            margins={{ left: 52, bottom: 36 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const names = MONTHS.map((m, j) => `${m}${j}`);
              const x = scaleBand<string>()
                .domain(names)
                .range([left, left + width])
                .padding(0.2);
              const vals = [...indices, neutral];
              const lo2 = Math.min(...vals);
              const hi2 = Math.max(...vals);
              const pad2 = (hi2 - lo2) * 0.12 || 0.1;
              const y = scaleLinear()
                .domain([lo2 - pad2, hi2 + pad2])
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
                  {indices.map((v, j) => (
                    <g key={j}>
                      <rect
                        x={x(names[j] ?? '')}
                        width={x.bandwidth()}
                        y={Math.min(y(v), y(neutral))}
                        height={Math.abs(y(v) - y(neutral))}
                        fill={j === 6 ? DATA_COLORS.highlight : DATA_COLORS.secondary}
                      />
                      <text
                        x={(x(names[j] ?? '') ?? 0) + x.bandwidth() / 2}
                        y={top + height + 14}
                        textAnchor="middle"
                        className={styles.chartLabel}
                      >
                        {MONTHS[j]}
                      </text>
                    </g>
                  ))}
                </>
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>
            Residuos {form === 'aditiva' ? '(en miles)' : '(relativos)'}
          </p>
          <ChartSvg
            label="Residuos"
            aspect={0.55}
            minHeight={160}
            maxHeight={210}
            margins={{ left: 52, bottom: 36 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleLinear()
                .domain([1, n])
                .range([left, left + width]);
              const shown = residuals.slice(PERIOD, upTo);
              const ext = Math.max(...residuals.slice(PERIOD).map(Math.abs), 1e-6) * 1.1;
              const y = scaleLinear()
                .domain([-ext, ext])
                .range([top + height, top]);
              return (
                <>
                  <Axis scale={y} orientation="left" position={left} gridLength={width} ticks={4} />
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={top + height}
                    ticks={5}
                    label="mes t"
                  />
                  {shown.map((r, i) => (
                    <circle
                      key={i}
                      cx={x(i + PERIOD + 1)}
                      cy={y(r)}
                      r={2.4}
                      fill={DATA_COLORS.neutral}
                    />
                  ))}
                </>
              );
            }}
          </ChartSvg>
        </div>
      </div>
    </VizFrame>
  );
}
