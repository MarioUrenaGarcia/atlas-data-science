import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { thinnedPattern } from '../../../lib/stochastic/spatial.ts';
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
const GRID = 60;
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
  seed: number;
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
  const integral = useMemo(() => {
    let total = 0;
    for (let i = 0; i < GRID; i += 1)
      for (let j = 0; j < GRID; j += 1)
        total += relativeIntensity(shape, (i + 0.5) / GRID, (j + 0.5) / GRID);
    return (lambdaMax * total) / (GRID * GRID);
  }, [shape, lambdaMax]);
  const { shown, playback } = useReveal(
    candidates.length,
    Math.max(1, candidates.length / SWEEP_SECONDS),
    `${shape}|${lambdaMax}|${seed.seed}`,
    0,
  );
  const visible = candidates.slice(0, shown);
  const accepted = visible.filter((c) => c.accepted).length;
  const leftHalf = candidates.filter((c) => c.accepted && c.point.x < 0.5).length;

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
        { label: 'Puntos en la mitad oeste (patrón completo)', value: String(leftHalf) },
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
        label={`Patrón de Poisson no homogéneo con ${accepted} puntos sobre el mapa de intensidad`}
        maxHeight={420}
      />
    </VizFrame>
  );
}
