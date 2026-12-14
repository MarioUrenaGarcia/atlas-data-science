import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { planarTrack, positionCov } from '../../archetypes/KalmanTracker/kalmanGeometry.ts';
import { TrackPlane } from '../../archetypes/KalmanTracker/TrackPlane.tsx';

const STEPS = 30;
const GAP: readonly [number, number] = [14, 20];

/**
 * The Kalman filter as a two-beat cycle on a target in the plane: each time
 * step first predicts (the ellipse grows and moves with the velocity) and
 * then corrects with the measurement (the estimate moves toward the ring and
 * the ellipse shrinks). Optionally some measurements are missing.
 */
export function TrackingFilterView({
  title,
  processNoise,
  measurementNoise,
  gap: gap0,
  seed: seed0,
}: {
  title: string;
  processNoise: number;
  measurementNoise: number;
  gap: boolean;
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
      max: 20,
      step: 0.1,
      default: measurementNoise,
      symbol: 'r',
      unit: 'm²',
      digits: 1,
    },
    {
      type: 'toggle',
      key: 'hueco',
      label: `Sin mediciones entre los pasos ${GAP[0] + 1} y ${GAP[1]}`,
      default: gap0,
    },
  ];
  const parameters = useParameters(definitions);
  const q = Number(parameters.values.q);
  const r = Number(parameters.values.r);
  const gap = Boolean(parameters.values.hueco);
  const seed = useSeed(seed0);
  const track = useMemo(
    () => planarTrack(STEPS, q, r, seed.seed, gap ? GAP : null),
    [q, r, gap, seed.seed],
  );
  const { index, playback } = useStepTimeline({
    count: 2 * STEPS,
    labels: [
      'Estado inicial',
      ...Array.from(
        { length: 2 * STEPS },
        (_, i) => `Paso ${Math.floor(i / 2) + 1}: ${i % 2 === 0 ? 'predicción' : 'corrección'}`,
      ),
    ],
    rate: 3,
    resetKey: `${seed.seed}|${q}|${r}|${gap}`,
  });
  const t = Math.ceil(index / 2);
  const correcting = index > 0 && index % 2 === 0;
  const step = track.run.steps[t - 1];
  const done = track.run.steps.slice(0, correcting ? t : t - 1);
  const estimates = done.map((s) => s.filteredMean);
  const obs = track.observations.slice(0, correcting ? t : t - 1);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const missing = step ? !step.innovation.every((v) => Number.isFinite(v)) : false;
  const area = (c: number[][]) =>
    Math.PI *
    4 *
    Math.sqrt(Math.max(0, (c[0]?.[0] ?? 0) * (c[1]?.[1] ?? 0) - (c[0]?.[1] ?? 0) ** 2));
  const predArea = step ? area(positionCov(step.predictedCov)) : 0;
  const filtArea = step ? area(positionCov(step.filteredCov)) : 0;
  const gainX = step?.gain[0]?.[0] ?? 0;
  const tex = !step
    ? '\\hat{\\mathbf{x}}_{0} = (0, 0, 1, 0.6)'
    : correcting
      ? missing
        ? `\\text{paso } ${t}:\\ \\text{sin medición, } \\hat{\\mathbf{x}}_{${t}|${t}} = \\hat{\\mathbf{x}}_{${t}|${t - 1}}`
        : `\\hat{\\mathbf{x}}_{${t}|${t}} = \\hat{\\mathbf{x}}_{${t}|${t - 1}} + \\mathbf{K}_{${t}}\\boldsymbol\\nu_{${t}},\\quad K_{xx} = ${g(gainX, 3)},\\quad \\boldsymbol\\nu = (${g(step.innovation[0] ?? 0)},\\ ${g(step.innovation[1] ?? 0)})`
      : `\\hat{\\mathbf{x}}_{${t}|${t - 1}} = \\mathbf{F}\\hat{\\mathbf{x}}_{${t - 1}|${t - 1}},\\quad \\mathbf{P}_{${t}|${t - 1}} = \\mathbf{F}\\mathbf{P}\\mathbf{F}^\\top + \\mathbf{Q}`;
  const description =
    `Paso ${t}, ${correcting ? 'corrección' : 'predicción'}. Área de la elipse del 2 sigma: ${g(predArea)} m² tras predecir y ${g(filtArea)} m² tras corregir. ` +
    (missing
      ? 'En este paso no hay medición y la elipse no se reduce.'
      : `Ganancia de la posición x: ${g(gainX, 3)}.`);
  const ellipses = step
    ? correcting
      ? [
          {
            center: step.filteredMean,
            cov: positionCov(step.filteredCov),
            color: DATA_COLORS.primary,
          },
        ]
      : [
          {
            center: step.predictedMean,
            cov: positionCov(step.predictedCov),
            color: DATA_COLORS.highlight,
            dashed: true,
          },
        ]
    : [];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Etapa',
          value: index === 0 ? 'inicio' : correcting ? 'corrección' : 'predicción',
        },
        {
          label: 'Área de la elipse predicha',
          value: `${g(predArea)} m²`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Área de la elipse corregida',
          value: `${g(filtArea)} m²`,
          color: DATA_COLORS.primary,
        },
        { label: 'Ganancia de la posición x', value: missing ? 'sin medición' : g(gainX, 3) },
      ]}
      legend={[
        { label: 'Trayectoria verdadera', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Medición', color: DATA_COLORS.secondary, shape: 'ring' },
        { label: 'Estimación corregida', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Elipse de la predicción', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Ganancia e incertidumbre por paso',
        columns: ['paso', 'ganancia x', 'varianza x predicha', 'varianza x corregida'],
        rows: track.run.steps.map((s, i) => [
          i + 1,
          g(s.gain[0]?.[0] ?? 0, 3),
          g(s.predictedCov[0]?.[0] ?? 0, 3),
          g(s.filteredCov[0]?.[0] ?? 0, 3),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <TrackPlane
        label={description}
        truth={track.states.slice(0, t)}
        measurements={obs}
        estimates={step && !correcting ? [...estimates, step.predictedMean] : estimates}
        ellipses={ellipses}
      />
    </VizFrame>
  );
}
