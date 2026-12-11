import { useMemo, useState } from 'react';
import { assignFolds } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { HBars } from '../../shared/HBars.tsx';
import styles from './DatasetProblemsViz.module.css';

const ROWS = 60;
const POSITIVES = 6;
const FOLDS = 5;
const ROWS_PER_SECOND = 12;

/**
 * Sixty patients, six of them with the rare condition, are dealt into five
 * folds. A random deal can leave a fold without any positive; a stratified
 * deal gives every fold its share of each class.
 */
export function StratifiedView({ title, seed: seed0 }: { title: string; seed: number }) {
  const seed = useSeed(seed0);
  const labels = useMemo(
    () =>
      new Random(seed.seed).shuffle(
        Array.from({ length: ROWS }, (_, i) => (i < POSITIVES ? 1 : 0)),
      ),
    [seed.seed],
  );
  const randomFolds = useMemo(
    () => assignFolds(labels, FOLDS, false, new Random(seed.seed + 1)),
    [labels, seed.seed],
  );
  const stratFolds = useMemo(
    () => assignFolds(labels, FOLDS, true, new Random(seed.seed + 2)),
    [labels, seed.seed],
  );
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${run}`, () =>
    reducedMotion ? ROWS : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(ROWS, v + 1)),
    stepMany: (count) => update((v) => Math.min(ROWS, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: ROWS_PER_SECOND,
    done: shown >= ROWS,
  });
  const positivesPerFold = (folds: readonly number[]) =>
    Array.from(
      { length: FOLDS },
      (_, f) => labels.filter((l, i) => l === 1 && folds[i] === f && i < shown).length,
    );
  const pr = positivesPerFold(randomFolds);
  const ps = positivesPerFold(stratFolds);
  const expected = POSITIVES / FOLDS;
  const header = `\\text{positivos esperados por pliegue} = \\frac{${POSITIVES}}{${FOLDS}} = ${formatNumber(expected, 1)};\\quad \\text{al azar: } ${pr.join(',\\ ')};\\quad \\text{estratificada: } ${ps.join(',\\ ')}`;
  const description =
    `${ROWS} filas con ${POSITIVES} positivos repartidas en ${FOLDS} pliegues. Positivos por pliegue al azar: ${pr.join(', ')}; ` +
    `con estratificación: ${ps.join(', ')}.`;
  const grid = (folds: readonly number[], name: string) => (
    <div>
      <h4 className={styles.panelTitle}>{name}</h4>
      <div
        className={styles.grid}
        style={{ gridTemplateColumns: `repeat(${ROWS / FOLDS}, 1fr)` }}
        aria-hidden="true"
      >
        {Array.from({ length: FOLDS }, (_, f) =>
          labels
            .map((l, i) => ({ l, i }))
            .filter((r) => folds[r.i] === f)
            .map((r) => (
              <div
                key={r.i}
                className={styles.cell}
                style={{
                  background:
                    r.i >= shown
                      ? 'var(--color-surface-2)'
                      : r.l === 1
                        ? DATA_COLORS.negative
                        : 'color-mix(in srgb, var(--data-1) 30%, transparent)',
                }}
              >
                {r.i < shown && r.l === 1 ? '+' : ''}
              </div>
            )),
        )}
      </div>
    </div>
  );

  return (
    <VizFrame
      title={title}
      graphic="html"
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Positivos por pliegue al azar', value: pr.join(', ') },
        {
          label: 'Positivos por pliegue estratificados',
          value: ps.join(', '),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Pliegues sin positivos al azar',
          value: shown >= ROWS ? String(pr.filter((v) => v === 0).length) : '...',
        },
      ]}
      legend={[
        { label: 'Positivo', color: DATA_COLORS.negative },
        { label: 'Negativo', color: 'color-mix(in srgb, var(--data-1) 30%, transparent)' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.stage}>Cada renglón de la cuadrícula es un pliegue.</p>
      <div className={styles.pair}>
        {grid(randomFolds, 'Partición al azar')}
        {grid(stratFolds, 'Partición estratificada')}
      </div>
      <HBars
        labels={Array.from({ length: FOLDS }, (_, f) => `Pliegue ${f + 1}`)}
        values={pr}
        highlight={-1}
        colors={pr.map(() => DATA_COLORS.primary)}
        axisLabel="Positivos por pliegue en la partición al azar"
        decimals={0}
        label={description}
      />
    </VizFrame>
  );
}
