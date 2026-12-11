import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import { detailedBalanceFlows, isReversible } from '../../../lib/stochastic/markovMixing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 60;
const DEFAULT_STEPS = 20000;

interface FlowState {
  steps: number;
  current: number;
  previous: number | null;
  /** counts[i][j]: number of observed transitions from i to j. */
  counts: number[][];
}

interface ReversibilityViewProps {
  config: ModeConfig<'reversibilidad'>;
  title: string;
  seed: number;
}

/**
 * Detailed balance pi_i P_ij = pi_j P_ji says that, in equilibrium, the
 * transition i to j is as frequent as j to i on every edge. The chain is
 * simulated and the observed frequencies of each direction are compared
 * with the exact flows; a chain with a preferred direction of circulation
 * has a stationary distribution but unequal flows.
 */
export function ReversibilityView({ config, title, seed: initialSeed }: ReversibilityViewProps) {
  const states = config.estados;
  const size = states.length;
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const stationary = useMemo(() => stationaryDistribution(transition), [transition]);
  const flows = useMemo(
    () => detailedBalanceFlows(transition, stationary),
    [transition, stationary],
  );
  const reversible = isReversible(transition, stationary);
  const total = config.pasos ?? DEFAULT_STEPS;

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(transition)}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<FlowState>(`${runKey}|${seed.seed}`, () => ({
    steps: 0,
    current: 0,
    previous: null,
    counts: Array.from({ length: size }, () => new Array<number>(size).fill(0)),
  }));
  const advance = (count: number) => {
    const generator = random();
    update((previous) => {
      const counts = previous.counts.map((row) => [...row]);
      let current = previous.current;
      let before = previous.previous;
      let steps = previous.steps;
      for (let s = 0; s < count && steps < total; s += 1) {
        const next = generator.categorical(transition[current] ?? []);
        const row = counts[current];
        if (row) row[next] = (row[next] ?? 0) + 1;
        before = current;
        current = next;
        steps += 1;
      }
      return { steps, current, previous: before, counts };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: sim.steps >= total,
  });

  const observed = (i: number, j: number) => (sim.counts[i]?.[j] ?? 0) / Math.max(1, sim.steps);
  const groups = flows.map(({ i, j }) => `${states[i]} y ${states[j]}`);
  const worst = flows.reduce(
    (max, { forward, backward }) => Math.max(max, Math.abs(forward - backward)),
    0,
  );
  const first = flows[0];

  const description =
    `${reversible ? 'Cadena reversible' : 'Cadena no reversible'}. Tras ${sim.steps} pasos, frecuencias observadas de cada dirección: ` +
    flows
      .map(
        ({ i, j }) =>
          `de ${states[i]} a ${states[j]} ${formatNumber(observed(i, j), 4)}, de ${states[j]} a ${states[i]} ${formatNumber(observed(j, i), 4)}`,
      )
      .join('; ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Transiciones simuladas', value: String(sim.steps) },
        {
          label: '¿Balance detallado?',
          value: reversible ? 'sí, reversible' : 'no',
          color: reversible ? DATA_COLORS.positive : DATA_COLORS.negative,
        },
        { label: 'Mayor diferencia |πᵢPᵢⱼ - πⱼPⱼᵢ|', value: formatNumber(worst, 4) },
        { label: 'π', value: stationary.map((v) => formatNumber(v, 3)).join(', ') },
      ]}
      legend={[
        { label: 'Frecuencia de i a j', color: DATA_COLORS.primary },
        { label: 'Frecuencia de j a i', color: DATA_COLORS.secondary },
        { label: 'Flujo exacto πᵢPᵢⱼ y πⱼPⱼᵢ', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={
          first
            ? `\\pi_{\\text{${states[first.i]}}} P_{\\text{${states[first.i]}},\\text{${states[first.j]}}} = ${formatNumber(first.forward, 4)} \\ ${Math.abs(first.forward - first.backward) < 1e-9 ? '=' : '\\neq'} \\ ${formatNumber(first.backward, 4)} = \\pi_{\\text{${states[first.j]}}} P_{\\text{${states[first.j]}},\\text{${states[first.i]}}}`
            : '\\pi_i P_{ij} = \\pi_j P_{ji}'
        }
      />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={transition}
          layout={layoutOf(config)}
          label="Diagrama de la cadena con la ficha en el estado actual"
          nodeNote={(i) => `π ${formatNumber(stationary[i] ?? 0, 3)}`}
          tokens={[{ current: sim.current, previous: sim.previous, stepCount: sim.steps }]}
          tokenDuration={120}
          aspect={0.75}
          minHeight={220}
        />
        <GroupedBars
          groups={groups}
          series={[
            { values: flows.map(({ i, j }) => observed(i, j)), color: DATA_COLORS.primary },
            { values: flows.map(({ i, j }) => observed(j, i)), color: DATA_COLORS.secondary },
          ]}
          references={[flows.map(({ forward }) => forward), flows.map(({ backward }) => backward)]}
          label="Frecuencia observada de cada dirección en cada par de estados, con los flujos exactos"
          aspect={0.75}
          minHeight={220}
        />
      </div>
    </VizFrame>
  );
}
