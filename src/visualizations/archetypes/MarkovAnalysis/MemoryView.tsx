import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { normalizeRows } from '../../../lib/stochastic/markov.ts';
import { seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { chainSelect, chosenChain } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';
import { SymbolStrip } from './SymbolStrip.tsx';

const STEPS_PER_SECOND = 40;
const DEFAULT_STEPS = 6000;
const STRIP_LENGTH = 28;

interface Simulation {
  steps: number;
  markov: number[];
  memory: number[];
  /** counts[previous][current][next] for each process. */
  markovCounts: number[][][];
  memoryCounts: number[][][];
}

function emptyCounts(size: number): number[][][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => new Array<number>(size).fill(0)),
  );
}

function conditional(counts: number[][][], current: number, size: number): number[][] {
  return Array.from({ length: size }, (_, previous) => {
    const row = counts[previous]?.[current] ?? [];
    const total = row.reduce((s, v) => s + v, 0);
    return Array.from({ length: size }, (_, next) => (total > 0 ? (row[next] ?? 0) / total : 0));
  });
}

/** Largest change in P(next | current, previous) when only the previous state changes. */
function memoryGap(table: number[][]): number {
  let gap = 0;
  for (const a of table)
    for (const b of table) a.forEach((v, k) => (gap = Math.max(gap, Math.abs(v - (b[k] ?? 0)))));
  return gap;
}

interface MemoryViewProps {
  config: ModeConfig<'memoria'>;
  title: string;
  seed: number;
}

/**
 * Two processes on the same states run side by side: a Markov chain and a
 * process whose next state depends also on the previous one. For a fixed
 * current state, the frequencies of the next state are split by the
 * previous state: they coincide for the Markov chain and differ for the
 * process with memory.
 */
export function MemoryView({ config, title, seed: initialSeed }: MemoryViewProps) {
  const states = config.estados;
  const size = states.length;
  const definitions = useMemo(
    () => [
      ...chainSelect(config),
      {
        type: 'select' as const,
        key: 'actual',
        label: 'Estado actual Xₙ',
        default: '0',
        options: states.map((state, index) => ({ value: String(index), label: state })),
      },
    ],
    [config, states],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const current = Number(values.actual ?? 0);
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const kernel = useMemo(() => config.nucleo.map((plane) => normalizeRows(plane)), [config.nucleo]);
  const total = config.pasos ?? DEFAULT_STEPS;

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(transition)}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Simulation>(`${runKey}|${seed.seed}`, () => ({
    steps: 0,
    markov: [0, 0],
    memory: [0, 0],
    markovCounts: emptyCounts(size),
    memoryCounts: emptyCounts(size),
  }));

  const advance = (count: number) => {
    const generator = random();
    update((previous) => {
      const markov = previous.markov.slice(-STRIP_LENGTH);
      const memory = previous.memory.slice(-STRIP_LENGTH);
      const markovCounts = previous.markovCounts.map((plane) => plane.map((row) => [...row]));
      const memoryCounts = previous.memoryCounts.map((plane) => plane.map((row) => [...row]));
      let steps = previous.steps;
      for (let s = 0; s < count && steps < total; s += 1) {
        const a = markov[markov.length - 2] ?? 0;
        const b = markov[markov.length - 1] ?? 0;
        const nextMarkov = generator.categorical(transition[b] ?? []);
        markov.push(nextMarkov);
        const row = markovCounts[a]?.[b];
        if (row) row[nextMarkov] = (row[nextMarkov] ?? 0) + 1;
        const c = memory[memory.length - 2] ?? 0;
        const d = memory[memory.length - 1] ?? 0;
        const nextMemory = generator.categorical(kernel[c]?.[d] ?? []);
        memory.push(nextMemory);
        const memoryRow = memoryCounts[c]?.[d];
        if (memoryRow) memoryRow[nextMemory] = (memoryRow[nextMemory] ?? 0) + 1;
        steps += 1;
      }
      return {
        steps,
        markov: markov.slice(-STRIP_LENGTH),
        memory: memory.slice(-STRIP_LENGTH),
        markovCounts,
        memoryCounts,
      };
    });
  };

  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: sim.steps >= total,
  });

  const markovTable = conditional(sim.markovCounts, current, size);
  const memoryTable = conditional(sim.memoryCounts, current, size);
  const markovGap = memoryGap(markovTable);
  const memoryGapValue = memoryGap(memoryTable);
  const currentName = states[current] ?? '';
  const groups = states.map((state) => `Xₙ₋₁ = ${state}`);
  const seriesFor = (table: number[][]) =>
    states.map((_, next) => ({
      values: table.map((row) => row[next] ?? 0),
      color: seriesColor(next),
    }));
  const markovReferences = states.map((_, next) =>
    states.map(() => transition[current]?.[next] ?? 0),
  );
  const memoryReferences = states.map((_, next) =>
    states.map((__, previous) => kernel[previous]?.[current]?.[next] ?? 0),
  );

  const description =
    `Tras ${sim.steps} pasos, con estado actual ${currentName}: en la cadena de Markov la frecuencia del siguiente estado ` +
    `cambia a lo más ${formatNumber(markovGap, 3)} al cambiar el estado anterior; en el proceso con memoria cambia ` +
    `${formatNumber(memoryGapValue, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Pasos simulados', value: String(sim.steps) },
        { label: 'Brecha en la cadena de Markov', value: formatNumber(markovGap, 3) },
        { label: 'Brecha en el proceso con memoria', value: formatNumber(memoryGapValue, 3) },
      ]}
      legend={[
        ...states.map((state, index) => ({
          label: `Siguiente: ${state}`,
          color: seriesColor(index),
        })),
        { label: 'Probabilidad del modelo', color: 'var(--color-text)', shape: 'dashed' as const },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\max_{i,\\,i'} \\big|\\hat{P}(X_{n+1}=k \\mid X_n=\\text{${currentName}},\\, X_{n-1}=i) - \\hat{P}(X_{n+1}=k \\mid X_n=\\text{${currentName}},\\, X_{n-1}=i')\\big| = ${formatNumber(markovGap, 3)} \\text{ (Markov)},\\ ${formatNumber(memoryGapValue, 3)} \\text{ (con memoria)}`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Cadena de Markov</p>
          <SymbolStrip
            states={states}
            sequence={sim.markov}
            label="Últimos estados de la cadena de Markov"
          />
          <GroupedBars
            groups={groups}
            series={seriesFor(markovTable)}
            references={markovReferences}
            label={`Frecuencia del siguiente estado dado Xₙ = ${currentName}, separada por el estado anterior, en la cadena de Markov`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Proceso con memoria de dos pasos</p>
          <SymbolStrip
            states={states}
            sequence={sim.memory}
            label="Últimos estados del proceso con memoria"
          />
          <GroupedBars
            groups={groups}
            series={seriesFor(memoryTable)}
            references={memoryReferences}
            label={`Frecuencia del siguiente estado dado Xₙ = ${currentName}, separada por el estado anterior, en el proceso con memoria`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
