import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { quadratCounts, thinnedPattern } from '../../../lib/stochastic/spatial.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { PointField } from './PointField.tsx';
import { INTENSITY_SHAPES, type IntensityShape } from './schema.ts';

const SWEEP_SECONDS = 8;
/** Height of one half period of the striped intensity: a row spans y < 1/6. */
const STRIP = 1 / 6;
const GRID = 120;
const SPOT_SPREAD = 0.15;
const BASE = 0.05;

const SHAPE_LABELS: Record<IntensityShape, string> = {
  gradiente: 'Gradiente de oeste a este',
  foco: 'Foco en el centro',
  franjas: 'Franjas horizontales',
};

/** Relative intensity in [0, 1]; multiplied by the maximum rate it gives lambda(x, y). */
function relativeIntensity(shape: IntensityShape, x: number, y: number): number {
  switch (shape) {
    case 'gradiente':
      return 0.1 + 0.9 * x;
    case 'foco':
      return (
        BASE + (1 - BASE) * Math.exp(-((x - 0.5) ** 2 + (y - 0.5) ** 2) / (2 * SPOT_SPREAD ** 2))
      );
    case 'franjas':
      return 0.5 + 0.5 * Math.sin(6 * Math.PI * y);
  }
}

interface IntensityViewProps {
  title: string;
  shape: IntensityShape;
  maxRate: number;
  /** Cells per side of the counting grid; 0 hides it. */
  cells: number;
  seed: number;
}

/** Expected number of points, the integral of the intensity over the cells that satisfy `inside`. */
function expectedIn(
  shape: IntensityShape,
  lambdaMax: number,
  inside: (x: number, y: number) => boolean,
): number {
  let total = 0;
  for (let i = 0; i < GRID; i += 1)
    for (let j = 0; j < GRID; j += 1) {
      const x = (i + 0.5) / GRID;
      const y = (j + 0.5) / GRID;
      if (inside(x, y)) total += relativeIntensity(shape, x, y);
    }
  return (lambdaMax * total) / (GRID * GRID);
}

/**
 * Inhomogeneous spatial Poisson process with intensity lambda(x, y), simulated
 * by thinning: candidates of a homogeneous process with the maximum rate are
 * kept with probability lambda(x, y) / lambda*. The number of points in a
 * region is Poisson with mean equal to the integral of the intensity there.
 */
export function IntensityView({
  title,
  shape: initialShape,
  maxRate: initialRate,
  cells,
  seed: initialSeed,
}: IntensityViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'forma',
        label: 'Función de intensidad',
        options: INTENSITY_SHAPES.map((value) => ({ value, label: SHAPE_LABELS[value] })),
        default: initialShape,
      },
      {
        type: 'number',
        key: 'puntos',
        label: 'Intensidad máxima',
        symbol: 'λ*',
        min: 10,
        max: 600,
        step: 10,
        default: initialRate,
      },
    ],
    [initialShape, initialRate],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const shape = values.forma as IntensityShape;
  const lambdaMax = Number(values.puntos);
  const seed = useSeed(initialSeed);
  const candidates = useMemo(
    () =>
      thinnedPattern(
        (x, y) => lambdaMax * relativeIntensity(shape, x, y),
        lambdaMax,
        1,
        1,
        new Random(seed.seed),
      ),
    [shape, lambdaMax, seed.seed],
  );
  const integral = useMemo(() => expectedIn(shape, lambdaMax, () => true), [shape, lambdaMax]);
  const expectedWest = useMemo(
    () => expectedIn(shape, lambdaMax, (x) => x < 0.5),
    [shape, lambdaMax],
  );
  const expectedOnRow = useMemo(
    () => expectedIn(shape, lambdaMax, (_, y) => y < STRIP),
    [shape, lambdaMax],
  );
  const expectedBetween = useMemo(
    () => expectedIn(shape, lambdaMax, (_, y) => y >= STRIP && y < 2 * STRIP),
    [shape, lambdaMax],
  );
  const { shown, playback } = useReveal(
    candidates.length,
    Math.max(1, candidates.length / SWEEP_SECONDS),
    `${shape}|${lambdaMax}|${seed.seed}`,
    0,
  );
  const visible = candidates.slice(0, shown);
  const accepted = visible.filter((c) => c.accepted).length;
  const kept = candidates.filter((c) => c.accepted).map((c) => c.point);
  const leftHalf = kept.filter((point) => point.x < 0.5).length;
  const onRow = kept.filter((point) => point.y < STRIP).length;
  const between = kept.filter((point) => point.y >= STRIP && point.y < 2 * STRIP).length;
  const shownKept = visible.filter((c) => c.accepted).map((c) => c.point);
  const counts = cells > 0 ? quadratCounts(shownKept, cells, 1, 1) : [];
  const sparseCells = counts.filter((count) => count <= 1).length;

  const description =
    `${SHAPE_LABELS[shape]}. De ${shown} candidatos con tasa ${lambdaMax} se aceptaron ${accepted}. ` +
    `El número esperado de puntos en el cuadrado es la integral de la intensidad, ${formatNumber(integral, 1)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Candidatos', value: `${shown} de ${candidates.length}` },
        { label: 'Puntos aceptados', value: String(accepted), color: DATA_COLORS.primary },
        { label: 'Esperado Λ(A) = ∫ λ(x, y)', value: formatNumber(integral, 1) },
        {
          label: 'Fracción aceptada esperada Λ(A)/λ*',
          value: formatNumber(integral / lambdaMax, 3),
        },
        {
          label: 'Mitad oeste (patrón completo): observado y esperado',
          value: `${leftHalf} y ${formatNumber(expectedWest, 1)}`,
        },
        ...(shape === 'franjas'
          ? [
              {
                label: 'Sobre el primer surco, y < 1/6: observado y esperado',
                value: `${onRow} y ${formatNumber(expectedOnRow, 1)}`,
                color: DATA_COLORS.primary,
              },
              {
                label: 'Entre surcos, 1/6 ≤ y < 1/3: observado y esperado',
                value: `${between} y ${formatNumber(expectedBetween, 1)}`,
              },
            ]
          : []),
        ...(cells > 0
          ? [
              {
                label: 'Celdas con 0 o 1 puntos',
                value: `${sparseCells} de ${cells * cells}`,
                color: DATA_COLORS.secondary,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Punto aceptado', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Candidato descartado', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Intensidad (sombreado)', color: DATA_COLORS.secondary },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`N(A) \\sim \\text{Poisson}\\Big(\\int_A \\lambda(x, y)\\,dx\\,dy\\Big) = \\text{Poisson}(${formatNumber(integral, 1)}), \\qquad P(\\text{aceptar}) = \\frac{\\lambda(x, y)}{${lambdaMax}}`}
      />
      <PointField
        points={visible.map((c) => ({
          ...c.point,
          color: c.accepted ? DATA_COLORS.primary : DATA_COLORS.neutral,
          faded: !c.accepted,
        }))}
        shade={(x, y) => relativeIntensity(shape, x, y)}
        cells={cells}
        counts={counts}
        label={`Patrón de Poisson no homogéneo con ${accepted} puntos sobre el mapa de intensidad`}
        maxHeight={420}
      />
    </VizFrame>
  );
}
