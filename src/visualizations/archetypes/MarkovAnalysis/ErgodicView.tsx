import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { TrajectoryCanvas, type Envelope } from '../../shared/TrajectoryCanvas.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 60;
const DEFAULT_STEPS = 2000;
const DEFAULT_PATHS = 4;

interface Simulation {
  n: number;
  states: number[];
  previous: number | null;
  sums: number[];
  /** Running averages of f(X_k) for k = 0..n-1 of each trajectory, filled in place. */
  averages: Float64Array[];
  /** Visits of the first trajectory to each state. */
  visits: number[];
}

interface ErgodicViewProps {
  config: ModeConfig<'ergodico'>;
  title: string;
  seed: number;
}

/**
 * Time averages of a function of the state along several trajectories that
 * start in different states. All converge to the same number, the average
 * of f under the stationary distribution, and the share of time spent in
 * each state converges to pi.
 */
export function ErgodicView({ config, title, seed: initialSeed }: ErgodicViewProps) {
  const states = config.estados;
  const size = states.length;
  const f = config.valores;
  const quantity = config.magnitud ?? 'f';
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const pi = useMemo(() => stationaryDistribution(transition), [transition]);
  const target = pi.reduce((s, p, i) => s + p * (f[i] ?? 0), 0);
  const total = config.pasos ?? DEFAULT_STEPS;
  const count = config.trayectorias ?? DEFAULT_PATHS;
  const starts = useMemo(() => Array.from({ length: count }, (_, k) => k % size), [count, size]);

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(transition)}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Simulation>(
    `${runKey}|${seed.seed}|${total}|${count}`,
    () => {
      const averages = starts.map((s) => {
        const array = new Float64Array(total);
        array[0] = f[s] ?? 0;
        return array;
      });
      return {
        n: 1,
        states: [...starts],
        previous: null,
        sums: starts.map((s) => f[s] ?? 0),
        averages,
        visits: states.map((_, i) => (i === starts[0] ? 1 : 0)),
      };
    },
  );
  const advance = (steps: number) => {
    const generator = random();
    update((previous) => {
      let n = previous.n;
      const current = [...previous.states];
      const sums = [...previous.sums];
      const visits = [...previous.visits];
      let before = previous.previous;
      for (let s = 0; s < steps && n < total; s += 1) {
        before = current[0] ?? 0;
        for (let k = 0; k < current.length; k += 1) {
          const next = generator.categorical(transition[current[k] ?? 0] ?? []);
          current[k] = next;
          sums[k] = (sums[k] ?? 0) + (f[next] ?? 0);
          const path = previous.averages[k];
          if (path) path[n] = (sums[k] ?? 0) / (n + 1);
        }
        visits[current[0] ?? 0] = (visits[current[0] ?? 0] ?? 0) + 1;
        n += 1;
      }
      return { n, states: current, previous: before, sums, averages: previous.averages, visits };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: sim.n >= total,
  });

  const lo = Math.min(...f);
  const hi = Math.max(...f);
  const pad = (hi - lo) * 0.08 || 1;
  const envelopes = useMemo<Envelope[]>(
    () => [{ lower: () => target, upper: () => target, color: DATA_COLORS.text, dashed: true }],
    [target],
  );
  const firstAverage = (sim.sums[0] ?? 0) / sim.n;
  const occupation = sim.visits.map((v) => v / sim.n);
  const piTerms = pi
    .map((p, i) => `${formatNumber(p, 3)} \\cdot ${formatNumber(f[i] ?? 0, 2)}`)
    .join(' + ');
  const description =
    `Tras ${sim.n} pasos, los promedios temporales de ${quantity} en las ${count} trayectorias valen ` +
    `${sim.sums.map((s) => formatNumber(s / sim.n, 3)).join(', ')}; el promedio bajo la distribución estacionaria es ${formatNumber(target, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Paso n', value: formatNumber(sim.n, 0) },
        {
          label: `Promedio temporal de ${quantity} (primera trayectoria)`,
          value: formatNumber(firstAverage, 4),
          color: DATA_COLORS.primary,
        },
        { label: `Esperanza de ${quantity} bajo π`, value: formatNumber(target, 4) },
        ...sim.sums.slice(1).map((s, k) => ({
          label: `Trayectoria desde ${states[starts[k + 1] ?? 0]}`,
          value: formatNumber(s / sim.n, 4),
        })),
      ]}
      legend={[
        { label: 'Promedios temporales', color: DATA_COLORS.primary, shape: 'line' },
        { label: `Esperanza bajo π`, color: DATA_COLORS.text, shape: 'dashed' },
        { label: 'Fracción de tiempo en cada estado', color: DATA_COLORS.secondary },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine
        tex={`\\frac{1}{${sim.n}}\\sum_{k=0}^{${sim.n - 1}} f(X_k) = ${formatNumber(firstAverage, 4)} \\;\\longrightarrow\\; \\sum_i \\pi_i f(i) = ${piTerms} = ${formatNumber(target, 4)}`}
      />
      <p className={styles.panelTitle}>{`Promedio temporal de ${quantity} (eje n logarítmico)`}</p>
      <TrajectoryCanvas
        paths={sim.averages}
        revealed={sim.n}
        yDomain={[lo - pad, hi + pad]}
        label={description}
        envelopes={envelopes}
        logX
        aspect={0.38}
      />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={transition}
          layout={layoutOf(config)}
          label={`Diagrama de la cadena con el valor de ${quantity} en cada estado`}
          nodeNote={(i) => formatNumber(f[i] ?? 0, 2)}
          nodeFilled={(i) => i === sim.states[0]}
          tokens={[{ current: sim.states[0] ?? 0, previous: sim.previous, stepCount: sim.n }]}
          tokenDuration={Math.min(250, 500 / (STEPS_PER_SECOND * playback.speed))}
          aspect={0.7}
          minHeight={200}
        />
        <div>
          <p className={styles.panelTitle}>
            Fracción del tiempo en cada estado (primera trayectoria)
          </p>
          <GroupedBars
            groups={states}
            series={[{ values: occupation, color: DATA_COLORS.secondary }]}
            groupReferences={pi}
            label="Fracción del tiempo que la primera trayectoria pasa en cada estado y distribución estacionaria"
            aspect={0.7}
            minHeight={200}
          />
        </div>
      </div>
    </VizFrame>
  );
}
