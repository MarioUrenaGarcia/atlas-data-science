import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  STATE_MODEL_IDS,
  effectiveSampleSize,
  kalmanStep,
  propagate,
  reweight,
  simulateStateModel,
  stateModel,
  systematicResample,
  weightedMoments,
  type KalmanState,
  type StateModelId,
} from '../../../lib/stochastic/particleFilter.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './HMMViz.module.css';
import type { ModeConfig } from './schema.ts';

const TARGET_SECONDS = 15;
/** Resampling is triggered when the effective sample size drops below this share of N. */
const RESAMPLE_SHARE = 0.5;
/** Largest radius of a particle dot, reached by a particle that carries all the weight. */
const MAX_DOT = 7;
const MIN_DOT = 1.2;
const BAND_Z = 2;

const MODEL_LABELS: Record<StateModelId, string> = {
  lineal: 'Lineal gaussiano (con filtro de Kalman)',
  'no-lineal': 'Crecimiento no lineal, se observa x²/20',
};

interface Snapshot {
  particles: number[];
  weights: number[];
  mean: number;
  sd: number;
  ess: number;
  resampled: boolean;
}

interface ParticleViewProps {
  config: ModeConfig<'particulas'>;
  title: string;
  seed: number;
}

/**
 * Bootstrap particle filter on a one-dimensional state-space model. At each
 * time the particles move through the transition, are weighted by the
 * likelihood of the new observation and, when the effective sample size
 * falls below N/2, are resampled. The dots at the current time are the
 * particles, with area proportional to their weight; in the linear model the
 * filter mean is compared with the exact Kalman filter.
 */
export function ParticleView({ config, title, seed: initialSeed }: ParticleViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'modeloEstado',
        label: 'Modelo',
        options: STATE_MODEL_IDS.map((value) => ({ value, label: MODEL_LABELS[value] })),
        default: config.modeloEstado ?? 'lineal',
      },
      {
        type: 'number',
        key: 'particulas',
        label: 'Partículas',
        symbol: 'N',
        min: 10,
        max: 2000,
        step: 10,
        default: config.particulas ?? 200,
      },
      {
        type: 'number',
        key: 'ruidoProceso',
        label: 'Ruido del proceso',
        symbol: 'σ_v',
        min: 0.1,
        max: 5,
        step: 0.1,
        digits: 1,
        default: config.ruidoProceso ?? 1,
      },
      {
        type: 'number',
        key: 'ruidoObservacion',
        label: 'Ruido de la observación',
        symbol: 'σ_w',
        min: 0.1,
        max: 5,
        step: 0.1,
        digits: 1,
        default: config.ruidoObservacion ?? 1,
      },
      {
        type: 'toggle',
        key: 'remuestreo',
        label: 'Remuestrear cuando N efectivo < N/2',
        default: config.remuestreo ?? true,
      },
    ],
    [
      config.modeloEstado,
      config.particulas,
      config.ruidoProceso,
      config.ruidoObservacion,
      config.remuestreo,
    ],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number | boolean>;
  const modelId = values.modeloEstado as StateModelId;
  const count = Number(values.particulas);
  const processSd = Number(values.ruidoProceso);
  const observationSd = Number(values.ruidoObservacion);
  const resample = Boolean(values.remuestreo);
  const length = config.pasos ?? 50;
  const seed = useSeed(initialSeed);
  const model = useMemo(() => stateModel(modelId), [modelId]);

  const run = useMemo(() => {
    const random = new Random(seed.seed);
    const sim = simulateStateModel(model, length, processSd, observationSd, random);
    let particles = Array.from({ length: count }, () =>
      random.normal(model.initialMean, model.initialSd),
    );
    let weights = new Array<number>(count).fill(1 / count);
    const snapshots: Snapshot[] = [];
    for (let t = 1; t <= length; t += 1) {
      particles = propagate(particles, model, t, processSd, random);
      weights = reweight(particles, weights, sim.observations[t - 1] ?? 0, model, observationSd);
      const { mean, sd } = weightedMoments(particles, weights);
      const ess = effectiveSampleSize(weights);
      const snapshot: Snapshot = { particles, weights, mean, sd, ess, resampled: false };
      if (resample && ess < RESAMPLE_SHARE * count) {
        const indices = systematicResample(weights, random.uniform(0, 1));
        particles = indices.map((i) => particles[i] ?? 0);
        weights = new Array<number>(count).fill(1 / count);
        snapshot.resampled = true;
      }
      snapshots.push(snapshot);
    }
    const kalman: KalmanState[] = [];
    if (model.linearCoefficient !== null) {
      let state: KalmanState = { mean: model.initialMean, variance: model.initialSd ** 2 };
      for (let t = 0; t < length; t += 1) {
        state = kalmanStep(
          state,
          sim.observations[t] ?? 0,
          model.linearCoefficient,
          processSd,
          observationSd,
        );
        kalman.push(state);
      }
    }
    return { sim, snapshots, kalman };
  }, [model, length, count, processSd, observationSd, resample, seed.seed]);
  const { sim, snapshots, kalman } = run;

  const { index, playback } = useStepTimeline({
    count: length,
    rate: Math.max(2, length / TARGET_SECONDS),
    resetKey: `${modelId}|${count}|${processSd}|${observationSd}|${resample}|${seed.seed}`,
  });
  const t = index;
  const current = t > 0 ? snapshots[t - 1] : undefined;
  const truth = t > 0 ? (sim.states[t - 1] ?? 0) : 0;
  const shown = snapshots.slice(0, t);
  const resampledCount = shown.filter((s) => s.resampled).length;
  const rmse =
    t > 0
      ? Math.sqrt(shown.reduce((sum, s, k) => sum + (s.mean - (sim.states[k] ?? 0)) ** 2, 0) / t)
      : 0;
  const linear = model.linearCoefficient !== null;
  const kalmanNow = t > 0 ? kalman[t - 1] : undefined;
  const f = (v: number, d = 2) => formatNumber(v, d);

  const allValues = [
    ...sim.states,
    ...snapshots.flatMap((s) => [s.mean - BAND_Z * s.sd, s.mean + BAND_Z * s.sd]),
    ...(linear ? sim.observations : []),
  ];
  const yDomain: [number, number] = [Math.min(...allValues) - 1, Math.max(...allValues) + 1];
  const series = [
    {
      points: sim.states.slice(0, t).map((y, k) => ({ x: k + 1, y })),
      color: DATA_COLORS.text,
      width: 1.6,
    },
    {
      points: shown.map((s, k) => ({ x: k + 1, y: s.mean })),
      color: DATA_COLORS.primary,
      width: 2.2,
    },
    {
      points: shown.map((s, k) => ({ x: k + 1, y: s.mean + BAND_Z * s.sd })),
      color: DATA_COLORS.primary,
      width: 1,
      dashed: true,
    },
    {
      points: shown.map((s, k) => ({ x: k + 1, y: s.mean - BAND_Z * s.sd })),
      color: DATA_COLORS.primary,
      width: 1,
      dashed: true,
    },
    ...(linear
      ? [
          {
            points: kalman.slice(0, t).map((s, k) => ({ x: k + 1, y: s.mean })),
            color: DATA_COLORS.secondary,
            width: 1.6,
            dashed: true,
          },
          {
            points: sim.observations.slice(0, t).map((y, k) => ({ x: k + 1, y })),
            color: DATA_COLORS.neutral,
            width: 0,
            dots: true,
          },
        ]
      : []),
  ];

  const header = current
    ? `w_t^{(i)} \\propto w_{t-1}^{(i)}\\, p(y_t \\mid x_t^{(i)}), \\quad \\hat{x}_{${t}} = \\sum_i w_{${t}}^{(i)} x_{${t}}^{(i)} = ${f(current.mean)}, \\quad N_{\\text{ef}} = \\frac{1}{\\sum_i (w_{${t}}^{(i)})^2} = ${f(current.ess, 1)}`
    : `x_t^{(i)} \\sim p(x_t \\mid x_{t-1}^{(i)}), \\qquad w_t^{(i)} \\propto w_{t-1}^{(i)}\\, p(y_t \\mid x_t^{(i)}), \\qquad N_{\\text{ef}} = 1 \\big/ \\textstyle\\sum_i (w_t^{(i)})^2`;

  const description = current
    ? `${MODEL_LABELS[modelId]}, ${count} partículas. En t = ${t} el estado real es ${f(truth)} y la media del filtro ${f(current.mean)} con desviación ${f(current.sd)}; ` +
      `el tamaño efectivo es ${f(current.ess, 1)} y hubo ${resampledCount} remuestreos. Error cuadrático medio hasta ahora: ${f(rmse)}.` +
      (kalmanNow ? ` El filtro de Kalman da ${f(kalmanNow.mean)}.` : '')
    : `${MODEL_LABELS[modelId]}, ${count} partículas listas para filtrar ${length} observaciones.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: `${t} de ${length}` },
        {
          label: 'Estado real xₜ',
          value: current ? f(truth) : 'sin iniciar',
          color: DATA_COLORS.text,
        },
        {
          label: 'Media del filtro',
          value: current ? f(current.mean) : 'sin iniciar',
          color: DATA_COLORS.primary,
        },
        { label: 'Desviación del filtro', value: current ? f(current.sd) : 'sin iniciar' },
        ...(linear
          ? [
              {
                label: 'Media de Kalman (exacta)',
                value: kalmanNow ? f(kalmanNow.mean) : 'sin iniciar',
                color: DATA_COLORS.secondary,
              },
            ]
          : []),
        {
          label: 'Tamaño efectivo N_ef',
          value: current ? `${f(current.ess, 1)} de ${count}` : 'sin iniciar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Remuestreos', value: String(resampledCount) },
        { label: 'Error cuadrático medio', value: f(rmse) },
      ]}
      legend={[
        { label: 'Estado real', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Media del filtro y banda ±2 desviaciones',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        ...(linear
          ? [
              { label: 'Filtro de Kalman', color: DATA_COLORS.secondary, shape: 'dashed' as const },
              { label: 'Observaciones', color: DATA_COLORS.neutral, shape: 'circle' as const },
            ]
          : []),
        { label: 'Partículas (área según su peso)', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Estado oculto, partículas y estimación del filtro</p>
      <SeriesChart
        series={series}
        xDomain={[0, length + 1]}
        yDomain={yDomain}
        label={description}
        xLabel="tiempo t"
        yLabel="estado x"
        aspect={0.5}
        minHeight={260}
      >
        {({ x, y }) =>
          current
            ? current.particles.map((value, i) => (
                <circle
                  key={i}
                  cx={x(t)}
                  cy={y(value)}
                  r={Math.max(MIN_DOT, MAX_DOT * Math.sqrt(current.weights[i] ?? 0))}
                  fill={DATA_COLORS.highlight}
                  fillOpacity={0.45}
                />
              ))
            : null
        }
      </SeriesChart>
      <p className={styles.panelTitle}>Tamaño efectivo de la muestra</p>
      <SeriesChart
        series={[
          {
            points: shown.map((s, k) => ({ x: k + 1, y: s.ess })),
            color: DATA_COLORS.highlight,
            width: 1.6,
            dots: true,
          },
          {
            points: [
              { x: 0, y: RESAMPLE_SHARE * count },
              { x: length + 1, y: RESAMPLE_SHARE * count },
            ],
            color: DATA_COLORS.negative,
            width: 1,
            dashed: true,
          },
        ]}
        xDomain={[0, length + 1]}
        yDomain={[0, count]}
        label={`Tamaño efectivo de la muestra en cada tiempo, con el umbral N/2 = ${RESAMPLE_SHARE * count}`}
        xLabel="tiempo t"
        yLabel="N_ef"
        aspect={0.25}
        minHeight={150}
      />
    </VizFrame>
  );
}
