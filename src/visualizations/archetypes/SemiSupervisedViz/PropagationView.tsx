import { useMemo, useState } from 'react';
import {
  accuracyOf,
  initialScores,
  knnProbability,
  maxChange,
  propagateOnce,
  similarityGraph,
  trainingSet,
} from '../../../lib/ml/semisupervised.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassPlane } from './ClassPlane.tsx';
import { classLegend } from './classes.ts';
import { percent, useSemiSupervisedData } from './data.ts';
import type { SemiSupervisedConfig } from './schema.ts';
import styles from './SemiSupervisedViz.module.css';

const ITERATIONS_PER_SECOND = 4;
/** Below this largest change the scores are considered converged. */
const TOLERANCE = 1e-3;
const MAX_ITERATIONS = 400;

interface ViewProps {
  title: string;
  conceptId: string;
  config: SemiSupervisedConfig;
}

interface PropagationState {
  scores: number[];
  iteration: number;
  change: number;
}

/**
 * Label propagation on a k-nearest-neighbor similarity graph. Each iteration
 * replaces the score of every unlabeled point by the weighted average of its
 * neighbors and clamps the labeled points; the scores flow along the dense
 * regions of the data, so a class follows the shape of its cluster instead
 * of a straight boundary.
 */
export function PropagationView({ title, conceptId, config }: ViewProps) {
  const { seed, data, key } = useSemiSupervisedData(config, conceptId, 'lunas');
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'vecinos',
        label: 'Vecinos en el grafo',
        symbol: 'k',
        min: 1,
        max: 12,
        step: 1,
        digits: 0,
        default: config.vecinos ?? 6,
      },
      {
        type: 'number' as const,
        key: 'sigma',
        label: 'Ancho del peso gaussiano',
        symbol: 'σ',
        min: 0.05,
        max: 2,
        step: 0.05,
        digits: 2,
        default: config.sigma ?? 0.3,
      },
    ],
    [config.vecinos, config.sigma],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const neighbors = Math.round(values.vecinos ?? 6);
  const sigma = values.sigma ?? 0.3;
  const graph = useMemo(
    () => similarityGraph(data.points, neighbors, sigma),
    [data.points, neighbors, sigma],
  );
  const [run, setRun] = useState(0);
  const [state, update] = useResettableState<PropagationState>(
    `${key}|${neighbors}|${sigma}|${run}`,
    () => ({ scores: initialScores(data.start), iteration: 0, change: 1 }),
  );
  const converged = state.change < TOLERANCE || state.iteration >= MAX_ITERATIONS;
  const playback = usePlayback({
    step: () =>
      update((previous) => {
        const scores = propagateOnce(graph, previous.scores, data.start);
        return {
          scores,
          iteration: previous.iteration + 1,
          change: maxChange(scores, previous.scores),
        };
      }),
    stepMany: (count) =>
      update((previous) => {
        let scores = previous.scores;
        let change = previous.change;
        let iteration = previous.iteration;
        for (let i = 0; i < count && change >= TOLERANCE && iteration < MAX_ITERATIONS; i += 1) {
          const next = propagateOnce(graph, scores, data.start);
          change = maxChange(next, scores);
          scores = next;
          iteration += 1;
        }
        return { scores, iteration, change };
      }),
    reset: () => setRun((value) => value + 1),
    rate: ITERATIONS_PER_SECOND,
    done: converged,
  });

  const unlabeled = data.points.filter((_, i) => !data.given.has(i));
  const unlabeledScores = state.scores.filter((_, i) => !data.given.has(i));
  const decided = unlabeledScores.filter((s) => Math.abs(s - 0.5) > 1e-9).length;
  const reachedPoints = data.points.filter(
    (_, i) => !data.given.has(i) && Math.abs((state.scores[i] ?? 0.5) - 0.5) > 1e-9,
  );
  const accuracy = accuracyOf(reachedPoints, (p) => state.scores[data.points.indexOf(p)] ?? 0.5);
  const baseTrain = trainingSet(data.points, data.start);
  const baseline = accuracyOf(unlabeled, (p) => knnProbability(baseTrain, p.x, p.y, 1));
  const header =
    `f_i^{(${state.iteration})} = \\frac{\\sum_j w_{ij} f_j^{(${Math.max(0, state.iteration - 1)})}}{\\sum_j w_{ij}},` +
    `\\quad w_{ij} = e^{-\\lVert \\mathbf{x}_i - \\mathbf{x}_j \\rVert^2 / (2 \\cdot ${formatNumber(sigma, 2)}^2)}` +
    `\\quad \\max_i |\\Delta f_i| = ${formatNumber(Math.min(1, state.change), 4)}`;
  const description =
    `Propagación de etiquetas, iteración ${state.iteration}: ${decided} de ${unlabeled.length} puntos sin etiqueta ` +
    `ya recibieron información. Exactitud sobre ellos ${reachedPoints.length ? percent(accuracy) : 'sin datos'}. El vecino ` +
    `más cercano entre los ${data.given.size} puntos etiquetados acierta en ${percent(baseline)} de todos los puntos sin etiqueta.` +
    (converged ? ' Las puntuaciones ya no cambian.' : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Iteración', value: String(state.iteration) },
        { label: 'Cambio máximo', value: formatNumber(Math.min(1, state.change), 4) },
        { label: 'Puntos alcanzados', value: `${decided} de ${unlabeled.length}` },
        {
          label: 'Exactitud en los puntos alcanzados',
          value: reachedPoints.length ? percent(accuracy) : 'sin datos',
        },
        { label: 'Exactitud del vecino más cercano', value: percent(baseline) },
      ]}
      legend={[
        ...classLegend(),
        { label: 'Aristas del grafo de similitud', color: DATA_COLORS.grid, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ClassPlane
        window={data.window}
        label={description}
        overlay={(x, y) => (
          <g aria-hidden="true" stroke={DATA_COLORS.muted} strokeOpacity={0.35} strokeWidth={0.8}>
            {graph.neighbors.flatMap((edges, i) =>
              edges
                .filter(({ j }) => j > i)
                .map(({ j }) => {
                  const a = data.points[i];
                  const b = data.points[j];
                  if (!a || !b) return null;
                  return <line key={`${i}-${j}`} x1={x(a.x)} y1={y(a.y)} x2={x(b.x)} y2={y(b.y)} />;
                }),
            )}
          </g>
        )}
        points={data.points.map((point, i) => {
          const score = state.scores[i] ?? 0.5;
          const reached = Math.abs(score - 0.5) > 1e-9;
          return {
            point,
            shown: data.given.has(i) || reached ? (score >= 0.5 ? 1 : 0) : null,
            role: data.given.has(i) ? 'dada' : reached ? 'inferida' : 'desconocida',
            strength: Math.abs(2 * score - 1),
          };
        })}
      />
    </VizFrame>
  );
}
