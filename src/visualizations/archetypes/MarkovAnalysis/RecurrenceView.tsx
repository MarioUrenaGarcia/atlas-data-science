import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { inverse } from '../../../lib/linalg/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { recurrenceSummary } from '../../../lib/stochastic/markovStructure.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 12;
const DEFAULT_STEPS = 400;
const RUNS = 400;
/** Runs are cut here; transient states are left long before in the chains shown. */
const RUN_CAP = 5000;

interface Walk {
  n: number;
  current: number;
  previous: number | null;
  /** Cumulative visits per state after each step, including time zero. */
  history: number[][];
}

interface RecurrenceViewProps {
  config: ModeConfig<'recurrencia'>;
  title: string;
  seed: number;
}

/**
 * One long trajectory with the running number of visits to each state:
 * visits to recurrent states grow without bound while visits to transient
 * states stop. Many independent runs estimate the expected number of visits
 * to each transient state, which the fundamental matrix gives exactly.
 */
export function RecurrenceView({ config, title, seed: initialSeed }: RecurrenceViewProps) {
  const states = config.estados;
  const size = states.length;
  const definitions = useMemo(
    () => [
      ...chainSelect(config),
      {
        type: 'select' as const,
        key: 'inicial',
        label: 'Estado inicial',
        default: String(config.inicial ?? 0),
        options: states.map((state, index) => ({ value: String(index), label: state })),
      },
    ],
    [config, states],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const start = Number(values.inicial ?? 0);
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const steps = config.pasos ?? DEFAULT_STEPS;
  const summary = useMemo(() => recurrenceSummary(transition), [transition]);
  const transient = useMemo(
    () => states.flatMap((_, i) => (summary.recurrent[i] ? [] : [i])),
    [states, summary],
  );
  // Expected visits from the start to every transient state: a row of (I - Q)^-1.
  const expectedFromStart = useMemo(() => {
    if (transient.length === 0) return [] as number[];
    const n = inverse(
      transient.map((i, a) =>
        transient.map((j, b) => (a === b ? 1 : 0) - (transition[i]?.[j] ?? 0)),
      ),
    );
    const row = transient.indexOf(start);
    return transient.map((_, b) => (row >= 0 ? (n?.[row]?.[b] ?? 0) : 0));
  }, [transient, transition, start]);

  const seed = useSeed(initialSeed);
  const averageVisits = useMemo(() => {
    const random = new Random(seed.seed);
    const totals = new Array<number>(size).fill(0);
    for (let r = 0; r < RUNS; r += 1) {
      let x = start;
      for (let t = 0; t < RUN_CAP; t += 1) {
        if (summary.recurrent[x]) break;
        totals[x] = (totals[x] ?? 0) + 1;
        x = random.categorical(transition[x] ?? []);
      }
    }
    return totals.map((v) => v / RUNS);
  }, [seed.seed, size, start, summary, transition]);

  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(transition)}|${start}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [walk, update] = useResettableState<Walk>(`${runKey}|${seed.seed}`, () => ({
    n: 0,
    current: start,
    previous: null,
    history: [states.map((_, i) => (i === start ? 1 : 0))],
  }));
  const advance = (count: number) => {
    const generator = random();
    update((previous) => {
      let { n, current } = previous;
      let before = current;
      const history = [...previous.history];
      for (let s = 0; s < count && n < steps; s += 1) {
        before = current;
        current = generator.categorical(transition[current] ?? []);
        const last = history[history.length - 1] ?? [];
        history.push(last.map((v, i) => (i === current ? v + 1 : v)));
        n += 1;
      }
      return { n, current, previous: before, history };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: walk.n >= steps,
  });

  const visits = walk.history[walk.history.length - 1] ?? [];
  const focus = transient[0];
  const focusName = focus === undefined ? '' : (states[focus] ?? '');
  const header =
    focus === undefined
      ? `\\text{Todos los estados son recurrentes: } \\textstyle\\sum_n p^{(n)}_{ii} = \\infty`
      : `f_{\\text{${focusName}}} = ${formatNumber(summary.returnProbability[focus] ?? 0, 3)},\\quad \\mathbb{E}[V_{\\text{${focusName}}} \\mid X_0 = \\text{${focusName}}] = \\frac{1}{1 - f_{\\text{${focusName}}}} = ${formatNumber(summary.expectedVisits[focus] ?? 0, 3)},\\quad \\text{visitas en esta trayectoria: } ${visits[focus] ?? 0}`;
  const kind = (i: number) => (summary.recurrent[i] ? 'recurrente' : 'transitorio');
  const series = states.map((_, i) => ({
    points: walk.history.map((h, k) => ({ x: k, y: h[i] ?? 0 })),
    color: seriesColor(i),
    dashed: !summary.recurrent[i],
  }));
  const maxVisits = Math.max(5, ...visits);
  const description = `Trayectoria de ${walk.n} pasos desde ${states[start]}. Visitas: ${states.map((s, i) => `${s} ${visits[i] ?? 0} (${kind(i)})`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Paso n', value: String(walk.n) },
        ...transient.map((i) => ({
          label: `Probabilidad de regresar a ${states[i]}`,
          value: formatNumber(summary.returnProbability[i] ?? 0, 3),
        })),
        ...transient.map((i, b) => ({
          label: `Visitas esperadas a ${states[i]} desde ${states[start]}`,
          value: `${formatNumber(expectedFromStart[b] ?? 0, 3)} (simuladas ${formatNumber(averageVisits[i] ?? 0, 3)})`,
        })),
      ]}
      legend={[
        { label: 'Estado recurrente', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Estado transitorio', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={transition}
          layout={layoutOf(config)}
          label={description}
          nodeNote={(i) => kind(i)}
          nodeFilled={(i) => i === walk.current}
          tokens={[{ current: walk.current, previous: walk.previous, stepCount: walk.n }]}
          tokenDuration={Math.min(400, 700 / (STEPS_PER_SECOND * playback.speed))}
          edgeStyle={(i, j) =>
            !summary.recurrent[i] && summary.recurrent[j] ? { dashed: true } : {}
          }
          aspect={0.75}
          minHeight={230}
        />
        <div>
          <p className={styles.panelTitle}>Visitas acumuladas a cada estado</p>
          <SeriesChart
            series={series}
            xDomain={[0, steps]}
            yDomain={[0, maxVisits * 1.05]}
            label="Número de visitas acumuladas a cada estado contra el paso"
            aspect={0.75}
            minHeight={220}
          />
        </div>
      </div>
      {transient.length > 0 && (
        <>
          <p
            className={styles.panelTitle}
          >{`Visitas promedio a los estados transitorios en ${RUNS} corridas desde ${states[start]}`}</p>
          <GroupedBars
            groups={transient.map((i) => states[i] ?? '')}
            series={[
              { values: transient.map((i) => averageVisits[i] ?? 0), color: DATA_COLORS.secondary },
            ]}
            references={[expectedFromStart]}
            yMax={
              Math.max(1, ...expectedFromStart, ...transient.map((i) => averageVisits[i] ?? 0)) *
              1.2
            }
            label="Visitas promedio simuladas y esperadas a cada estado transitorio"
            format={(v) => v.toFixed(1)}
            aspect={0.3}
            minHeight={150}
          />
        </>
      )}
    </VizFrame>
  );
}
