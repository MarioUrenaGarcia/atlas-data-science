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
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { ChainDiagram } from '../MarkovAnalysis/ChainDiagram.tsx';
import { GroupedBars } from '../MarkovAnalysis/GroupedBars.tsx';
import styles from './ContinuousMarkovViz.module.css';
import { jumpIndexAt, pathPoints, rateLabel } from './paths.ts';
import type { ModeConfig } from './schema.ts';

const FRAMES = 600;
const FRAMES_PER_SECOND = 40;

interface TrajectoryViewProps {
  config: Omit<ModeConfig<'trayectoria'>, 'modo'>;
  title: string;
  seed: number;
  layout?: 'circle' | 'line';
  /** Formula above the chart; by default the holding law of the current state. */
  header?: (state: number, t: number) => string;
}

/**
 * A continuous-time chain: in each state an exponential clock with rate q_i
 * decides how long the chain stays, and the jump goes to j with probability
 * q_ij / q_i. The path is drawn as a staircase in time and the fraction of
 * time in each state approaches the stationary law pi Q = 0.
 */
export function TrajectoryView({
  config,
  title,
  seed: initialSeed,
  layout = 'circle',
  header,
}: TrajectoryViewProps) {
  const states = config.estados;
  const generator = useMemo(() => generatorFromRates(config.tasas), [config.tasas]);
  const chain = useMemo(() => embeddedChain(generator), [generator]);
  const rates = exitRates(generator);
  const stationary = useMemo(
    () => ctmcStationary(generator) ?? states.map(() => 1 / states.length),
    [generator, states],
  );
  const horizon = config.horizonte ?? 50;
  const start = config.inicial ?? 0;
  const seed = useSeed(initialSeed);
  const jumps = useMemo(
    () => simulateCtmc(generator, start, horizon, new Random(seed.seed)),
    [generator, start, horizon, seed.seed],
  );
  const { shown, playback } = useReveal(FRAMES, FRAMES_PER_SECOND, `${seed.seed}|${horizon}`, 0);
  const t = (horizon * shown) / FRAMES;
  const index = jumpIndexAt(jumps, t);
  const current = jumps[index]?.state ?? start;
  const entered = jumps[index]?.time ?? 0;
  const occupation = occupationTimes(jumps, Math.max(t, 1e-9), states.length).map(
    (value) => value / Math.max(t, 1e-9),
  );
  const visibleJumps = jumps.filter((jump) => jump.time <= t).length - 1;

  const description =
    `Tiempo ${formatNumber(t, 1)}: la cadena está en ${states[current]} desde ${formatNumber(entered, 2)} y ha saltado ${visibleJumps} veces. ` +
    `Fracción de tiempo en cada estado: ${states.map((s, i) => `${s} ${formatNumber(occupation[i] ?? 0, 3)}`).join(', ')}; ` +
    `distribución estacionaria: ${states.map((s, i) => `${s} ${formatNumber(stationary[i] ?? 0, 3)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Tiempo t', value: `${formatNumber(t, 1)} de ${horizon}` },
        { label: 'Estado actual', value: states[current] ?? '', color: seriesColor(current) },
        {
          label: `Tasa de salida de ${states[current]}`,
          value: formatNumber(rates[current] ?? 0, 3),
        },
        { label: 'Saltos', value: String(visibleJumps) },
        { label: 'π (πQ = 0)', value: stationary.map((v) => formatNumber(v, 3)).join(', ') },
      ]}
      legend={[
        { label: 'Fracción de tiempo observada', color: DATA_COLORS.secondary },
        { label: 'Distribución estacionaria', color: DATA_COLORS.text, shape: 'dashed' },
        { label: 'Trayectoria en el tiempo', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={
          header
            ? header(current, t)
            : `X_{${formatNumber(t, 1)}} = \\text{${states[current]}}, \\quad \\text{permanencia} \\sim \\operatorname{Exp}(q_{\\text{${states[current]}}} = ${formatNumber(rates[current] ?? 0, 2)}), \\quad \\text{media } ${formatNumber(1 / Math.max(rates[current] ?? 1, 1e-9), 2)}`
        }
      />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={chain}
          label={`Diagrama con las tasas de transición; la cadena está en ${states[current]}`}
          edgeStyle={rateLabel(generator)}
          layout={layout}
          tokens={[
            {
              current,
              previous: index > 0 ? (jumps[index - 1]?.state ?? null) : null,
              stepCount: index,
            },
          ]}
          tokenDuration={250}
          aspect={0.8}
          minHeight={220}
        />
        <GroupedBars
          groups={states}
          series={[{ values: occupation, color: DATA_COLORS.secondary }]}
          groupReferences={stationary}
          yMax={1}
          label="Fracción del tiempo en cada estado con la distribución estacionaria"
          aspect={0.8}
          minHeight={220}
        />
      </div>
      <p className={styles.panelTitle}>Estado de la cadena a lo largo del tiempo</p>
      <SeriesChart
        series={[
          { points: pathPoints(jumps, t), color: DATA_COLORS.primary, width: 2, step: true },
        ]}
        xDomain={[0, horizon]}
        yDomain={[-0.5, states.length - 0.5]}
        label="Trayectoria de la cadena como escalera en el tiempo"
        xLabel="t"
        yLabel="estado"
        yTickFormat={(v) => (Number.isInteger(v) ? (states[v] ?? '') : '')}
        aspect={0.3}
        minHeight={170}
      />
    </VizFrame>
  );
}
