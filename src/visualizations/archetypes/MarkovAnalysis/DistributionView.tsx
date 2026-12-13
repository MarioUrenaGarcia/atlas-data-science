import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import { distributionPath } from '../../../lib/stochastic/markovMixing.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 1.2;
const DEFAULT_STEPS = 20;
const DEFAULT_WALKERS = 400;

interface WalkState {
  n: number;
  walkers: number[];
}

function initialWalkers(initial: readonly number[], count: number): number[] {
  // Deterministic allocation proportional to the initial law, so the walkers start exactly at mu_0.
  const walkers: number[] = [];
  let cumulative = 0;
  initial.forEach((p, state) => {
    cumulative += p;
    const target = Math.min(count, Math.round(cumulative * count));
    while (walkers.length < target) walkers.push(state);
  });
  return walkers;
}

interface DistributionViewProps {
  config: ModeConfig<'distribucion'>;
  title: string;
  seed: number;
}

/**
 * The law of X_n as a row vector multiplied by P once per step, next to a
 * crowd of independent walkers moving through the same chain: the share of
 * walkers in each state follows the computed vector.
 */
export function DistributionView({ config, title, seed: initialSeed }: DistributionViewProps) {
  const states = config.estados;
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const steps = config.pasos ?? DEFAULT_STEPS;
  const walkerCount = config.caminantes ?? DEFAULT_WALKERS;
  const initial = useMemo(() => {
    const weights = config.inicial ?? states.map((_, i) => (i === 0 ? 1 : 0));
    const total = weights.reduce((s, v) => s + v, 0) || 1;
    return weights.map((v) => v / total);
  }, [config.inicial, states]);
  const path = useMemo(
    () => distributionPath(initial, transition, steps),
    [initial, transition, steps],
  );
  const stationary = useMemo(
    () => stationaryDistribution(transition, initial),
    [transition, initial],
  );

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(transition)}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [walk, update] = useResettableState<WalkState>(`${runKey}|${seed.seed}`, () => ({
    n: 0,
    walkers: initialWalkers(initial, walkerCount),
  }));
  const advance = (count: number) => {
    const generator = random();
    update((previous) => {
      let walkers = previous.walkers;
      let n = previous.n;
      for (let s = 0; s < count && n < steps; s += 1) {
        walkers = walkers.map((state) => generator.categorical(transition[state] ?? []));
        n += 1;
      }
      return { n, walkers };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: walk.n >= steps,
  });

  const n = walk.n;
  const current = path[n] ?? initial;
  const before = path[Math.max(0, n - 1)] ?? initial;
  const shares = states.map(
    (_, i) => walk.walkers.filter((w) => w === i).length / walk.walkers.length,
  );
  const vector = (v: readonly number[]) => `(${v.map((x) => x.toFixed(3)).join(',\\ ')})`;
  const header =
    n === 0
      ? `\\boldsymbol{\\mu}_0 = ${vector(current)}`
      : `\\boldsymbol{\\mu}_{${n}} = \\boldsymbol{\\mu}_{${n - 1}}\\mathbf{P} = ${vector(before)}\\,\\mathbf{P} = ${vector(current)}`;
  const series = states.flatMap((_, i) => [
    {
      points: path.slice(0, n + 1).map((mu, k) => ({ x: k, y: mu[i] ?? 0 })),
      color: seriesColor(i),
    },
    {
      points: [
        { x: 0, y: stationary[i] ?? 0 },
        { x: steps, y: stationary[i] ?? 0 },
      ],
      color: seriesColor(i),
      dashed: true,
      width: 1,
    },
  ]);
  const description =
    `Distribución después de ${n} pasos: ${states.map((s, i) => `${s} ${formatNumber(current[i] ?? 0, 3)}`).join(', ')}. ` +
    `Proporción de los ${walkerCount} caminantes en cada estado: ${states.map((s, i) => `${s} ${formatNumber(shares[i] ?? 0, 3)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Paso n', value: String(n) },
        ...states.map((s, i) => ({
          label: `P(Xₙ = ${s})`,
          value: formatNumber(current[i] ?? 0, 4),
          color: seriesColor(i),
        })),
      ]}
      legend={[
        { label: `Proporción de ${walkerCount} caminantes`, color: DATA_COLORS.secondary },
        { label: 'Distribución calculada μₙ', color: DATA_COLORS.primary },
        { label: 'Distribución estacionaria', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={transition}
          label="Diagrama de la cadena con la probabilidad de cada estado en el paso actual"
          nodeNote={(i) => formatNumber(current[i] ?? 0, 3)}
          nodeFilled={(i) => (current[i] ?? 0) >= Math.max(...current) - 1e-12}
          aspect={0.7}
          minHeight={220}
        />
        <GroupedBars
          groups={states}
          series={[
            { values: shares, color: DATA_COLORS.secondary },
            { values: current, color: DATA_COLORS.primary },
          ]}
          groupReferences={stationary}
          label="Proporción de caminantes y distribución calculada en cada estado"
          aspect={0.7}
          minHeight={220}
        />
      </div>
      <p className={styles.panelTitle}>Probabilidad de cada estado contra el número de pasos</p>
      <SeriesChart
        series={series}
        xDomain={[0, steps]}
        yDomain={[0, 1]}
        label="Evolución de la probabilidad de cada estado"
        xLabel="n"
        aspect={0.32}
        minHeight={170}
      />
    </VizFrame>
  );
}
