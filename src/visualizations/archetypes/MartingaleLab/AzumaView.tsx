import { useMemo } from 'react';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  azumaTwoSided,
  boundedMartingalePath,
  BOUNDED_GAME_IDS,
  empiricalTwoSidedTail,
  type BoundedGameId,
} from '../../../lib/stochastic/martingales.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { MartingaleCanvas } from './MartingaleCanvas.tsx';
import styles from './MartingaleLab.module.css';
import type { ModeConfig } from './schema.ts';
import { useReveal } from './useReveal.ts';

const GAME_LABELS: Record<BoundedGameId, string> = {
  volado: 'Volados de ±1',
  uniforme: 'Incrementos uniformes en [−1, 1]',
  'apuesta-variable': 'Apuesta 1 tras perder y 0.5 tras ganar',
};

const SPREAD = 3.5;
const LEVELS = 60;

interface AzumaViewProps {
  title: string;
  config: ModeConfig<'azuma'>;
  seed: number;
}

/**
 * Martingales whose differences never exceed c_k = 1 in absolute value. The
 * paths outside the band ±t are highlighted, and the empirical tail
 * P(|M_n| >= s) is compared, on a logarithmic scale, with the Azuma-Hoeffding
 * bound 2 exp(-s^2 / (2 sum c_k^2)).
 */
export function AzumaView({ title, config, seed: initialSeed }: AzumaViewProps) {
  const definitions = useMemo(
    () =>
      [
        {
          type: 'select' as const,
          key: 'juego',
          label: 'Martingala',
          options: BOUNDED_GAME_IDS.map((value) => ({ value, label: GAME_LABELS[value] })),
          default: config.juego ?? 'volado',
        },
        {
          type: 'number' as const,
          key: 't',
          label: 'Umbral',
          symbol: 't',
          min: 1,
          max: 60,
          step: 1,
          default: config.t ?? 20,
        },
        {
          type: 'number' as const,
          key: 'pasos',
          label: 'Pasos',
          symbol: 'n',
          min: 10,
          max: 1000,
          step: 10,
          default: config.pasos ?? 100,
        },
        {
          type: 'number' as const,
          key: 'trayectorias',
          label: 'Trayectorias',
          symbol: 'K',
          min: 50,
          max: 1000,
          step: 50,
          default: config.trayectorias ?? 500,
        },
      ] as const,
    [config.juego, config.t, config.pasos, config.trayectorias],
  );
  const parameters = useParameters(definitions);
  const game = parameters.values.juego as BoundedGameId;
  const { t, pasos: steps, trayectorias: count } = parameters.values;
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => boundedMartingalePath(game, steps, random));
  }, [seed.seed, count, steps, game]);
  const { revealed, playback } = useReveal(`${seed.seed}|${game}|${steps}|${count}`, steps + 1);
  const n = revealed - 1;
  const slice = useMemo(() => paths.map((path) => path[n] ?? 0), [paths, n]);
  const empirical = empiricalTwoSidedTail(slice, t);
  const sumSquares = Math.max(1, n);
  const bound = n > 0 ? azumaTwoSided(t, sumSquares) : 1;
  const colors = slice.map((value) => (Math.abs(value) >= t ? DATA_COLORS.highlight : null));

  const spread = Math.max(t + 2, Math.ceil(SPREAD * Math.sqrt(steps)));
  const references = useMemo(
    () => [
      { value: t, color: DATA_COLORS.negative, dashed: true, label: `+t = ${t}` },
      { value: -t, color: DATA_COLORS.negative, dashed: true, label: `−t` },
    ],
    [t],
  );

  const floor = 0.5 / count;
  const series = useMemo(() => {
    const top = spread;
    const levels = Array.from({ length: LEVELS }, (_, k) => ((k + 1) * top) / LEVELS);
    return [
      {
        points: levels.map((level) => ({ x: level, y: n > 0 ? azumaTwoSided(level, n) : 1 })),
        color: DATA_COLORS.negative,
        width: 2.5,
      },
      {
        points: levels
          .map((level) => ({ x: level, y: empiricalTwoSidedTail(slice, level) }))
          .filter((point) => point.y > 0),
        color: DATA_COLORS.highlight,
        dots: true,
      },
    ];
  }, [spread, n, slice]);

  const header = `P(|M_{${n}}| \\ge ${t}) \\approx ${formatProbability(empirical)} \\;\\le\\; 2\\exp\\!\\Big(-\\frac{t^2}{2\\sum_{k=1}^{${n}} c_k^2}\\Big) = 2\\exp\\!\\Big(-\\frac{${t}^2}{2 \\cdot ${sumSquares}}\\Big) = ${formatProbability(bound)}`;
  const description =
    `${count} trayectorias de la martingala "${GAME_LABELS[game]}", con diferencias acotadas por 1. ` +
    `En n = ${n}, ${formatNumber(empirical * 100, 1)} % están fuera de ±${t}; la cota de Azuma-Hoeffding es ${formatProbability(bound)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: parameters.values as Record<string, unknown> }}
      readouts={[
        { label: 'Paso n', value: String(n) },
        { label: 'Suma de c²ₖ', value: String(sumSquares) },
        {
          label: 'Fracción con |Mₙ| ≥ t',
          value: formatProbability(empirical),
          color: DATA_COLORS.highlight,
        },
        { label: 'Cota de Azuma', value: formatProbability(bound), color: DATA_COLORS.negative },
        {
          label: 'Escala √(suma de c²ₖ)',
          value: formatNumber(Math.sqrt(sumSquares), 2),
        },
      ]}
      legend={[
        { label: 'Trayectoria dentro de ±t', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Trayectoria fuera de ±t en n', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Cota de Azuma-Hoeffding', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Cola empírica', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        colors={colors}
        horizon={steps}
        yDomain={[-spread, spread]}
        references={references}
        label={description}
        xLabel="paso n"
        aspect={0.42}
      />
      <p className={styles.panelTitle}>Cola P(|Mₙ| ≥ s) en n = {n}, escala logarítmica</p>
      <SeriesChart
        series={series}
        xDomain={[0, spread]}
        yDomain={[floor, 1]}
        logY
        label={`Cola empírica contra la cota. ${description}`}
        xLabel="umbral s"
        yLabel="probabilidad"
        aspect={0.32}
      >
        {({ x, box }) => (
          <line
            aria-hidden="true"
            x1={x(t)}
            x2={x(t)}
            y1={box.inner.top}
            y2={box.inner.top + box.inner.height}
            stroke={DATA_COLORS.muted}
            strokeDasharray="4 4"
          />
        )}
      </SeriesChart>
    </VizFrame>
  );
}
