import { useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  accuracyOf,
  coTrainingRound,
  fitGaussian1d,
  logistic,
  trainingSet,
  type MaybeLabel,
} from '../../../lib/ml/semisupervised.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassPlane } from './ClassPlane.tsx';
import { classLegend } from './classes.ts';
import { countWhere, percent, useSemiSupervisedData } from './data.ts';
import type { SemiSupervisedConfig } from './schema.ts';
import styles from './SemiSupervisedViz.module.css';

const ROUNDS_PER_SECOND = 2;

interface ViewProps {
  title: string;
  conceptId: string;
  config: SemiSupervisedConfig;
}

interface CoTrainingState {
  labels: MaybeLabel[];
  round: number;
  byX: number | null;
  byY: number | null;
}

/**
 * Co-training with two views of each point: a Gaussian classifier h₁ sees
 * only x₁ and another, h₂, only x₂. In every round each one labels the
 * unlabeled point it is most sure about, the most extreme one along its own
 * coordinate, and that label also trains the other classifier, for which the
 * point is an ordinary example of its class. Dashed lines mark the boundary
 * of each classifier.
 */
export function CoTrainingView({ title, conceptId, config }: ViewProps) {
  const { seed, data, key } = useSemiSupervisedData(config, conceptId, 'diagonal');
  const [run, setRun] = useState(0);
  const [state, update] = useResettableState<CoTrainingState>(`${key}|${run}`, () => ({
    labels: data.start,
    round: 0,
    byX: null,
    byY: null,
  }));
  const remaining = countWhere(state.labels, (label) => label === null);
  const playback = usePlayback({
    step: () =>
      update((previous) => {
        if (!previous.labels.includes(null)) return previous;
        const next = coTrainingRound(data.points, previous.labels);
        return { labels: next.labels, round: previous.round + 1, byX: next.byX, byY: next.byY };
      }),
    reset: () => setRun((value) => value + 1),
    rate: ROUNDS_PER_SECOND,
    done: remaining === 0,
  });

  const train = trainingSet(data.points, state.labels);
  const modelX = fitGaussian1d(train.map((p) => ({ v: p.x, label: p.label })));
  const modelY = fitGaussian1d(train.map((p) => ({ v: p.y, label: p.label })));
  const accX = accuracyOf(data.points, (p) => logistic(modelX.logOdds(p.x)));
  const accY = accuracyOf(data.points, (p) => logistic(modelY.logOdds(p.y)));
  const accBoth = accuracyOf(data.points, (p) =>
    logistic(modelX.logOdds(p.x) + modelY.logOdds(p.y)),
  );
  const inferred = countWhere(state.labels, (label, i) => label !== null && !data.given.has(i));
  const wrong = countWhere(
    state.labels,
    (label, i) => label !== null && !data.given.has(i) && label !== data.points[i]?.label,
  );
  const cutsX = [modelX.boundary];
  const cutsY = [modelY.boundary];
  const header =
    `\\text{ronda } ${state.round}:\\quad h_1: x_1 = ${formatNumber(modelX.boundary, 2)},\\quad ` +
    `h_2: x_2 = ${formatNumber(modelY.boundary, 2)}\\quad (${data.given.size + inferred} \\text{ etiquetados})`;
  const description =
    `Co-entrenamiento, ronda ${state.round}: ${inferred} etiquetas agregadas por los clasificadores, ${wrong} equivocadas. ` +
    `Frontera de h₁ en x₁ = ${formatNumber(modelX.boundary, 2)} y de h₂ en x₂ = ${formatNumber(modelY.boundary, 2)}. ` +
    `Exactitud del clasificador que ve x₁ ${percent(accX)}, del que ve x₂ ${percent(accY)} y de ambos combinados ${percent(accBoth)}.`;
  const emphasized = new Set([state.byX, state.byY].filter((i): i is number => i !== null));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Ronda', value: String(state.round) },
        { label: 'Etiquetas agregadas', value: String(inferred) },
        { label: 'Etiquetas agregadas equivocadas', value: String(wrong) },
        { label: 'Exactitud de h₁, que ve x₁', value: percent(accX), color: DATA_COLORS.tertiary },
        {
          label: 'Exactitud de h₂, que ve x₂',
          value: percent(accY),
          color: DATA_COLORS.quaternary,
        },
        { label: 'Exactitud de ambos combinados', value: percent(accBoth) },
      ]}
      legend={[
        ...classLegend(),
        {
          label: 'Frontera de h₁ (solo ve x₁)',
          color: DATA_COLORS.tertiary,
          shape: 'dashed',
        },
        {
          label: 'Frontera de h₂ (solo ve x₂)',
          color: DATA_COLORS.quaternary,
          shape: 'dashed',
        },
        { label: 'Etiquetados en la última ronda', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ClassPlane
        window={data.window}
        label={description}
        overlay={(x, y) => (
          <g aria-hidden="true" strokeWidth={2} strokeDasharray="6 4">
            {cutsX.map((v) => (
              <line
                key={`x${v}`}
                x1={x(v)}
                x2={x(v)}
                y1={y(data.window.y[0])}
                y2={y(data.window.y[1])}
                stroke={DATA_COLORS.tertiary}
              />
            ))}
            {cutsY.map((v) => (
              <line
                key={`y${v}`}
                x1={x(data.window.x[0])}
                x2={x(data.window.x[1])}
                y1={y(v)}
                y2={y(v)}
                stroke={DATA_COLORS.quaternary}
              />
            ))}
          </g>
        )}
        points={data.points.map((point, i) => {
          const label = state.labels[i] ?? null;
          return {
            point,
            shown: label,
            role: data.given.has(i) ? 'dada' : label === null ? 'desconocida' : 'inferida',
            emphasized: emphasized.has(i),
          };
        })}
      />
    </VizFrame>
  );
}
