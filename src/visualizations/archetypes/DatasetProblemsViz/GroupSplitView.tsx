import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { HBars } from '../../shared/HBars.tsx';
import styles from './DatasetProblemsViz.module.css';

const PATIENTS = 15;
const VISITS = 4;
const TEST_PATIENTS = 4;
const ROWS_PER_SECOND = 10;

interface Visit {
  patient: number;
  outcome: number;
}

/** Each patient has a personal tendency, so visits of the same patient share their outcome most of the time. */
function visits(random: Random): Visit[] {
  const out: Visit[] = [];
  for (let p = 0; p < PATIENTS; p += 1) {
    const tendency = random.next() < 0.5 ? 0.85 : 0.15;
    for (let v = 0; v < VISITS; v += 1)
      out.push({ patient: p, outcome: random.next() < tendency ? 1 : 0 });
  }
  return out;
}

/** Accuracy of a model that memorizes patients: it predicts the majority outcome of the patient's training visits. */
function memorizerAccuracy(rows: readonly Visit[], test: ReadonlySet<number>): number {
  const train = rows.filter((_, i) => !test.has(i));
  const base =
    train.filter((r) => r.outcome === 1).length / Math.max(1, train.length) >= 0.5 ? 1 : 0;
  let correct = 0;
  test.forEach((i) => {
    const row = rows[i];
    if (!row) return;
    const own = train.filter((r) => r.patient === row.patient);
    const guess =
      own.length > 0 ? (own.filter((r) => r.outcome === 1).length * 2 >= own.length ? 1 : 0) : base;
    if (guess === row.outcome) correct += 1;
  });
  return correct / Math.max(1, test.size);
}

/**
 * Sixty visits of fifteen patients. A random split puts visits of the same
 * patient on both sides, and a model that only recognizes patients looks
 * accurate; splitting by patient keeps each person on one side and reveals
 * that the model knows nothing about new patients.
 */
export function GroupSplitView({ title, seed: seed0 }: { title: string; seed: number }) {
  const seed = useSeed(seed0);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    const rows = visits(random);
    const randomTest = new Set(
      random.shuffle(rows.map((_, i) => i)).slice(0, TEST_PATIENTS * VISITS),
    );
    const testPatients = new Set(
      random.shuffle(Array.from({ length: PATIENTS }, (_, p) => p)).slice(0, TEST_PATIENTS),
    );
    const groupTest = new Set(rows.flatMap((r, i) => (testPatients.has(r.patient) ? [i] : [])));
    return { rows, randomTest, groupTest };
  }, [seed.seed]);
  const total = data.rows.length;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${run}`, () =>
    reducedMotion ? total : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(total, v + 1)),
    stepMany: (count) => update((v) => Math.min(total, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: ROWS_PER_SECOND,
    done: shown >= total,
  });
  const done = shown >= total;
  const shared = (test: ReadonlySet<number>) => {
    const inTest = new Set([...test].map((i) => data.rows[i]?.patient ?? -1));
    const inTrain = new Set(data.rows.filter((_, i) => !test.has(i)).map((r) => r.patient));
    return [...inTest].filter((p) => inTrain.has(p)).length;
  };
  const accRandom = memorizerAccuracy(data.rows, data.randomTest);
  const accGroup = memorizerAccuracy(data.rows, data.groupTest);
  const g = (v: number) => formatNumber(v, 3);
  const header = `\\text{pacientes en ambos lados: al azar } ${shared(data.randomTest)},\\ \\text{por grupos } ${shared(data.groupTest)}`;
  const description =
    `${PATIENTS} pacientes con ${VISITS} visitas cada uno. Partición al azar: ${shared(data.randomTest)} pacientes aparecen en entrenamiento y prueba; ` +
    `exactitud estimada de un modelo que memoriza pacientes ${g(accRandom)}. Partición por paciente: ${shared(data.groupTest)} compartidos; exactitud ${g(accGroup)}.`;
  const grid = (test: ReadonlySet<number>, name: string) => (
    <div>
      <h4 className={styles.panelTitle}>{name}</h4>
      <div
        className={styles.grid}
        style={{ gridTemplateColumns: `repeat(${VISITS}, 1fr)`, maxWidth: 180 }}
        aria-hidden="true"
      >
        {data.rows.map((r, i) => (
          <div
            key={i}
            className={styles.cell}
            style={{
              background:
                i >= shown
                  ? 'var(--color-surface-2)'
                  : `color-mix(in srgb, ${seriesColor(r.patient)} 55%, transparent)`,
              outline: i < shown && test.has(i) ? '2px solid var(--color-text)' : 'none',
              outlineOffset: -2,
            }}
          >
            {i < shown && test.has(i) ? 'P' : ''}
          </div>
        ))}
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
        {
          label: 'Pacientes en ambos lados, al azar',
          value: String(shared(data.randomTest)),
          color: DATA_COLORS.negative,
        },
        { label: 'Pacientes en ambos lados, por grupos', value: String(shared(data.groupTest)) },
        { label: 'Exactitud estimada, partición al azar', value: done ? g(accRandom) : '...' },
        {
          label: 'Exactitud estimada, partición por paciente',
          value: done ? g(accGroup) : '...',
          color: DATA_COLORS.highlight,
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.stage}>
        Cada renglón es un paciente con sus cuatro visitas; las celdas marcadas con P van a prueba.
      </p>
      <div className={styles.pair}>
        {grid(data.randomTest, 'Partición al azar por filas')}
        {grid(data.groupTest, 'Partición por paciente')}
      </div>
      <HBars
        labels={['Al azar por filas', 'Por paciente']}
        values={done ? [accRandom, accGroup] : [0, 0]}
        highlight={1}
        axisLabel="Exactitud estimada del modelo que memoriza pacientes"
        decimals={3}
        domain={[0, 1]}
        labelWidth={120}
        label={description}
      />
    </VizFrame>
  );
}
