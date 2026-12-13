import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  coinDoobPath,
  deckDoobPath,
  ensembleMean,
  shuffledDeck,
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

const DECK_SIZE = 52;
/** Coin strips with more tosses than this are summarized by their counts only. */
const MAX_COINS_SHOWN = 80;

interface DoobViewProps {
  title: string;
  config: ModeConfig<'doob'>;
  seed: number;
}

/**
 * Doob martingale M_n = E[X | F_n]: the best prediction of a quantity X fixed
 * in advance, updated as information is revealed. For the deck, X says
 * whether the last card is red; for the coins, X counts heads in N tosses.
 */
export function DoobView({ title, config, seed: initialSeed }: DoobViewProps) {
  const deck = config.fuente === 'baraja';
  const definitions = useMemo(
    () =>
      deck
        ? ([
            {
              type: 'number' as const,
              key: 'rojas',
              label: 'Cartas rojas en la baraja',
              symbol: 'r₀',
              min: 1,
              max: 51,
              step: 1,
              default: config.rojas ?? 26,
            },
            {
              type: 'number' as const,
              key: 'trayectorias',
              label: 'Barajas simuladas',
              symbol: 'K',
              min: 1,
              max: 200,
              step: 1,
              default: config.trayectorias ?? 40,
            },
          ] as const)
        : ([
            {
              type: 'number' as const,
              key: 'volados',
              label: 'Volados',
              symbol: 'N',
              min: 5,
              max: 200,
              step: 1,
              default: config.volados ?? 40,
            },
            {
              type: 'number' as const,
              key: 'p',
              label: 'Probabilidad de águila',
              symbol: 'p',
              min: 0.05,
              max: 0.95,
              step: 0.05,
              digits: 2,
              default: config.p ?? 0.5,
            },
            {
              type: 'number' as const,
              key: 'trayectorias',
              label: 'Repeticiones simuladas',
              symbol: 'K',
              min: 1,
              max: 200,
              step: 1,
              default: config.trayectorias ?? 40,
            },
          ] as const),
    [deck, config.rojas, config.volados, config.p, config.trayectorias],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const red = values.rojas ?? 26;
  const tosses = values.volados ?? 40;
  const p = values.p ?? 0.5;
  const count = values.trayectorias ?? 40;
  const seed = useSeed(initialSeed);

  const runs = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => {
      if (deck) {
        const cards = shuffledDeck(red, DECK_SIZE, random);
        return { outcomes: cards, path: deckDoobPath(cards) };
      }
      const flips = Array.from({ length: tosses }, () => random.bernoulli(p));
      return { outcomes: flips, path: coinDoobPath(flips, p) };
    });
  }, [seed.seed, count, deck, red, tosses, p]);
  const paths = useMemo(() => runs.map((run) => run.path), [runs]);
  const horizon = deck ? DECK_SIZE - 1 : tosses;
  const average = useMemo(() => ensembleMean(paths, horizon + 1), [paths, horizon]);
  const { revealed, playback } = useReveal(
    `${seed.seed}|${deck}|${red}|${tosses}|${p}|${count}`,
    horizon + 1,
  );
  const n = revealed - 1;
  const finished = n >= horizon;
  const first = runs[0];
  const value = first?.path[n] ?? 0;
  const outcomes = first?.outcomes ?? [];
  const seen = outcomes.slice(0, n);
  const redSeen = seen.filter(Boolean).length;
  const expected = deck ? red / DECK_SIZE : tosses * p;
  const finalValue = first?.path[horizon] ?? 0;
  const slice = useMemo(() => paths.map((path) => path[n] ?? 0), [paths, n]);

  const header = deck
    ? finished
      ? `M_{${n}} = \\mathbb{E}[X \\mid \\mathcal{F}_{${n}}] = \\frac{${red - redSeen}}{${DECK_SIZE - n}} = X = ${formatNumber(finalValue, 0)}`
      : `M_{${n}} = \\mathbb{E}[X \\mid \\mathcal{F}_{${n}}] = \\frac{r_{${n}}}{52 - ${n}} = \\frac{${red - redSeen}}{${DECK_SIZE - n}} = ${formatNumber(value, 3)}`
    : `M_{${n}} = H_{${n}} + (N - ${n})\\,p = ${redSeen} + (${tosses} - ${n})(${formatNumber(p, 2)}) = ${formatNumber(value, 2)}${finished ? ' = X' : ''}`;

  const yDomain: [number, number] = deck
    ? [0, 1]
    : [
        Math.max(0, expected - 3.5 * Math.sqrt(tosses * p * (1 - p)) - 1),
        Math.min(tosses, expected + 3.5 * Math.sqrt(tosses * p * (1 - p)) + 1),
      ];
  const overlays = useMemo(
    () => [{ values: average, color: DATA_COLORS.highlight, width: 2.5, dashed: true }],
    [average],
  );
  const references = useMemo(
    () => [
      {
        value: expected,
        color: DATA_COLORS.secondary,
        dashed: true,
        label: deck ? 'E[X]' : 'E[X] = Np',
      },
    ],
    [expected, deck],
  );

  const description = deck
    ? `Baraja de 52 cartas con ${red} rojas; X vale 1 si la última carta es roja. Después de ver ${n} cartas, las rojas restantes son ` +
      `${red - redSeen} de ${DECK_SIZE - n}, así que la predicción es M_n = ${formatNumber(value, 3)}.` +
      (finished ? ` La última carta es ${finalValue === 1 ? 'roja' : 'negra'}.` : '')
    : `${tosses} volados con probabilidad de águila ${formatNumber(p, 2)}; X es el número total de águilas. ` +
      `Tras ${n} volados hay ${redSeen} águilas y la predicción es M_n = ${formatNumber(value, 2)}.` +
      (finished ? ` Al final X = ${formatNumber(finalValue, 0)}.` : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: deck ? 'Cartas vistas n' : 'Volados vistos n', value: String(n) },
        {
          label: 'Predicción Mₙ = E[X | Fₙ]',
          value: formatNumber(value, 3),
          color: DATA_COLORS.primary,
        },
        deck
          ? {
              label: 'Rojas que faltan / cartas que faltan',
              value: `${red - redSeen} / ${DECK_SIZE - n}`,
            }
          : { label: 'Águilas observadas Hₙ', value: String(redSeen) },
        { label: 'E[X]', value: formatNumber(expected, 3), color: DATA_COLORS.secondary },
        {
          label: 'Promedio de Mₙ en las repeticiones',
          value: formatNumber(average[n] ?? 0, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Valor de X', value: finished ? formatNumber(finalValue, 0) : 'oculto' },
      ]}
      legend={[
        {
          label: 'Predicción en la repetición mostrada',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Otras repeticiones', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Promedio de las predicciones', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'E[X]', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      {(deck || tosses <= MAX_COINS_SHOWN) && (
        <div className={styles.strip} aria-hidden="true">
          {outcomes.map((outcome, index) => {
            const shown = index < n;
            const current = index === n - 1;
            if (deck) {
              const kind = shown ? (outcome ? styles.cardRed : styles.cardBlack) : '';
              return (
                <span
                  key={index}
                  className={`${styles.card} ${kind} ${current ? styles.current : ''}`}
                />
              );
            }
            const kind = shown ? (outcome ? styles.coinHead : styles.coinTail) : '';
            return (
              <span
                key={index}
                className={`${styles.coin} ${kind} ${current ? styles.current : ''}`}
              >
                {shown ? (outcome ? 'A' : 'S') : ''}
              </span>
            );
          })}
        </div>
      )}
      <p className={styles.caption}>
        {deck
          ? 'Cartas reveladas de izquierda a derecha: rojas, negras y, en gris, las que siguen ocultas.'
          : 'Volados revelados: A es águila y S es sol; los grises aún no se lanzan.'}
      </p>
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        horizon={horizon}
        yDomain={yDomain}
        highlighted={1}
        overlays={overlays}
        references={references}
        label={description}
        xLabel={deck ? 'cartas vistas n' : 'volados vistos n'}
        aspect={0.45}
      />
      <p className={styles.panelTitle}>Predicciones Mₙ de todas las repeticiones en n = {n}</p>
      <SliceHistogram
        values={slice}
        domain={deck ? [0, 1] : yDomain}
        lattice={deck ? null : { spacing: 1, origin: (horizon - n) * p }}
        markers={[{ value: expected, color: DATA_COLORS.secondary, dashed: true }]}
        label={`Histograma de las predicciones en n = ${n}`}
        axisLabel="predicción Mₙ"
        aspect={0.28}
      />
    </VizFrame>
  );
}
