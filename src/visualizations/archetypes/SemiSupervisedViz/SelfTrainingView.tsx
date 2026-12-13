import { useMemo, useState } from 'react';
import {
  accuracyOf,
  knnProbability,
  selfTrainingRound,
  trainingSet,
  type MaybeLabel,
} from '../../../lib/ml/semisupervised.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassPlane } from './ClassPlane.tsx';
import { classLegend } from './classes.ts';
import { countWhere, percent, useSemiSupervisedData } from './data.ts';
import type { SemiSupervisedConfig } from './schema.ts';
import styles from './SemiSupervisedViz.module.css';

const ROUNDS_PER_SECOND = 1.5;

interface ViewProps {
  title: string;
  conceptId: string;
  config: SemiSupervisedConfig;
}

interface SelfTrainingState {
  labels: MaybeLabel[];
  round: number;
  added: number[];
  finished: boolean;
}

/**
 * Self-training: a classifier trained on the few known labels predicts the
 * unlabeled points, keeps the predictions whose confidence reaches the
 * threshold as pseudo labels and retrains. The background shades the class
 * predicted by the current training set; crosses mark pseudo labels that
 * contradict the true class, which then reinforce themselves.
 */
export function SelfTrainingView({ title, conceptId, config }: ViewProps) {
  const { seed, data, key } = useSemiSupervisedData(config, conceptId, 'lunas');
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'umbral',
        label: 'Umbral de confianza',
        symbol: 'τ',
        min: 0.5,
        max: 0.99,
        step: 0.01,
        digits: 2,
        default: config.umbral ?? 0.9,
      },
      {
        type: 'number' as const,
        key: 'k',
        label: 'Vecinos del clasificador',
        symbol: 'k',
        min: 1,
        max: 15,
        step: 1,
        digits: 0,
        default: config.k ?? 5,
      },
    ],
    [config.umbral, config.k],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const threshold = values.umbral ?? 0.9;
  const k = Math.round(values.k ?? 5);
  const perRound = config.porRonda ?? 8;
  const [run, setRun] = useState(0);
  const [state, update] = useResettableState<SelfTrainingState>(
    `${key}|${threshold}|${k}|${perRound}|${run}`,
    () => ({ labels: data.start, round: 0, added: [], finished: false }),
  );
  const playback = usePlayback({
    step: () =>
      update((previous) => {
        if (previous.finished) return previous;
        const next = selfTrainingRound(data.points, previous.labels, k, threshold, perRound);
        return {
          labels: next.labels,
          round: previous.round + 1,
          added: next.added,
          finished: next.added.length === 0,
        };
      }),
    reset: () => setRun((value) => value + 1),
    rate: ROUNDS_PER_SECOND,
    done: state.finished,
  });

  const train = trainingSet(data.points, state.labels);
  const baseTrain = trainingSet(data.points, data.start);
  const accuracy = accuracyOf(data.points, (p) => knnProbability(train, p.x, p.y, k, true));
  const baseline = accuracyOf(data.points, (p) => knnProbability(baseTrain, p.x, p.y, k, true));
  const pseudo = countWhere(state.labels, (label, i) => label !== null && !data.given.has(i));
  const wrong = countWhere(
    state.labels,
    (label, i) => label !== null && !data.given.has(i) && label !== data.points[i]?.label,
  );
  const addedSet = new Set(state.added);
  const header =
    `\\text{ronda } ${state.round}:\\quad \\hat{y}_i = \\arg\\max_c \\hat{p}(c \\mid \\mathbf{x}_i)` +
    `\\ \\text{ si } \\max_c \\hat{p}(c \\mid \\mathbf{x}_i) \\ge \\tau = ${threshold.toFixed(2)}` +
    `\\quad (${state.added.length} \\text{ nuevas})`;
  const description =
    `Autoentrenamiento, ronda ${state.round}: ${data.given.size} etiquetas dadas y ${pseudo} pseudoetiquetas, ` +
    `${wrong} de ellas equivocadas. Exactitud sobre todos los puntos ${percent(accuracy)}, ` +
    `contra ${percent(baseline)} usando solo las etiquetas dadas.` +
    (state.finished ? ' Ya no hay puntos que superen el umbral.' : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Ronda', value: String(state.round) },
        { label: 'Etiquetas dadas', value: String(data.given.size) },
        { label: 'Pseudoetiquetas', value: String(pseudo) },
        { label: 'Pseudoetiquetas equivocadas', value: String(wrong), color: DATA_COLORS.text },
        { label: 'Exactitud con pseudoetiquetas', value: percent(accuracy) },
        { label: 'Exactitud solo con las dadas', value: percent(baseline) },
      ]}
      legend={[
        ...classLegend(),
        {
          label: 'Pseudoetiqueta (círculo pequeño); cruz si es incorrecta',
          color: DATA_COLORS.text,
          shape: 'circle',
        },
        { label: 'Agregadas en la última ronda', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ClassPlane
        window={data.window}
        label={description}
        probability={(x, y) => knnProbability(train, x, y, k, true)}
        points={data.points.map((point, i) => {
          const label = state.labels[i] ?? null;
          return {
            point,
            shown: label,
            role: data.given.has(i) ? 'dada' : label === null ? 'desconocida' : 'inferida',
            emphasized: addedSet.has(i),
          };
        })}
      />
    </VizFrame>
  );
}
