import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { add, multiply, transpose, type Matrix } from '../../../lib/linalg/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { kalmanFilter, localLinearTrendModel } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './KalmanFilterViz.module.css';

const LENGTH = 60;
const HORIZON = 12;
const CHUNKS = 10;
const Z95 = 1.96;

/**
 * Local linear trend model for monthly subscriptions (in thousands): the
 * data with the filtered level, the filtered slope against the true one and,
 * at the end, a straight-line forecast with a 95 % band that widens faster
 * when the slope itself can change.
 */
export function TrendView({
  title,
  noise: noise0,
  levelVar: levelVar0,
  slopeVar: slopeVar0,
  finalState,
  seed: seed0,
}: {
  title: string;
  noise: number;
  levelVar: number;
  slopeVar: number;
  finalState?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'eps',
      label: 'Varianza de la medición',
      min: 0.01,
      max: 4,
      step: 0.01,
      default: noise0,
      symbol: 'σ²_ε',
      digits: 2,
    },
    {
      type: 'number',
      key: 'eta',
      label: 'Varianza del nivel',
      min: 0,
      max: 1,
      step: 0.01,
      default: levelVar0,
      symbol: 'σ²_η',
      digits: 2,
    },
    {
      type: 'number',
      key: 'zeta',
      label: 'Varianza de la pendiente',
      min: 0,
      max: 0.1,
      step: 0.001,
      default: slopeVar0,
      symbol: 'σ²_ζ',
      digits: 3,
    },
  ];
  const parameters = useParameters(definitions);
  const eps = Number(parameters.values.eps);
  const eta = Number(parameters.values.eta);
  const zeta = Number(parameters.values.zeta);
  const seed = useSeed(seed0);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    let level = 30;
    let slope = 1.2;
    const truth: number[] = [];
    const slopes: number[] = [];
    const y: number[][] = [];
    for (let t = 0; t < LENGTH; t += 1) {
      level += slope + Math.sqrt(eta) * random.normal();
      slope += Math.sqrt(zeta) * random.normal() + (t === 30 ? -0.8 : 0);
      truth.push(level);
      slopes.push(slope);
      y.push([level + Math.sqrt(eps) * random.normal()]);
    }
    const model = localLinearTrendModel(Math.max(eta, 1e-6), Math.max(zeta, 1e-6), eps);
    const run = kalmanFilter(
      model,
      y,
      [y[0]?.[0] ?? 30, 1],
      [
        [eps, 0],
        [0, 1],
      ],
    );
    return { truth, slopes, y: y.map((v) => v[0] ?? 0), run, model };
  }, [seed.seed, eps, eta, zeta]);
  const last = sim.run.steps[LENGTH - 1];
  const state = finalState ?? last?.filteredMean ?? [0, 0];
  const cov: Matrix = last?.filteredCov ?? [
    [0, 0],
    [0, 0],
  ];
  const forecast: { mean: number; sd: number }[] = [];
  let p = cov;
  for (let h = 1; h <= HORIZON; h += 1) {
    p = add(multiply(multiply(sim.model.F, p), transpose(sim.model.F)), sim.model.Q);
    forecast.push({
      mean: (state[0] ?? 0) + h * (state[1] ?? 0),
      sd: Math.sqrt((p[0]?.[0] ?? 0) + eps),
    });
  }
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 1,
    labels: [
      ...Array.from({ length: CHUNKS + 1 }, (_, k) => `Meses hasta ${(k * LENGTH) / CHUNKS}`),
      'Pronóstico',
    ],
    rate: 2,
    resetKey: `${seed.seed}|${eps}|${eta}|${zeta}`,
  });
  const upTo = Math.min(LENGTH, (index * LENGTH) / CHUNKS);
  const done = index > CHUNKS;
  const level = sim.run.steps.map((s) => s.filteredMean[0] ?? 0);
  const slope = sim.run.steps.map((s) => s.filteredMean[1] ?? 0);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const tex = done
    ? `\\hat{y}_{n+h} = ${g(state[0] ?? 0, 1)} + h \\times ${g(state[1] ?? 0, 2)}:\\quad h = 1:\\ ${g(forecast[0]?.mean ?? 0, 1)},\\quad h = 6:\\ ${g(forecast[5]?.mean ?? 0, 1)}`
    : `\\mu_t = \\mu_{t-1} + \\beta_{t-1} + \\eta_t,\\quad \\beta_t = \\beta_{t-1} + \\zeta_t`;
  const description =
    `Tendencia lineal local con varianzas ${g(eps)}, ${g(eta)} y ${g(zeta, 3)}. Estado final: nivel ${g(state[0] ?? 0, 1)} mil y pendiente ${g(state[1] ?? 0, 2)} mil por mes; ` +
    `pronóstico ${g(forecast[0]?.mean ?? 0, 1)} mil a un mes y ${g(forecast[5]?.mean ?? 0, 1)} mil a seis, con desviación ${g(forecast[11]?.sd ?? 0)} a doce meses.`;
  const all = [
    ...sim.y,
    ...forecast.map((f) => f.mean + Z95 * f.sd),
    ...forecast.map((f) => f.mean - Z95 * f.sd),
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Nivel final', value: `${g(state[0] ?? 0, 1)} mil` },
        {
          label: 'Pendiente final',
          value: `${g(state[1] ?? 0, 2)} mil por mes`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Pronóstico a 1 mes',
          value: done ? `${g(forecast[0]?.mean ?? 0, 1)} mil` : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Pronóstico a 6 meses',
          value: done ? `${g(forecast[5]?.mean ?? 0, 1)} mil` : 'al terminar',
        },
        { label: 'Desviación a 12 meses', value: done ? g(forecast[11]?.sd ?? 0) : 'al terminar' },
      ]}
      legend={[
        { label: 'Datos', color: DATA_COLORS.muted, shape: 'circle' },
        { label: 'Nivel filtrado', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Pronóstico y banda del 95 %', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Pendiente verdadera', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Pendiente filtrada', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pronóstico',
        columns: ['meses adelante', 'pronóstico (miles)', 'desviación'],
        rows: forecast.map((f, h) => [h + 1, g(f.mean, 1), g(f.sd)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: level.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 2.2,
          },
          ...(done
            ? [
                {
                  points: forecast.map((f, h) => ({ x: LENGTH + h + 1, y: f.mean })),
                  color: DATA_COLORS.highlight,
                  width: 2.4,
                },
                {
                  points: forecast.map((f, h) => ({ x: LENGTH + h + 1, y: f.mean + Z95 * f.sd })),
                  color: DATA_COLORS.highlight,
                  width: 1.2,
                  dashed: true,
                },
                {
                  points: forecast.map((f, h) => ({ x: LENGTH + h + 1, y: f.mean - Z95 * f.sd })),
                  color: DATA_COLORS.highlight,
                  width: 1.2,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[1, LENGTH + HORIZON]}
        yDomain={[Math.min(...all) - 2, Math.max(...all) + 2]}
        xLabel="mes t"
        yLabel="suscripciones (miles)"
        aspect={0.38}
      >
        {({ x, y }) => (
          <g>
            {sim.y.slice(0, upTo).map((v, t) => (
              <circle key={t} cx={x(t + 1)} cy={y(v)} r={2.4} fill={DATA_COLORS.muted} />
            ))}
          </g>
        )}
      </SeriesChart>
      <p className={styles.panelTitle}>Pendiente verdadera y filtrada</p>
      <SeriesChart
        label="Pendiente verdadera y filtrada"
        series={[
          {
            points: sim.slopes.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.4,
          },
          {
            points: slope.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 2,
          },
        ]}
        xDomain={[1, LENGTH + HORIZON]}
        yDomain={[Math.min(...sim.slopes, ...slope) - 0.3, Math.max(...sim.slopes, ...slope) + 0.3]}
        xLabel="mes t"
        yLabel="pendiente (miles)"
        aspect={0.22}
        minHeight={140}
      />
    </VizFrame>
  );
}
