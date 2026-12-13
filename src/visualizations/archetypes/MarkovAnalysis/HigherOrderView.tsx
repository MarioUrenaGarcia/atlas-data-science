import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { normalizeRows, stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import { expandSecondOrder } from '../../../lib/stochastic/markovModels.ts';
import { seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';
import { SymbolStrip } from './SymbolStrip.tsx';

const STEPS_PER_SECOND = 8;
const DEFAULT_STEPS = 5000;
const STRIP_LENGTH = 30;

interface SequenceState {
  steps: number;
  sequence: number[];
  /** Index of the current pair state and of the previous one in the expanded chain. */
  pair: number;
  previousPair: number | null;
  counts: number[][][];
}

interface HigherOrderViewProps {
  config: ModeConfig<'orden-superior'>;
  title: string;
  seed: number;
}

/**
 * A second-order chain, where the next state depends on the last two, is a
 * first-order chain on the pairs (X_{n-1}, X_n). The sequence is generated
 * symbol by symbol, the token moves on the diagram of pairs, and the observed
 * frequencies of the next symbol given each pair match the kernel.
 */
export function HigherOrderView({ config, title, seed: initialSeed }: HigherOrderViewProps) {
  const states = config.estados;
  const size = states.length;
  const kernel = useMemo(() => config.nucleo.map((plane) => normalizeRows(plane)), [config.nucleo]);
  const expanded = useMemo(() => expandSecondOrder(kernel), [kernel]);
  const pairNames = expanded.pairs.map(([i, j]) => `${states[i]}${states[j]}`);
  const pairStationary = useMemo(() => stationaryDistribution(expanded.transition), [expanded]);
  const marginal = states.map((_, k) =>
    expanded.pairs.reduce(
      (total, [, j], index) => total + (j === k ? (pairStationary[index] ?? 0) : 0),
      0,
    ),
  );
  const total = config.pasos ?? DEFAULT_STEPS;

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = String(run);
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<SequenceState>(`${runKey}|${seed.seed}`, () => ({
    steps: 0,
    sequence: [0, 0],
    pair: 0,
    previousPair: null,
    counts: Array.from({ length: size }, () =>
      Array.from({ length: size }, () => new Array<number>(size).fill(0)),
    ),
  }));
  const advance = (count: number) => {
    const generator = random();
    update((previous) => {
      const sequence = previous.sequence.slice(-STRIP_LENGTH);
      const counts = previous.counts.map((plane) => plane.map((row) => [...row]));
      let steps = previous.steps;
      let pair = previous.pair;
      let previousPair = previous.previousPair;
      for (let s = 0; s < count && steps < total; s += 1) {
        const a = sequence[sequence.length - 2] ?? 0;
        const b = sequence[sequence.length - 1] ?? 0;
        const next = generator.categorical(kernel[a]?.[b] ?? []);
        sequence.push(next);
        const row = counts[a]?.[b];
        if (row) row[next] = (row[next] ?? 0) + 1;
        previousPair = pair;
        pair = b * size + next;
        steps += 1;
      }
      return { steps, sequence: sequence.slice(-STRIP_LENGTH), pair, previousPair, counts };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: sim.steps >= total,
  });

  const [pi, pj] = expanded.pairs[sim.pair] ?? [0, 0];
  const conditional = expanded.pairs.map(([i, j]) => {
    const row = sim.counts[i]?.[j] ?? [];
    const sum = row.reduce((t, v) => t + v, 0);
    return row.map((v) => (sum > 0 ? v / sum : 0));
  });

  const description =
    `Tras ${sim.steps} símbolos, el par actual es ${pairNames[sim.pair]}. La distribución estacionaria de los símbolos es ` +
    `${states.map((s, k) => `${s} ${formatNumber(marginal[k] ?? 0, 3)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Símbolos generados', value: String(sim.steps) },
        { label: 'Par actual (Xₙ₋₁, Xₙ)', value: pairNames[sim.pair] ?? '' },
        { label: 'Estados de la cadena ampliada', value: `${size}² = ${size * size}` },
        ...states.map((s, k) => ({
          label: `Frecuencia límite de ${s}`,
          value: formatNumber(marginal[k] ?? 0, 3),
          color: seriesColor(k),
        })),
      ]}
      legend={[
        ...states.map((s, k) => ({ label: `Siguiente: ${s}`, color: seriesColor(k) })),
        { label: 'Probabilidad del núcleo', color: 'var(--color-text)', shape: 'dashed' as const },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(X_{n+1} = k \\mid X_{n-1} = \\text{${states[pi]}},\\, X_n = \\text{${states[pj]}}) = (${(kernel[pi]?.[pj] ?? []).map((v) => formatNumber(v, 2)).join(',\\ ')}) \\ \\Rightarrow\\ (\\text{${states[pi]}${states[pj]}}) \\to (\\text{${states[pj]}}\\,k)`}
      />
      <SymbolStrip states={states} sequence={sim.sequence} label="Últimos símbolos generados" />
      <div className={styles.pair}>
        <ChainDiagram
          states={pairNames}
          transition={expanded.transition}
          label="Cadena de primer orden sobre los pares de estados consecutivos"
          nodeNote={(i) => formatNumber(pairStationary[i] ?? 0, 3)}
          tokens={[{ current: sim.pair, previous: sim.previousPair, stepCount: sim.steps }]}
          tokenDuration={140}
          aspect={0.85}
          minHeight={240}
        />
        <GroupedBars
          groups={pairNames}
          series={states.map((_, k) => ({
            values: conditional.map((row) => row[k] ?? 0),
            color: seriesColor(k),
          }))}
          references={states.map((_, k) =>
            expanded.pairs.map(([i, j]) => kernel[i]?.[j]?.[k] ?? 0),
          )}
          label="Frecuencia del siguiente símbolo dado cada par, con las probabilidades del núcleo"
          aspect={0.85}
          minHeight={240}
        />
      </div>
    </VizFrame>
  );
}
