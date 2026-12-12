import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { HyperparameterConfig } from './schema.ts';

const CELLS = 40;
const POINTS_PER_SECOND = 3;
const f3 = (x: number) => formatNumber(x, 3);

/**
 * Validation error of a model as a function of two hyperparameters scaled
 * to [0, 1]: the first, like a learning rate, matters a lot and has a
 * narrow valley; the second, like a minor regularization constant, barely
 * matters. This is the situation where random search beats grid search.
 */
function validationError(a: number, b: number): number {
  return 0.2 + 0.6 * (1 - Math.exp(-((a - 0.63) ** 2) / (2 * 0.06 ** 2))) + 0.05 * (b - 0.5) ** 2;
}

interface GridRandomViewProps {
  config: HyperparameterConfig;
  conceptId: string;
  title: string;
  initialMethod: 'rejilla' | 'aleatoria';
}

/**
 * Grid search against random search with the same budget. A g by g grid
 * only tries g distinct values of each hyperparameter, so the narrow
 * valley of the important one can fall between grid lines; random points
 * try a different value of every hyperparameter each time. The ticks under
 * the plot are the projections of the tried points on the important axis.
 */
export function GridRandomView({ config, conceptId, title, initialMethod }: GridRandomViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'metodo',
        label: 'Método de búsqueda',
        options: [
          { value: 'rejilla', label: 'búsqueda en rejilla' },
          { value: 'aleatoria', label: 'búsqueda aleatoria' },
        ],
        default: initialMethod,
      },
      num('lado', 'Valores por eje de la rejilla (presupuesto g²)', 'g', 2, 8, 1, initial.lado ?? 3, 0),
    ],
    [initialMethod, initial.lado],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const method = v.metodo as 'rejilla' | 'aleatoria';
  const side = Number(v.lado);
  const budget = side * side;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const points = useMemo(() => {
    if (method === 'rejilla') {
      const values1 = Array.from({ length: side }, (_, i) => (i + 0.5) / side);
      return values1.flatMap((a) => values1.map((b) => ({ a, b })));
    }
    const random = new Random(seed.seed);
    return Array.from({ length: budget }, () => ({ a: random.uniform(), b: random.uniform() }));
  }, [method, side, budget, seed.seed]);
  const [evaluated, update] = useResettableState(`${method}|${side}|${seed.seed}`, () => budget);
  const playback = usePlayback({
    step: () => update((e) => Math.min(budget, e + 1)),
    reset: () => update(() => 0),
    rate: POINTS_PER_SECOND,
    done: evaluated >= budget,
    autoplay: false,
  });
  const tried = points.slice(0, evaluated);
  const scores = tried.map((p) => validationError(p.a, p.b));
  const bestIndex = scores.indexOf(Math.min(...scores));
  const best = tried[bestIndex];
  const distinctA = new Set(tried.map((p) => p.a.toFixed(6))).size;
  const optimum = validationError(0.63, 0.5);
  const description =
    `${method === 'rejilla' ? 'Rejilla' : 'Búsqueda aleatoria'} con ${evaluated} de ${budget} evaluaciones. ` +
    `Valores distintos probados del hiperparámetro importante: ${distinctA}. Mejor error encontrado ${best ? f3(scores[bestIndex] ?? 0) : 'ninguno'}; el mínimo posible es ${f3(optimum)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Evaluaciones', value: `${evaluated} de ${budget}` },
        { label: 'Valores distintos del hiperparámetro importante', value: String(distinctA), color: DATA_COLORS.secondary },
        { label: 'Mejor error de validación', value: best ? f3(scores[bestIndex] ?? 0) : 'sin datos', color: DATA_COLORS.primary },
        { label: 'Mejor punto (a, b)', value: best ? `${formatNumber(best.a, 2)}, ${formatNumber(best.b, 2)}` : 'sin datos' },
        { label: 'Mínimo posible', value: f3(optimum) },
      ]}
      legend={[
        { label: 'Error de validación (más oscuro, menor)', color: DATA_COLORS.primary },
        { label: 'Configuración probada', color: DATA_COLORS.text, shape: 'circle' as const },
        { label: 'Mejor configuración', color: DATA_COLORS.secondary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{presupuesto} = ${side}^2 = ${budget},\\quad \\text{valores distintos de } a: ${distinctA},\\quad \\min \\widehat{\\text{error}} = ${best ? f3(scores[bestIndex] ?? 0) : '\\text{sin datos}'}`}
      />
      <FunctionPlot
        xDomain={[0, 1]}
        yDomain={[-0.08, 1]}
        aspect={0.8}
        xLabel="hiperparámetro importante a"
        label={description}
        curves={[]}
        overlay={({ box }) => (
          <text
            aria-hidden="true"
            x={box.inner.left - 34}
            y={box.inner.top + box.inner.height / 2}
            fontSize={12}
            textAnchor="middle"
            transform={`rotate(-90 ${box.inner.left - 34} ${box.inner.top + box.inner.height / 2})`}
            fill="var(--color-text-muted)"
          >
            hiperparámetro b
          </text>
        )}
        background={({ x, y }) => {
          const cells = [];
          for (let i = 0; i < CELLS; i += 1) {
            for (let j = 0; j < CELLS; j += 1) {
              const a = (i + 0.5) / CELLS;
              const b = (j + 0.5) / CELLS;
              const e = validationError(a, b);
              cells.push(
                <rect key={`${i}-${j}`} x={x(i / CELLS)} y={y((j + 1) / CELLS)} width={x(1 / CELLS) - x(0) + 0.5} height={y(0) - y(1 / CELLS) + 0.5} fill={DATA_COLORS.primary} fillOpacity={Math.max(0, 0.85 - e)} />,
              );
            }
          }
          return <g aria-hidden="true">{cells}</g>;
        }}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {tried.map((p, i) => (
              <g key={i}>
                <circle cx={x(p.a)} cy={y(p.b)} r={i === bestIndex ? 7 : 4.5} fill={i === bestIndex ? DATA_COLORS.secondary : DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={1.5} />
                <line x1={x(p.a)} x2={x(p.a)} y1={y(-0.02)} y2={y(-0.07)} stroke={DATA_COLORS.secondary} strokeWidth={2} />
              </g>
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
