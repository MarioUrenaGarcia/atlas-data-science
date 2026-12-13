import { useMemo, useState } from 'react';
import { randomSplit } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { StackedHistogram } from '../../shared/ScatterCharts.tsx';
import styles from './DatasetProblemsViz.module.css';

const ROWS = 100;
const COLUMNS = 10;
const ROWS_PER_SECOND = 25;
const REPEATS = 300;
/** True accuracy of the fixed model whose test estimate is studied. */
const ACCURACY = 0.8;
const PART_COLORS = [DATA_COLORS.primary, DATA_COLORS.tertiary, DATA_COLORS.highlight];
const PART_NAMES = ['Entrenamiento', 'Validación', 'Prueba'];

/**
 * One hundred rows are shuffled and dealt into training, validation and
 * test. Repeating the random test split many times shows how much the test
 * estimate of a fixed model's accuracy varies with the size of the test set.
 */
export function SplitView({
  title,
  testShare,
  seed: seed0,
}: {
  title: string;
  testShare: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'prueba',
      label: 'Proporción de prueba',
      min: 0.05,
      max: 0.5,
      step: 0.05,
      default: testShare,
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const share = Number(parameters.values.prueba);
  const seed = useSeed(seed0);
  const parts = useMemo(() => {
    const valid = Math.min(0.2, (1 - share) / 4);
    return randomSplit(ROWS, [1 - share - valid, valid, share], new Random(seed.seed));
  }, [share, seed.seed]);
  const order = useMemo(
    () => new Random(seed.seed + 5).shuffle(Array.from({ length: ROWS }, (_, i) => i)),
    [seed.seed],
  );
  const estimates = useMemo(() => {
    const random = new Random(seed.seed + 9);
    // Each repetition is a new random test set of the same size; each row is correct with the true accuracy.
    return Array.from({ length: REPEATS }, () => {
      let correct = 0;
      const size = Math.max(1, Math.round(ROWS * share));
      for (let i = 0; i < size; i += 1) if (random.next() < ACCURACY) correct += 1;
      return correct / size;
    });
  }, [share, seed.seed]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${share}|${run}`, () =>
    reducedMotion ? ROWS : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(ROWS, v + 1)),
    stepMany: (count) => update((v) => Math.min(ROWS, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: ROWS_PER_SECOND,
    done: shown >= ROWS,
  });
  const assigned = new Set(order.slice(0, shown));
  const counts = [0, 1, 2].map((k) => parts.filter((p, i) => p === k && assigned.has(i)).length);
  const nTest = Math.round(ROWS * share);
  const sdTheory = Math.sqrt((ACCURACY * (1 - ACCURACY)) / Math.max(1, nTest));
  const f = (v: number) => formatNumber(v, 3);
  const header = `\\operatorname{de}(\\widehat{\\text{exactitud}}) = \\sqrt{\\frac{p(1 - p)}{n_{\\text{prueba}}}} = \\sqrt{\\frac{${ACCURACY} \\cdot ${formatNumber(1 - ACCURACY, 1)}}{${nTest}}} = ${f(sdTheory)}`;
  const description =
    `${ROWS} filas repartidas en entrenamiento ${counts[0]}, validación ${counts[1]} y prueba ${counts[2]}. ` +
    `Al repetir ${REPEATS} particiones, la exactitud estimada en prueba de un modelo con exactitud real ${ACCURACY} varía con desviación estándar ${f(standardDeviation(estimates))}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...PART_NAMES.map((n, k) => ({
          label: n,
          value: `${counts[k]} filas`,
          color: PART_COLORS[k],
        })),
        {
          label: 'Desviación de la exactitud en prueba',
          value: f(standardDeviation(estimates)),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Rango de las estimaciones',
          value: `${f(Math.min(...estimates))} a ${f(Math.max(...estimates))}`,
        },
      ]}
      legend={PART_NAMES.map((n, k) => ({
        label: n,
        color: PART_COLORS[k] ?? DATA_COLORS.primary,
      }))}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div
          className={styles.grid}
          style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`, width: '100%' }}
          aria-hidden="true"
        >
          {parts.map((p, i) => (
            <div
              key={i}
              className={styles.cell}
              style={{
                background: assigned.has(i)
                  ? `color-mix(in srgb, ${PART_COLORS[p] ?? ''} 70%, transparent)`
                  : 'var(--color-surface-2)',
              }}
            />
          ))}
        </div>
        <div>
          <h4 className={styles.panelTitle}>
            Exactitud estimada en {REPEATS} particiones de prueba
          </h4>
          <StackedHistogram
            series={[{ values: estimates, color: DATA_COLORS.highlight }]}
            domain={[0.4, 1]}
            binWidth={0.025}
            label={description}
            axisLabel={`Exactitud en prueba (real: ${ACCURACY}, media: ${f(mean(estimates))})`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
