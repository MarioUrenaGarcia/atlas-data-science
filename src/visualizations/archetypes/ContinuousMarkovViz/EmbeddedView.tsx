import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  ctmcStationary,
  embeddedChain,
  exitRates,
  generatorFromRates,
  occupationTimes,
  simulateCtmc,
} from '../../../lib/stochastic/ctmc.ts';
import { stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { GroupedBars } from '../MarkovAnalysis/GroupedBars.tsx';
import styles from './ContinuousMarkovViz.module.css';
import { pathPoints } from './paths.ts';
import type { ModeConfig } from './schema.ts';

const FRAMES = 500;
const FRAMES_PER_SECOND = 35;
/** Jumps drawn in the jump-chain panel, so the steps stay readable. */
const SHOWN_JUMPS = 40;

interface EmbeddedViewProps {
  config: ModeConfig<'embebida'>;
  title: string;
  seed: number;
}

/**
 * The same path read in two clocks. In real time it is a staircase with
 * random step lengths; counting jumps instead of time gives the embedded
 * jump chain, a discrete-time chain with P_ij = q_ij / q_i. The share of
 * jumps into each state tends to nu (nu P = nu) and the share of time to pi,
 * related by pi_i proportional to nu_i / q_i.
 */
export function EmbeddedView({ config, title, seed: initialSeed }: EmbeddedViewProps) {
  const states = config.estados;
  const generator = useMemo(() => generatorFromRates(config.tasas), [config.tasas]);
  const chain = useMemo(() => embeddedChain(generator), [generator]);
  const rates = exitRates(generator);
  const nu = useMemo(() => stationaryDistribution(chain), [chain]);
  const pi = useMemo(() => ctmcStationary(generator) ?? nu, [generator, nu]);
  const horizon = config.horizonte ?? 60;
  const seed = useSeed(initialSeed);
  const jumps = useMemo(
    () => simulateCtmc(generator, config.inicial ?? 0, horizon, new Random(seed.seed)),
    [generator, config.inicial, horizon, seed.seed],
  );
  const { shown, playback } = useReveal(FRAMES, FRAMES_PER_SECOND, `${seed.seed}|${horizon}`, 0);
  const t = (horizon * shown) / FRAMES;
  const visible = jumps.filter((jump) => jump.time <= t);
  const jumpShares = states.map(
    (_, i) =>
      visible.slice(1).filter((jump) => jump.state === i).length / Math.max(1, visible.length - 1),
  );
  const timeShares = occupationTimes(visible, Math.max(t, 1e-9), states.length).map(
    (v) => v / Math.max(t, 1e-9),
  );
  const firstShown = Math.max(0, visible.length - SHOWN_JUMPS);
  const jumpPoints = visible.slice(firstShown).flatMap((jump, k) => [
    { x: firstShown + k, y: jump.state },
    { x: firstShown + k + 1, y: jump.state },
  ]);
  const weights = nu.map((v, i) => v / Math.max(rates[i] ?? 1, 1e-12));
  const total = weights.reduce((s, v) => s + v, 0);

  const description =
    `Hasta t = ${formatNumber(t, 1)} hubo ${visible.length - 1} saltos. Fracción de saltos hacia cada estado: ${states.map((s, i) => `${s} ${formatNumber(jumpShares[i] ?? 0, 3)}`).join(', ')} ` +
    `(ν: ${nu.map((v) => formatNumber(v, 3)).join(', ')}). Fracción del tiempo: ${states.map((s, i) => `${s} ${formatNumber(timeShares[i] ?? 0, 3)}`).join(', ')} (π: ${pi.map((v) => formatNumber(v, 3)).join(', ')}).`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Tiempo t', value: `${formatNumber(t, 1)} de ${horizon}` },
        { label: 'Saltos', value: String(visible.length - 1) },
        {
          label: 'ν de la cadena embebida',
          value: nu.map((v) => formatNumber(v, 3)).join(', '),
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'π de la cadena en tiempo continuo',
          value: pi.map((v) => formatNumber(v, 3)).join(', '),
          color: DATA_COLORS.secondary,
        },
        { label: 'Tasas de salida qᵢ', value: rates.map((v) => formatNumber(v, 2)).join(', ') },
      ]}
      legend={[
        { label: 'Fracción de saltos (contra ν)', color: DATA_COLORS.tertiary },
        { label: 'Fracción de tiempo (contra π)', color: DATA_COLORS.secondary },
        { label: 'Valores exactos', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\pi_i = \\frac{\\nu_i / q_i}{\\sum_j \\nu_j / q_j}: \\quad ${states.map((s, i) => `\\pi_{\\text{${s}}} = ${formatNumber((weights[i] ?? 0) / Math.max(total, 1e-12), 3)}`).join(',\\ ')}`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Reloj real: escalera en el tiempo</p>
          <SeriesChart
            series={[
              { points: pathPoints(jumps, t), color: DATA_COLORS.primary, width: 2, step: true },
            ]}
            xDomain={[0, horizon]}
            yDomain={[-0.5, states.length - 0.5]}
            label="Trayectoria en tiempo continuo"
            xLabel="t"
            yTickFormat={(v) => (Number.isInteger(v) ? (states[v] ?? '') : '')}
            aspect={0.6}
            minHeight={200}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Reloj de saltos: cadena embebida</p>
          <SeriesChart
            series={[{ points: jumpPoints, color: DATA_COLORS.tertiary, width: 2 }]}
            xDomain={[firstShown, firstShown + SHOWN_JUMPS]}
            yDomain={[-0.5, states.length - 0.5]}
            label="Últimos saltos de la cadena embebida contra el número de salto"
            xLabel="número de salto"
            yTickFormat={(v) => (Number.isInteger(v) ? (states[v] ?? '') : '')}
            aspect={0.6}
            minHeight={200}
          />
        </div>
      </div>
      <GroupedBars
        groups={states}
        series={[
          { values: jumpShares, color: DATA_COLORS.tertiary },
          { values: timeShares, color: DATA_COLORS.secondary },
        ]}
        references={[nu, pi]}
        yMax={1}
        label="Fracción de saltos y fracción de tiempo en cada estado, con ν y π"
        aspect={0.3}
        minHeight={180}
      />
    </VizFrame>
  );
}
