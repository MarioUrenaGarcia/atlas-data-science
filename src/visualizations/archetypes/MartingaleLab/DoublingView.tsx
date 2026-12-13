import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { doublingPath } from '../../../lib/stochastic/martingales.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { MartingaleCanvas } from './MartingaleCanvas.tsx';
import styles from './MartingaleLab.module.css';
import type { ModeConfig } from './schema.ts';
import { SliceHistogram } from './SliceHistogram.tsx';
import { useReveal } from './useReveal.ts';

interface DoublingViewProps {
  title: string;
  config: ModeConfig<'doblar'>;
  seed: number;
}

function average(values: readonly number[]): number {
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

/**
 * The doubling strategy played by many gamblers at once. Most capitals climb
 * one unit per won cycle, and a few collapse after a long losing streak hits
 * the table limit or the bankroll. The average gain equals (2p - 1) times the
 * average amount bet: zero in a fair game, negative in a casino game.
 */
export function DoublingView({ title, config, seed: initialSeed }: DoublingViewProps) {
  const definitions = useMemo(
    () =>
      [
        {
          type: 'number' as const,
          key: 'capital',
          label: 'Capital inicial',
          symbol: 'C₀',
          min: 10,
          max: 5000,
          step: 10,
          default: config.capital ?? 100,
        },
        {
          type: 'number' as const,
          key: 'limite',
          label: 'Límite de la mesa (0 es sin límite)',
          symbol: 'L',
          min: 0,
          max: 1000,
          step: 1,
          default: config.limite ?? 0,
        },
        {
          type: 'number' as const,
          key: 'p',
          label: 'Probabilidad de ganar cada apuesta',
          symbol: 'p',
          min: 0.3,
          max: 0.6,
          step: 0.001,
          digits: 3,
          default: config.p ?? 0.5,
        },
        {
          type: 'number' as const,
          key: 'rondas',
          label: 'Rondas',
          symbol: 'N',
          min: 10,
          max: 2000,
          step: 10,
          default: config.rondas ?? 200,
        },
        {
          type: 'number' as const,
          key: 'jugadores',
          label: 'Jugadores',
          symbol: 'K',
          min: 10,
          max: 400,
          step: 10,
          default: config.jugadores ?? 200,
        },
      ] as const,
    [config.capital, config.limite, config.p, config.rondas, config.jugadores],
  );
  const parameters = useParameters(definitions);
  const { capital: bankroll, limite, p, rondas: rounds, jugadores: count } = parameters.values;
  const baseBet = config.apuestaBase ?? 1;
  const tableLimit = limite > 0 ? limite : Infinity;
  const seed = useSeed(initialSeed);

  const runs = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () =>
      doublingPath({ bankroll, baseBet, tableLimit, p, rounds }, random),
    );
  }, [seed.seed, count, bankroll, baseBet, tableLimit, p, rounds]);
  const paths = useMemo(() => runs.map((run) => run.capital), [runs]);
  const { revealed, playback } = useReveal(
    `${seed.seed}|${bankroll}|${limite}|${p}|${rounds}|${count}`,
    rounds + 1,
  );
  const n = revealed - 1;

  const gains = paths.map((path) => (path[n] ?? 0) - bankroll);
  const winners = gains.filter((gain) => gain > 0);
  const losers = gains.filter((gain) => gain < 0);
  const meanGain = average(gains);
  const meanWagered = average(runs.map((run) => run.wagered[n] ?? 0));
  const expectedGain = (2 * p - 1) * meanWagered;
  const ruined = paths.filter((path) => (path[n] ?? 0) <= 0).length;
  const largest = Math.max(
    0,
    ...runs.map((run) => {
      let best = 0;
      for (let k = 1; k <= n; k += 1) {
        best = Math.max(best, (run.wagered[k] ?? 0) - (run.wagered[k - 1] ?? 0));
      }
      return best;
    }),
  );
  const colors = paths.map((path) =>
    (path[n] ?? 0) < bankroll ? DATA_COLORS.negative : DATA_COLORS.positive,
  );

  const top = bankroll + Math.max(rounds * 0.6 * baseBet, bankroll * 0.5);
  const yDomain: [number, number] = [0, top];
  const references = useMemo(
    () => [{ value: bankroll, color: DATA_COLORS.secondary, dashed: true, label: 'C₀' }],
    [bankroll],
  );
  const histogramDomain: [number, number] = [-bankroll - 1, top - bankroll + 1];

  const header = `\\mathbb{E}[G_{${n}}] = (2p - 1)\\,\\mathbb{E}[\\text{apostado}] = (${formatNumber(2 * p - 1, 3)})(${formatNumber(meanWagered, 1)}) = ${formatNumber(expectedGain, 2)}, \\qquad \\bar{G}_{${n}} = ${formatNumber(meanGain, 2)}`;
  const description =
    `${count} jugadores aplican la estrategia de doblar la apuesta con capital ${bankroll}, apuesta base ${baseBet}` +
    `${limite > 0 ? ` y límite de mesa ${limite}` : ' y sin límite de mesa'}, con probabilidad de ganar ${formatNumber(p, 3)}. ` +
    `En la ronda ${n}, ${winners.length} van ganando y ${losers.length} van perdiendo; la ganancia media es ${formatNumber(meanGain, 2)} ` +
    `y ${ruined} se quedaron sin dinero.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: parameters.values as Record<string, unknown> }}
      readouts={[
        { label: 'Ronda n', value: String(n) },
        {
          label: 'Van ganando',
          value: `${winners.length} de ${count}`,
          color: DATA_COLORS.positive,
        },
        { label: 'Ganancia media de quienes ganan', value: formatNumber(average(winners), 2) },
        {
          label: 'Pérdida media de quienes pierden',
          value: formatNumber(average(losers), 2),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Ganancia media simulada',
          value: formatNumber(meanGain, 2),
          color: DATA_COLORS.highlight,
        },
        { label: 'Ganancia esperada (2p − 1) E[apostado]', value: formatNumber(expectedGain, 2) },
        { label: 'Sin dinero', value: String(ruined) },
        { label: 'Mayor apuesta hecha', value: formatNumber(largest, 0) },
      ]}
      legend={[
        { label: 'Capital por arriba de C₀', color: DATA_COLORS.positive, shape: 'line' },
        { label: 'Capital por debajo de C₀', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Capital inicial C₀', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Ganancia media', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Capital de cada jugador</p>
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        colors={colors}
        horizon={rounds}
        yDomain={yDomain}
        references={references}
        label={description}
        xLabel="ronda n"
        aspect={0.45}
      />
      <p className={styles.panelTitle}>Ganancias Gₙ = Cₙ − C₀ en la ronda {n}</p>
      <SliceHistogram
        values={gains}
        domain={histogramDomain}
        markers={[
          { value: 0, color: DATA_COLORS.secondary, dashed: true },
          { value: meanGain, color: DATA_COLORS.highlight },
        ]}
        label={`Histograma de las ganancias. ${description}`}
        axisLabel="ganancia"
        aspect={0.28}
      />
    </VizFrame>
  );
}
