import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  ekfRangeBearingStep,
  rangeBearing,
  rangeBearingJacobian,
  type Gaussian,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { positionCov } from './kalmanGeometry.ts';
import { TrackPlane } from './TrackPlane.tsx';

const STEPS = 30;
const RANGE_SD = 0.3;
const Q = 0.01;
const F = [
  [1, 0, 1, 0],
  [0, 1, 0, 1],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];
const QM = [
  [Q / 4, 0, Q / 2, 0],
  [0, Q / 4, 0, Q / 2],
  [Q / 2, 0, Q, 0],
  [0, Q / 2, 0, Q],
];

/**
 * Extended Kalman filter: a sensor at the origin measures the range and the
 * bearing of a moving target. The nonlinear measurement is linearized at each
 * predicted position; the plane shows the true path, the measurements
 * converted to positions, the estimate and its uncertainty ellipse.
 */
export function EkfView({
  title,
  angleNoise: angleNoise0,
  initialSd: initialSd0,
  initialError: initialError0,
  start,
  seed: seed0,
}: {
  title: string;
  angleNoise: number;
  initialSd: number;
  initialError: number;
  start?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'angulo',
      label: 'Ruido del ángulo',
      min: 0.5,
      max: 20,
      step: 0.5,
      default: angleNoise0,
      symbol: 'σ_θ',
      unit: '°',
      digits: 1,
    },
    {
      type: 'number',
      key: 'incertidumbre',
      label: 'Incertidumbre inicial',
      min: 0.1,
      max: 20,
      step: 0.1,
      default: initialSd0,
      symbol: 'σ₀',
      unit: 'm',
      digits: 1,
    },
    {
      type: 'number',
      key: 'error',
      label: 'Error de arranque',
      min: 0,
      max: 15,
      step: 0.5,
      default: initialError0,
      symbol: 'e₀',
      unit: 'm',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const angleSd = (Number(parameters.values.angulo) * Math.PI) / 180;
  const sd0 = Number(parameters.values.incertidumbre);
  const err0 = Number(parameters.values.error);
  const seed = useSeed(seed0);
  const startKey = start ? start.join(',') : '';
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    const origin = startKey ? startKey.split(',').map(Number) : [-12, 6];
    const velocity = startKey ? [0, 0] : [0.9, -0.15];
    const truth: number[][] = [];
    const measured: number[][] = [];
    const ys: [number, number][] = [];
    let x = [origin[0] ?? 0, origin[1] ?? 0, velocity[0] ?? 0, velocity[1] ?? 0];
    for (let t = 0; t < STEPS; t += 1) {
      if (t > 0) x = [(x[0] ?? 0) + (x[2] ?? 0), (x[1] ?? 0) + (x[3] ?? 0), x[2] ?? 0, x[3] ?? 0];
      truth.push(x);
      const [r, b] = rangeBearing(x[0] ?? 0, x[1] ?? 0);
      const y: [number, number] = [r + RANGE_SD * random.normal(), b + angleSd * random.normal()];
      ys.push(y);
      measured.push([y[0] * Math.cos(y[1]), y[0] * Math.sin(y[1])]);
    }
    const first = truth[0] ?? [0, 0, 0, 0];
    let prior: Gaussian = {
      mean: [
        (first[0] ?? 0) - err0 / Math.SQRT2,
        (first[1] ?? 0) + err0 / Math.SQRT2,
        velocity[0] ?? 0,
        velocity[1] ?? 0,
      ],
      cov: [
        [sd0 * sd0, 0, 0, 0],
        [0, sd0 * sd0, 0, 0],
        [0, 0, 0.25, 0],
        [0, 0, 0, 0.25],
      ],
    };
    // The prior refers to the step before the first measurement.
    prior = {
      mean: [
        (prior.mean[0] ?? 0) - (velocity[0] ?? 0),
        (prior.mean[1] ?? 0) - (velocity[1] ?? 0),
        prior.mean[2] ?? 0,
        prior.mean[3] ?? 0,
      ],
      cov: prior.cov,
    };
    const steps = ys.map((y) => {
      const out = ekfRangeBearingStep(
        prior,
        F,
        QM,
        [
          [RANGE_SD * RANGE_SD, 0],
          [0, angleSd * angleSd],
        ],
        y,
      );
      prior = out.filtered;
      return out;
    });
    return { truth, measured, ys, steps };
  }, [seed.seed, angleSd, sd0, err0, startKey]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: 3,
    resetKey: `${seed.seed}|${angleSd}|${sd0}|${err0}`,
  });
  // With a given static position the readouts stay on the first step, where the prediction is that position.
  const t = startKey ? 1 : Math.max(1, index);
  const step = sim.steps[t - 1];
  const pred = step?.predicted.mean ?? [0, 0];
  const j = rangeBearingJacobian(pred[0] ?? 0, pred[1] ?? 0);
  const [predRange] = rangeBearing(pred[0] ?? 0, pred[1] ?? 0);
  const est = sim.steps.slice(0, index).map((s) => s.filtered.mean);
  const last = est[est.length - 1] ?? [0, 0];
  const truthNow = sim.truth[Math.max(0, index - 1)] ?? [0, 0];
  const error = Math.hypot(
    (last[0] ?? 0) - (truthNow[0] ?? 0),
    (last[1] ?? 0) - (truthNow[1] ?? 0),
  );
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex = `\\hat{\\mathbf{x}}_{${t}|${t - 1}} = (${g(pred[0] ?? 0, 2)},\\ ${g(pred[1] ?? 0, 2)}),\\quad h = ${g(predRange, 2)},\\quad \\mathbf{H}_r = (${g(j[0]?.[0] ?? 0)},\\ ${g(j[0]?.[1] ?? 0)}),\\quad y_r = ${g(sim.ys[t - 1]?.[0] ?? 0, 2)}`;
  const description =
    `Sensor en el origen con ruido de distancia ${RANGE_SD} m y de ángulo ${g((angleSd * 180) / Math.PI, 1)} grados. ` +
    `En el paso ${t}, la predicción está en (${g(pred[0] ?? 0, 2)}, ${g(pred[1] ?? 0, 2)}), a distancia ${g(predRange, 2)}, y la fila de la jacobiana de la distancia es (${g(j[0]?.[0] ?? 0)}, ${g(j[0]?.[1] ?? 0)}). ` +
    `Error de la estimación: ${g(error, 2)} m.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Distancia predicha', value: `${g(predRange, 2)} m` },
        {
          label: 'Jacobiana de la distancia',
          value: `(${g(j[0]?.[0] ?? 0)}, ${g(j[0]?.[1] ?? 0)})`,
          color: DATA_COLORS.tertiary,
        },
        { label: 'Innovación de la distancia', value: `${g(step?.innovation[0] ?? 0, 2)} m` },
        {
          label: 'Error de la estimación',
          value: `${g(error, 2)} m`,
          color: error > 5 ? DATA_COLORS.negative : DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Trayectoria verdadera', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Medición convertida a posición', color: DATA_COLORS.secondary, shape: 'ring' },
        { label: 'Estimación del filtro extendido', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Sensor', color: DATA_COLORS.tertiary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Mediciones y estimaciones',
        columns: ['t', 'distancia medida', 'ángulo medido (rad)', 'x estimada', 'y estimada'],
        rows: sim.ys.map((y, i) => [
          i + 1,
          g(y[0], 2),
          g(y[1]),
          g(sim.steps[i]?.filtered.mean[0] ?? 0, 2),
          g(sim.steps[i]?.filtered.mean[1] ?? 0, 2),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <TrackPlane
        label={description}
        truth={sim.truth.slice(0, index)}
        measurements={sim.measured.slice(0, index)}
        estimates={est}
        ellipses={
          step
            ? [
                {
                  center: step.filtered.mean,
                  cov: positionCov(step.filtered.cov),
                  color: DATA_COLORS.primary,
                },
              ]
            : []
        }
        sensor={[0, 0]}
      />
    </VizFrame>
  );
}
