import { useCallback, useMemo } from 'react';
import { TARGET_FUNCTIONS, type TargetFunctionId } from '../../../lib/ml/datasets.ts';
import {
  fitPolynomial,
  knnRegress,
  meanSquaredError,
  predict,
  regressionTree,
} from '../../../lib/ml/regression.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { UNIT } from './common.ts';
import { Dots } from './Dots.tsx';
import type { BiasVarianceConfig, ModelId } from './schema.ts';

const MAX_POINTS = 80;
const POINTS_PER_SECOND = 3;
const INITIAL_POINTS = 12;
const POLY_DEGREE = 5;
const NEIGHBORS = 3;
const TREE_DEPTH = 3;
const GRID = 101;
const Y_DOMAIN: [number, number] = [-2.5, 2.5];

const DEFAULT_MODELS: ModelId[] = ['lineal', 'polinomio', 'vecinos', 'arbol'];

const MODEL_INFO: Record<
  ModelId,
  { label: string; short: string; color: string; tex: string; parameters: (n: number) => string }
> = {
  lineal: { label: 'Recta', short: 'recta', color: DATA_COLORS.primary, tex: 'w_0 + w_1 x', parameters: () => '2 (fijo)' },
  polinomio: {
    label: `Polinomio de grado ${POLY_DEGREE}`,
    short: 'pol',
    color: DATA_COLORS.secondary,
    tex: `\\sum_{j=0}^{${POLY_DEGREE}} w_j x^j`,
    parameters: () => `${POLY_DEGREE + 1} (fijo)`,
  },
  vecinos: {
    label: `${NEIGHBORS} vecinos más cercanos`,
    short: 'kNN',
    color: DATA_COLORS.tertiary,
    tex: '\\tfrac{1}{k}\\sum_{i \\in N_k(x)} y_i',
    parameters: (n) => `guarda los ${n} puntos`,
  },
  arbol: {
    label: `Árbol de profundidad ${TREE_DEPTH}`,
    short: 'árbol',
    color: DATA_COLORS.quaternary,
    tex: '\\sum_{m} c_m \\mathbf{1}\\{x \\in R_m\\}',
    parameters: () => `hasta ${2 ** TREE_DEPTH} hojas`,
  },
};

interface InductiveBiasViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

interface Sample {
  x: number;
  y: number;
}

/**
 * Different learners fitted to the same points. Inside the data they
 * mostly agree; outside it, each one follows its own assumptions: the line
 * keeps its slope, the polynomial bends away, the nearest neighbors and
 * the tree freeze at the last values. Those assumptions are the inductive
 * bias. As points arrive, the parametric models keep their size while the
 * nonparametric ones grow with the data.
 */
export function InductiveBiasView({ config, conceptId, title }: InductiveBiasViewProps) {
  const initial = config.valores ?? {};
  const target: TargetFunctionId = config.objetivo ?? 'seno';
  const f = TARGET_FUNCTIONS[target];
  const models = useMemo(() => config.modelos ?? DEFAULT_MODELS, [config.modelos]);
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('margen', 'Franja sin datos en cada extremo', 'a', 0, 0.35, 0.05, initial.margen ?? 0.2, 2),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.2, 2),
    ],
    [initial.margen, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const margin = Number(v.margen);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Sample => {
      const x = random.uniform(margin, 1 - margin);
      return { x, y: f(x) + random.normal(0, sigma) };
    },
    [margin, sigma, f],
  );
  const { samples, playback } = useSamples(seed, `${target}|${margin}|${sigma}`, draw, {
    max: MAX_POINTS,
    rate: POINTS_PER_SECOND,
    initial: INITIAL_POINTS,
  });
  const data = useMemo(() => ({ x: samples.map((s) => s.x), y: samples.map((s) => s.y) }), [samples]);
  const fits = useMemo(() => {
    const result: Partial<Record<ModelId, (x: number) => number>> = {};
    for (const id of models) {
      if (id === 'lineal') {
        const fit = fitPolynomial(data.x, data.y, 1, UNIT);
        result.lineal = (x) => predict(fit, x);
      } else if (id === 'polinomio') {
        const fit = fitPolynomial(data.x, data.y, POLY_DEGREE, UNIT);
        result.polinomio = (x) => predict(fit, x);
      } else if (id === 'vecinos') {
        result.vecinos = knnRegress(data.x, data.y, NEIGHBORS);
      } else {
        result.arbol = regressionTree(data.x, data.y, TREE_DEPTH, 2);
      }
    }
    return result;
  }, [data, models]);
  const grid = Array.from({ length: GRID }, (_, i) => i / (GRID - 1));
  const inside = grid.filter((x) => x >= margin && x <= 1 - margin);
  const outside = grid.filter((x) => x < margin || x > 1 - margin);
  const errors = models.map((id) => {
    const g = fits[id] ?? (() => 0);
    const truth = (xs: number[]) => xs.map(f);
    return {
      id,
      inside: meanSquaredError(g, inside, truth(inside)),
      outside: outside.length === 0 ? 0 : meanSquaredError(g, outside, truth(outside)),
    };
  });
  const description =
    `${samples.length} puntos en [${formatNumber(margin, 2)}, ${formatNumber(1 - margin, 2)}]. ` +
    errors
      .map((e) => `${MODEL_INFO[e.id].label}: error ${formatNumber(e.inside, 3)} dentro de los datos y ${formatNumber(e.outside, 3)} fuera`)
      .join('; ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Puntos', value: String(samples.length) },
        ...errors.flatMap((e) => [
          {
            label: `${MODEL_INFO[e.id].label}: error dentro / fuera`,
            value: `${formatNumber(e.inside, 3)} / ${formatNumber(e.outside, 3)}`,
            color: MODEL_INFO[e.id].color,
          },
          { label: `${MODEL_INFO[e.id].label}: parámetros`, value: MODEL_INFO[e.id].parameters(samples.length) },
        ]),
      ]}
      legend={[
        { label: 'Datos', color: DATA_COLORS.text, shape: 'circle' as const },
        { label: 'Función verdadera', color: DATA_COLORS.muted, shape: 'dashed' as const },
        ...models.map((id) => ({ label: MODEL_INFO[id].label, color: MODEL_INFO[id].color, shape: 'line' as const })),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`n = ${samples.length}:\\quad ${models.map((id) => `\\hat f_{\\text{${MODEL_INFO[id].short}}}(x) = ${MODEL_INFO[id].tex}`).join(',\\quad ')}`}
      />
      <FunctionPlot
        xDomain={UNIT}
        yDomain={Y_DOMAIN}
        label={description}
        curves={[
          { f, color: DATA_COLORS.muted, dashed: true, width: 1.5 },
          ...models.map((id) => ({ f: fits[id] ?? (() => 0), color: MODEL_INFO[id].color, width: 2.5 })),
        ]}
        background={({ x, box }) => (
          <g aria-hidden="true">
            <rect x={box.inner.left} y={box.inner.top} width={Math.max(0, x(margin) - box.inner.left)} height={box.inner.height} fill={DATA_COLORS.muted} fillOpacity={0.1} />
            <rect x={x(1 - margin)} y={box.inner.top} width={Math.max(0, box.inner.left + box.inner.width - x(1 - margin))} height={box.inner.height} fill={DATA_COLORS.muted} fillOpacity={0.1} />
          </g>
        )}
      >
        {(scales) => <Dots scales={scales} data={data} color={DATA_COLORS.text} radius={3} opacity={0.7} />}
      </FunctionPlot>
    </VizFrame>
  );
}
