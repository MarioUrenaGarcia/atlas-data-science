import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import {
  brownianIncrements,
  fokkerPlanckStep,
  fokkerPlanckTimeStep,
  gaussianOnGrid,
  gridMass,
  integrate,
  stationaryOnGrid,
} from '../../../lib/stochastic/sde.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { MODEL_LABELS, modelSpec } from './models.ts';
import { ADDITIVE_MODEL_IDS, type ModeConfig, type SdeModelId } from './schema.ts';

const GRID_LO = -3;
const GRID_HI = 3;
const CELLS = 240;
const INITIAL_SD = 0.1;
const FRAMES = 80;
const FRAMES_PER_SECOND = 8;
const PATH_STEPS = 800;

/** Linear interpolation of a density sampled at the cell centers. */
function interpolate(x: Float64Array, p: Float64Array, value: number): number {
  const dx = (x[1] ?? 1) - (x[0] ?? 0);
  const position = (value - (x[0] ?? 0)) / dx;
  const i = Math.floor(position);
  if (i < 0 || i >= x.length - 1) return 0;
  const w = position - i;
  return (1 - w) * (p[i] ?? 0) + w * (p[i + 1] ?? 0);
}

interface FokkerPlanckViewProps {
  config: ModeConfig<'fokker-planck'>;
  title: string;
  seed: number;
}

/**
 * The density of an SDE computed in two independent ways: by solving the
 * Fokker-Planck equation on a grid, a partial differential equation for the
 * density, and by simulating many particles with Euler-Maruyama. The curve
 * and the histogram move together, and both settle on the stationary density
 * proportional to exp(2 U(x) / sigma^2), where U' is the drift.
 */
export function FokkerPlanckView({ config, title, seed: initialSeed }: FokkerPlanckViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'modelo',
        label: 'Modelo',
        options: ADDITIVE_MODEL_IDS.map((value) => ({ value, label: MODEL_LABELS[value] })),
        default: config.modelo ?? 'doble-pozo',
      },
      {
        type: 'number',
        key: 'inicial',
        label: 'Valor inicial',
        symbol: 'X₀',
        min: -2,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.inicial ?? 0,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Intensidad del ruido',
        symbol: 'σ',
        min: 0.2,
        max: 1.5,
        step: 0.05,
        digits: 2,
        default: config.sigma ?? 0.6,
      },
    ],
    [config.modelo, config.inicial, config.sigma],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const modelId = values.modelo as SdeModelId;
  const x0 = Number(values.inicial);
  const sigma = Number(values.sigma);
  const horizon = config.horizonte ?? 4;
  const count = config.trayectorias ?? 2000;
  const seed = useSeed(initialSeed);
  const spec = useMemo(() => modelSpec(modelId, sigma), [modelId, sigma]);

  const grid = useMemo(() => {
    const dx = (GRID_HI - GRID_LO) / CELLS;
    return Float64Array.from({ length: CELLS }, (_, i) => GRID_LO + (i + 0.5) * dx);
  }, []);
  const densities = useMemo(() => {
    const drift = spec.sde.drift;
    const diffusion = spec.sde.diffusion;
    const tau = fokkerPlanckTimeStep(grid, drift, diffusion);
    const snapshots: Float64Array[] = [];
    let p = gaussianOnGrid(grid, x0, INITIAL_SD);
    snapshots.push(p);
    let t = 0;
    for (let k = 1; k <= FRAMES; k += 1) {
      const target = (horizon * k) / FRAMES;
      while (t < target - 1e-12) {
        const h = Math.min(tau, target - t);
        p = fokkerPlanckStep(p, grid, h, drift, diffusion);
        t += h;
      }
      snapshots.push(p);
    }
    return snapshots;
  }, [spec, grid, x0, horizon]);
  const stationary = useMemo(
    () => stationaryOnGrid(grid, spec.sde.drift, sigma),
    [grid, spec, sigma],
  );
  const particles = useMemo(() => {
    const random = new Random(seed.seed);
    const dt = horizon / PATH_STEPS;
    return Array.from({ length: count }, () =>
      integrate(
        spec.sde,
        x0 + INITIAL_SD * random.normal(),
        brownianIncrements(PATH_STEPS, dt, random),
        dt,
        'euler-maruyama',
      ),
    );
  }, [seed.seed, count, spec, x0, horizon]);

  const { index, playback } = useStepTimeline({
    count: FRAMES,
    rate: FRAMES_PER_SECOND,
    resetKey: `${seed.seed}|${modelId}|${x0}|${sigma}|${horizon}|${count}`,
  });
  const t = (horizon * index) / FRAMES;
  const density = densities[index] ?? densities[0] ?? new Float64Array(CELLS);
  const step = Math.round((PATH_STEPS * index) / FRAMES);
  const slice = particles.map((path) => path[step] ?? 0);
  const dx = (GRID_HI - GRID_LO) / CELLS;
  const mass = gridMass(density, dx);
  let pdeMean = 0;
  let distance = 0;
  let rightMass = 0;
  density.forEach((value, i) => {
    const x = grid[i] ?? 0;
    pdeMean += x * value * dx;
    distance += Math.abs(value - (stationary[i] ?? 0)) * dx;
    if (x > 0) rightMass += value * dx;
  });
  const rightShare = slice.filter((v) => v > 0).length / Math.max(1, slice.length);
  const bins = makeBins(GRID_LO, GRID_HI, null);
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = `\\frac{\\partial p}{\\partial t} = -\\frac{\\partial}{\\partial x}\\big(a(x)\\, p\\big) + \\frac{\\sigma^2}{2}\\frac{\\partial^2 p}{\\partial x^2}, \\qquad ${spec.tex}, \\qquad t = ${f(t, 2)}`;
  const description =
    `${spec.label} con σ = ${f(sigma, 2)} desde X₀ = ${f(x0, 1)}. En t = ${f(t, 2)} la media de la ecuación de Fokker-Planck es ${f(pdeMean)} y la de ${count} partículas ${f(mean(slice))}; ` +
    `la masa a la derecha de 0 es ${f(rightMass)} contra ${f(rightShare)} en la simulación. ` +
    `La distancia L1 a la densidad estacionaria es ${f(distance)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: f(t, 2) },
        { label: 'Masa total de la densidad', value: f(mass, 4) },
        { label: 'Media (Fokker-Planck)', value: f(pdeMean), color: DATA_COLORS.primary },
        { label: 'Media (partículas)', value: f(mean(slice)), color: DATA_COLORS.secondary },
        {
          label: 'Probabilidad de X > 0 (ecuación / partículas)',
          value: `${f(rightMass)} / ${f(rightShare)}`,
        },
        {
          label: 'Distancia L1 a la estacionaria',
          value: f(distance),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        {
          label: 'Densidad de la ecuación de Fokker-Planck',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Histograma de partículas', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Densidad estacionaria', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <DensityHistogram
        start={bins.start}
        width={bins.width}
        densities={binValues(slice, bins)}
        curves={[
          { f: (x: number) => interpolate(grid, density, x), color: DATA_COLORS.primary },
          {
            f: (x: number) => interpolate(grid, stationary, x),
            color: DATA_COLORS.highlight,
            dashed: true,
          },
        ]}
        domain={[GRID_LO, GRID_HI]}
        label={description}
        axisLabel="valor de X"
        aspect={0.45}
      />
    </VizFrame>
  );
}
