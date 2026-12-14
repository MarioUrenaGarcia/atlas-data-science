import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { planarTrack } from './kalmanGeometry.ts';
import { TrackPlane } from './TrackPlane.tsx';

const STEPS = 40;

function rmse(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): number {
  const pairs = a.map((p, i) => [p, b[i] ?? []] as const).filter(([, q]) => Number.isFinite(q[0]));
  return Math.sqrt(
    pairs.reduce(
      (s, [p, q]) => s + ((p[0] ?? 0) - (q[0] ?? 0)) ** 2 + ((p[1] ?? 0) - (q[1] ?? 0)) ** 2,
      0,
    ) / Math.max(1, pairs.length),
  );
}

/**
 * A state-space model in the plane: the hidden state is the position and
 * velocity of a target that moves with nearly constant velocity; the
 * observations are noisy positions. Step by step the true path, the
 * measurements and the filter estimate advance together.
 */
export function StateSpaceView({
  title,
  processNoise,
  measurementNoise,
  seed: seed0,
}: {
  title: string;
  processNoise: number;
  measurementNoise: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'q',
      label: 'Ruido del proceso (aceleración)',
      min: 0.001,
      max: 0.5,
      step: 0.001,
      default: processNoise,
      symbol: 'q',
      digits: 3,
    },
    {
      type: 'number',
      key: 'r',
      label: 'Ruido de medición',
      min: 0.1,
      max: 10,
      step: 0.1,
      default: measurementNoise,
      symbol: 'r',
      unit: 'm²',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const q = Number(parameters.values.q);
  const r = Number(parameters.values.r);
  const seed = useSeed(seed0);
  const track = useMemo(() => planarTrack(STEPS, q, r, seed.seed), [q, r, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: 4,
    resetKey: `${seed.seed}|${q}|${r}`,
  });
  const estimates = track.run.steps.map((s) => s.filteredMean);
  const shownTruth = track.states.slice(0, index);
  const shownObs = track.observations.slice(0, index);
  const shownEst = estimates.slice(0, index);
  const errObs = rmse(shownTruth, shownObs);
  const errEst = rmse(shownTruth, shownEst);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const t = Math.max(1, index);
  const state = track.states[t - 1] ?? [];
  const tex = `\\mathbf{x}_{${t}} = (${g(state[0] ?? 0)},\\ ${g(state[1] ?? 0)},\\ ${g(state[2] ?? 0)},\\ ${g(state[3] ?? 0)}),\\quad \\mathbf{y}_{${t}} = \\mathbf{H}\\mathbf{x}_{${t}} + \\mathbf{v}_{${t}}`;
  const description =
    `Blanco con velocidad casi constante, ruido de proceso ${g(q, 3)} y de medición ${g(r, 1)}. Tras ${index} pasos, ` +
    `el error cuadrático medio de las mediciones es ${g(errObs)} m y el de la estimación del filtro ${g(errEst)} m.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Error de las mediciones', value: `${g(errObs)} m`, color: DATA_COLORS.secondary },
        { label: 'Error de la estimación', value: `${g(errEst)} m`, color: DATA_COLORS.primary },
        { label: 'Velocidad verdadera', value: `(${g(state[2] ?? 0)}, ${g(state[3] ?? 0)}) m/s` },
      ]}
      legend={[
        { label: 'Estado verdadero', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Medición', color: DATA_COLORS.secondary, shape: 'ring' },
        { label: 'Estimación del filtro', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Estado, medición y estimación',
        columns: [
          't',
          'x verdadera',
          'y verdadera',
          'x medida',
          'y medida',
          'x estimada',
          'y estimada',
        ],
        rows: track.states
          .slice(0, 20)
          .map((s, i) => [
            i + 1,
            g(s[0] ?? 0),
            g(s[1] ?? 0),
            g(track.observations[i]?.[0] ?? 0),
            g(track.observations[i]?.[1] ?? 0),
            g(estimates[i]?.[0] ?? 0),
            g(estimates[i]?.[1] ?? 0),
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <TrackPlane
        label={description}
        truth={shownTruth}
        measurements={shownObs}
        estimates={shownEst}
      />
    </VizFrame>
  );
}
