import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { median, standardDeviation } from '../../../lib/stats/index.ts';
import {
  ensembleMean,
  fairGameStep,
  FAIR_GAME_IDS,
  type FairGameId,
} from '../../../lib/stochastic/martingales.ts';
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

const GAME_LABELS: Record<FairGameId, string> = {
  volado: 'Volado: gana o pierde 1',
  dado: 'Dado: gana la cara menos 3.5',
  multiplicativo: 'Multiplicativo: capital por 1.5 o por 0.5',
};

/** Variance of one increment of the additive games. */
const STEP_VARIANCE: Record<FairGameId, number> = { volado: 1, dado: 35 / 12, multiplicativo: 0 };
const SPREAD = 3.2;
/** The multiplicative fortune is drawn up to this multiple of M_0; rare huge values are clipped. */
const MULTIPLICATIVE_TOP = 5;

interface FairGameViewProps {
  title: string;
  config: ModeConfig<'juego-justo'>;
  seed: number;
}

/**
 * Many independent plays of a fair game. Individual fortunes wander away,
 * but their average stays at M_0: the martingale property E[M_{n+1} | F_n] = M_n
 * implies E[M_n] = M_0 for every n.
 */
export function FairGameView({ title, config, seed: initialSeed }: FairGameViewProps) {
  const definitions = useMemo(
    () =>
      [
        {
          type: 'select' as const,
          key: 'juego',
          label: 'Juego',
          options: FAIR_GAME_IDS.map((value) => ({ value, label: GAME_LABELS[value] })),
          default: config.juego ?? 'volado',
        },
        {
          type: 'number' as const,
          key: 'trayectorias',
          label: 'Jugadores',
          symbol: 'K',
          min: 10,
          max: 400,
          step: 10,
          default: config.trayectorias ?? 200,
        },
        {
          type: 'number' as const,
          key: 'pasos',
          label: 'Rondas',
          symbol: 'N',
          min: 10,
          max: 400,
          step: 10,
          default: config.pasos ?? 100,
        },
      ] as const,
    [config.juego, config.trayectorias, config.pasos],
  );
  const parameters = useParameters(definitions);
  const game = parameters.values.juego as FairGameId;
  const count = parameters.values.trayectorias;
  const steps = parameters.values.pasos;
  const multiplicative = game === 'multiplicativo';
  const start = config.inicial ?? (multiplicative ? 1 : 0);
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => {
      const path = new Float64Array(steps + 1);
      path[0] = start;
      for (let n = 1; n <= steps; n += 1) path[n] = fairGameStep(game, path[n - 1] ?? 0, random);
      return path;
    });
  }, [seed.seed, count, steps, game, start]);
  const average = useMemo(() => ensembleMean(paths, steps + 1), [paths, steps]);
  const { revealed, playback } = useReveal(
    `${seed.seed}|${game}|${count}|${steps}|${start}`,
    steps + 1,
  );
  const n = revealed - 1;
  const slice = useMemo(() => paths.map((path) => path[n] ?? 0), [paths, n]);
  const sliceMean = average[n] ?? start;
  const sliceSd = slice.length > 1 ? standardDeviation(slice) : 0;
  const sliceMedian = median(slice);
  const below = slice.filter((value) => value < start).length / Math.max(1, slice.length);

  const spread = SPREAD * Math.sqrt(steps * STEP_VARIANCE[game]);
  const yDomain: [number, number] = multiplicative
    ? [0, MULTIPLICATIVE_TOP * start]
    : [start - spread, start + spread];
  const histogramDomain: [number, number] = multiplicative
    ? [0, (MULTIPLICATIVE_TOP - 1) * start]
    : [start - spread, start + spread];
  const lattice =
    game === 'volado'
      ? { spacing: 2, origin: start + (n % 2) }
      : game === 'dado'
        ? { spacing: 1, origin: start + ((n * 0.5) % 1) }
        : null;

  const overlays = useMemo(
    () => [{ values: average, color: DATA_COLORS.highlight, width: 3 }],
    [average],
  );
  const references = useMemo(
    () => [{ value: start, color: DATA_COLORS.secondary, dashed: true, label: 'M₀' }],
    [start],
  );

  const header = `\\bar{M}_{${n}} = \\frac{1}{${count}}\\sum_{k=1}^{${count}} M_{${n}}^{(k)} = ${formatNumber(sliceMean, 3)} \\approx M_0 = ${formatNumber(start, 2)}`;
  const description =
    `${count} jugadores de un juego justo (${GAME_LABELS[game]}) desde M_0 = ${formatNumber(start, 2)}. ` +
    `En la ronda ${n} el promedio de los capitales es ${formatNumber(sliceMean, 3)}, la mediana ${formatNumber(sliceMedian, 3)} ` +
    `y la desviación estándar ${formatNumber(sliceSd, 3)}; ${formatNumber(below * 100, 1)} % de los jugadores están por debajo de M_0.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: parameters.values as Record<string, unknown> }}
      readouts={[
        { label: 'Ronda n', value: String(n) },
        {
          label: 'Promedio de Mₙ',
          value: formatNumber(sliceMean, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'M₀', value: formatNumber(start, 2), color: DATA_COLORS.secondary },
        { label: 'Mediana de Mₙ', value: formatNumber(sliceMedian, 3) },
        { label: 'Desviación estándar de Mₙ', value: formatNumber(sliceSd, 3) },
        { label: 'Jugadores por debajo de M₀', value: `${formatNumber(below * 100, 1)} %` },
      ]}
      legend={[
        { label: 'Capital de cada jugador', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Tres jugadores destacados', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Promedio del conjunto', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Capital inicial M₀', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Capital Mₙ de cada jugador</p>
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        horizon={steps}
        yDomain={yDomain}
        highlighted={3}
        overlays={overlays}
        references={references}
        label={description}
        xLabel="ronda n"
      />
      <p className={styles.panelTitle}>Distribución de Mₙ en la ronda {n}</p>
      <SliceHistogram
        values={slice}
        domain={histogramDomain}
        lattice={lattice}
        markers={[
          { value: start, color: DATA_COLORS.secondary, dashed: true },
          { value: sliceMean, color: DATA_COLORS.highlight },
        ]}
        label={`Histograma de los capitales en la ronda ${n}. ${description}`}
        axisLabel="capital Mₙ"
      />
    </VizFrame>
  );
}
