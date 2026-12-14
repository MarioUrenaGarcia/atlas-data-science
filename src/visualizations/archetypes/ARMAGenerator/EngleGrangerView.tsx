import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber, formatPercent } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { dickeyFullerCriticalValues, engleGranger } from '../../../lib/timeseries/index.ts';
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
import styles from './ARMAGenerator.module.css';

const SIMULATIONS = 200;
const STAGES = [
  'Nube de puntos y recta de regresión',
  'Residuos de la regresión',
  'Estadístico τ contra los dos valores críticos',
  `${SIMULATIONS} pares de caminatas independientes`,
];

/** Pair of series: x a random walk, y = 2 x + AR(0.6) deviation, or an independent walk. */
function pair(n: number, cointegrated: boolean, random: Random): { x: number[]; y: number[] } {
  let w = 0;
  let u = 0;
  let v = 0;
  const x: number[] = [];
  const y: number[] = [];
  for (let t = 0; t < n; t += 1) {
    w += random.normal(0, 1);
    u = 0.6 * u + random.normal(0, 1);
    v += random.normal(0, 1);
    x.push(w);
    y.push(cointegrated ? 2 * w + u : v);
  }
  return { x, y };
}

/**
 * The two Engle-Granger steps: regression of y on x, then a Dickey-Fuller
 * regression on its residuals, whose tau is compared with the Dickey-Fuller
 * and the Engle-Granger critical values. A last step repeats the test on
 * independent walks and counts the spurious rejections of each critical value.
 */
export function EngleGrangerView({
  title,
  cointegrated: cointegrated0,
  length,
  seed: seed0,
}: {
  title: string;
  cointegrated: boolean;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    { type: 'toggle', key: 'cointegradas', label: 'Series cointegradas', default: cointegrated0 },
    {
      type: 'number',
      key: 'n',
      label: 'Número de observaciones',
      min: 50,
      max: 500,
      step: 50,
      default: length,
      symbol: 'T',
    },
  ];
  const parameters = useParameters(definitions);
  const cointegrated = Boolean(parameters.values.cointegradas);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const data = useMemo(
    () => pair(n, cointegrated, new Random(seed.seed)),
    [n, cointegrated, seed.seed],
  );
  const eg = engleGranger(data.y, data.x, 1);
  const df5 = dickeyFullerCriticalValues('c', n - 2)['5%'];
  const eg5 = eg.criticalValues['5%'];
  const spurious = useMemo(() => {
    const random = new Random(seed.seed + 1);
    let df = 0;
    let egCount = 0;
    for (let s = 0; s < SIMULATIONS; s += 1) {
      const p = pair(n, false, random);
      const r = engleGranger(p.y, p.x, 1);
      if (r.statistic < df5) df += 1;
      if (r.statistic < r.criticalValues['5%']) egCount += 1;
    }
    return { df: df / SIMULATIONS, eg: egCount / SIMULATIONS };
  }, [n, seed.seed, df5]);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${seed.seed}|${n}|${cointegrated}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const verdict =
    eg.statistic < eg5
      ? 'se rechaza la ausencia de cointegración'
      : 'no se rechaza la ausencia de cointegración';
  const tex =
    [
      `\\hat{y}_t = ${g(eg.intercept, 2)} + ${g(eg.slope)}\\,x_t`,
      `\\Delta \\hat{u}_t = \\gamma\\,\\hat{u}_{t-1} + \\delta\\,\\Delta\\hat{u}_{t-1} + e_t`,
      `\\tau = ${g(eg.statistic)},\\quad c_{\\text{DF}} = ${g(df5)},\\quad c_{\\text{EG}} = ${g(eg5)}`,
      `\\text{rechazos falsos: DF } ${formatPercent(spurious.df, 1).replace('%', '\\%')},\\ \\text{EG } ${formatPercent(spurious.eg, 1).replace('%', '\\%')}`,
    ][index] ?? '';
  const description =
    `${cointegrated ? 'Series cointegradas' : 'Caminatas independientes'}, T = ${n}. Regresión: pendiente ${g(eg.slope)}. ` +
    `τ = ${g(eg.statistic)}; valor crítico de Dickey-Fuller ${g(df5)} y de Engle-Granger ${g(eg5)}: ${verdict}. ` +
    `En ${SIMULATIONS} pares independientes, el valor crítico de Dickey-Fuller rechaza en ${formatPercent(spurious.df, 1)} de los casos y el de Engle-Granger en ${formatPercent(spurious.eg, 1)}.`;
  const xs = data.x;
  const ys = data.y;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Pendiente estimada', value: g(eg.slope) },
        {
          label: 'Estadístico τ',
          value: index >= 2 ? g(eg.statistic) : 'en el paso 3',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Valor crítico de Dickey-Fuller (5 %)',
          value: g(df5),
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Valor crítico de Engle-Granger (5 %)',
          value: g(eg5),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Rechazos falsos con cada valor crítico',
          value:
            index >= 3
              ? `${formatPercent(spurious.df, 1)} y ${formatPercent(spurious.eg, 1)}`
              : 'al terminar',
        },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Recta de regresión', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Valor crítico de Dickey-Fuller', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Valor crítico de Engle-Granger', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Resultados',
        columns: ['cantidad', 'valor'],
        rows: [
          ['pendiente', g(eg.slope)],
          ['τ', g(eg.statistic)],
          ['crítico Dickey-Fuller', g(df5)],
          ['crítico Engle-Granger', g(eg5)],
          ['rechazos falsos Dickey-Fuller', formatPercent(spurious.df, 1)],
          ['rechazos falsos Engle-Granger', formatPercent(spurious.eg, 1)],
        ],
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>y contra x</p>
          <ChartSvg
            label="Nube de puntos con la recta de regresión"
            aspect={0.85}
            minHeight={220}
            maxHeight={320}
            margins={{ left: 52, bottom: 46 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleLinear()
                .domain([Math.min(...xs), Math.max(...xs)])
                .nice()
                .range([left, left + width]);
              const y = scaleLinear()
                .domain([Math.min(...ys), Math.max(...ys)])
                .nice()
                .range([top + height, top]);
              const [x0, x1] = x.domain() as [number, number];
              return (
                <>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={left}
                    gridLength={width}
                    ticks={5}
                    label="y"
                  />
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={top + height}
                    ticks={5}
                    label="x"
                  />
                  {xs.map((v, t) => (
                    <circle
                      key={t}
                      cx={x(v)}
                      cy={y(ys[t] ?? 0)}
                      r={2.2}
                      fill={DATA_COLORS.primary}
                      opacity={0.55}
                    />
                  ))}
                  <line
                    x1={x(x0)}
                    x2={x(x1)}
                    y1={y(eg.intercept + eg.slope * x0)}
                    y2={y(eg.intercept + eg.slope * x1)}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2.5}
                  />
                </>
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>Residuos</p>
          <SeriesChart
            label="Residuos de la regresión"
            series={
              index >= 1
                ? [
                    {
                      points: eg.residuals.map((v, t) => ({ x: t + 1, y: v })),
                      color: DATA_COLORS.neutral,
                      width: 1.1,
                    },
                  ]
                : []
            }
            xDomain={[1, n]}
            yDomain={[Math.min(...eg.residuals) - 0.3, Math.max(...eg.residuals) + 0.3]}
            xLabel="tiempo t"
            yLabel="residuo"
            aspect={0.85}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>Estadístico τ y valores críticos</p>
      <ChartSvg
        label="Estadístico tau frente a los valores críticos"
        aspect={0.18}
        minHeight={100}
        maxHeight={140}
        margins={{ left: 20, right: 20, bottom: 42 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const lo = Math.min(-6, eg.statistic - 0.5);
          const hi = Math.max(0.5, eg.statistic + 0.5);
          const x = scaleLinear()
            .domain([lo, hi])
            .range([left, left + width]);
          const mid = top + height / 2;
          return (
            <>
              <Axis scale={x} orientation="bottom" position={top + height} ticks={6} label="τ" />
              <line
                x1={x(df5)}
                x2={x(df5)}
                y1={top}
                y2={top + height}
                stroke={DATA_COLORS.tertiary}
                strokeWidth={2}
                strokeDasharray="5 3"
              />
              <line
                x1={x(eg5)}
                x2={x(eg5)}
                y1={top}
                y2={top + height}
                stroke={DATA_COLORS.negative}
                strokeWidth={2}
                strokeDasharray="5 3"
              />
              {index >= 2 && (
                <circle cx={x(eg.statistic)} cy={mid} r={7} fill={DATA_COLORS.highlight} />
              )}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
