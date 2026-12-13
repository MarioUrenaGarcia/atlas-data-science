import { useMemo } from 'react';
import { beta } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { standardDeviation } from '../../../lib/stats/index.ts';
import { ensembleMean, polyaLimit, polyaUrnPath } from '../../../lib/stochastic/martingales.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Scene, Urn } from '../../core/illustrations/index.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { MartingaleCanvas } from './MartingaleCanvas.tsx';

/** Balls drawn in each illustrated urn; the real urn is shown at this scale. */
const URN_BALLS = 36;
/** Highlighted urns drawn as illustrations, the same ones colored in the chart. */
const URNS_DRAWN = 3;
const SCENE_WIDTH = 360;
const SCENE_HEIGHT = 96;
/** Tones of the red and blue balls in the illustration. */
const RED_TONE = 1;
const BLUE_TONE = 0;

/** Balls of an urn with the given red share, scaled to URN_BALLS. */
function scaledBalls(share: number): number[] {
  const red = Math.round(share * URN_BALLS);
  return Array.from({ length: URN_BALLS }, (_, index) => (index < red ? RED_TONE : BLUE_TONE));
}
import styles from './MartingaleLab.module.css';
import type { ModeConfig } from './schema.ts';
import { SliceHistogram } from './SliceHistogram.tsx';
import { useReveal } from './useReveal.ts';

interface PolyaViewProps {
  title: string;
  config: ModeConfig<'polya'>;
  seed: number;
}

/**
 * Polya urns: each draw returns the ball with another of the same color. The
 * share of red balls is a bounded martingale, so every urn settles down, but
 * each at its own random limit, distributed as Beta(a, b).
 */
export function PolyaView({ title, config, seed: initialSeed }: PolyaViewProps) {
  const definitions = useMemo(
    () =>
      [
        {
          type: 'number' as const,
          key: 'rojas',
          label: 'Bolas rojas iniciales',
          symbol: 'a',
          min: 1,
          max: 20,
          step: 1,
          default: config.rojas ?? 1,
        },
        {
          type: 'number' as const,
          key: 'azules',
          label: 'Bolas azules iniciales',
          symbol: 'b',
          min: 1,
          max: 20,
          step: 1,
          default: config.azules ?? 1,
        },
        {
          type: 'number' as const,
          key: 'extracciones',
          label: 'Extracciones',
          symbol: 'N',
          min: 10,
          max: 2000,
          step: 10,
          default: config.extracciones ?? 500,
        },
        {
          type: 'number' as const,
          key: 'urnas',
          label: 'Urnas simuladas',
          symbol: 'K',
          min: 10,
          max: 400,
          step: 10,
          default: config.urnas ?? 200,
        },
      ] as const,
    [config.rojas, config.azules, config.extracciones, config.urnas],
  );
  const parameters = useParameters(definitions);
  const { rojas: red, azules: blue, extracciones: draws, urnas: count } = parameters.values;
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => polyaUrnPath(red, blue, draws, random));
  }, [seed.seed, count, red, blue, draws]);
  const average = useMemo(() => ensembleMean(paths, draws + 1), [paths, draws]);
  const { revealed, playback } = useReveal(
    `${seed.seed}|${red}|${blue}|${draws}|${count}`,
    draws + 1,
  );
  const n = revealed - 1;
  const slice = useMemo(() => paths.map((path) => path[n] ?? 0), [paths, n]);
  const limit = polyaLimit(red, blue);
  const law = useMemo(() => beta(limit.a, limit.b), [limit.a, limit.b]);
  const curves = useMemo(
    () => [{ f: (x: number) => law.pdf(x), color: DATA_COLORS.negative }],
    [law],
  );

  const share = paths[0]?.[n] ?? 0;
  const total = red + blue + n;
  const redBalls = Math.round(share * total);
  const target = red / (red + blue);
  const overlays = useMemo(
    () => [{ values: average, color: DATA_COLORS.highlight, width: 3 }],
    [average],
  );
  const references = useMemo(
    () => [{ value: target, color: DATA_COLORS.secondary, dashed: true, label: 'a/(a+b)' }],
    [target],
  );
  const lastStep = paths[0]
    ? Math.abs((paths[0][n] ?? 0) - (paths[0][Math.max(0, n - 1)] ?? 0))
    : 0;

  const header = `R_{${n}} = \\frac{r_{${n}}}{a + b + ${n}} = \\frac{${redBalls}}{${total}} = ${formatNumber(share, 3)}, \\qquad \\bar{R}_{${n}} = ${formatNumber(average[n] ?? 0, 3)} \\approx \\frac{a}{a+b} = ${formatNumber(target, 3)}`;
  const description =
    `${count} urnas de Pólya que empiezan con ${red} rojas y ${blue} azules. Tras ${n} extracciones la primera urna tiene ` +
    `${redBalls} rojas de ${total} (proporción ${formatNumber(share, 3)}); el promedio de las proporciones es ${formatNumber(average[n] ?? 0, 3)} ` +
    `y su desviación estándar ${formatNumber(slice.length > 1 ? standardDeviation(slice) : 0, 3)}. El límite sigue una distribución Beta(${limit.a}, ${limit.b}).`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: parameters.values as Record<string, unknown> }}
      readouts={[
        { label: 'Extracciones n', value: String(n) },
        { label: 'Urna 1: rojas / total', value: `${redBalls} / ${total}` },
        {
          label: 'Urna 1: proporción Rₙ',
          value: formatNumber(share, 3),
          color: DATA_COLORS.primary,
        },
        { label: 'Último cambio |Rₙ − Rₙ₋₁|', value: formatNumber(lastStep, 4) },
        {
          label: 'Promedio de Rₙ',
          value: formatNumber(average[n] ?? 0, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'E[R∞] = a/(a+b)', value: formatNumber(target, 3), color: DATA_COLORS.secondary },
        {
          label: 'Desv. est. de Rₙ / de Beta(a, b)',
          value: `${formatNumber(slice.length > 1 ? standardDeviation(slice) : 0, 3)} / ${formatNumber(Math.sqrt(law.variance), 3)}`,
        },
      ]}
      legend={[
        { label: 'Urnas destacadas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Promedio de las urnas', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Densidad Beta(a, b) del límite', color: DATA_COLORS.negative, shape: 'line' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <Scene
        width={SCENE_WIDTH}
        height={SCENE_HEIGHT}
        label={`Las ${URNS_DRAWN} urnas destacadas en la extracción ${n}, dibujadas con ${URN_BALLS} bolas en la proporción real de rojas.`}
      >
        {paths.slice(0, URNS_DRAWN).map((path, index) => {
          const value = path[n] ?? 0;
          return (
            <Urn
              key={index}
              x={(SCENE_WIDTH / URNS_DRAWN) * (index + 0.5)}
              y={SCENE_HEIGHT - 20}
              balls={scaledBalls(value)}
              label={`urna ${index + 1}: ${Math.round(value * total)} de ${total} rojas`}
            />
          );
        })}
      </Scene>
      <p className={styles.panelTitle}>Proporción de bolas rojas en cada urna</p>
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        horizon={draws}
        yDomain={[0, 1]}
        highlighted={3}
        overlays={overlays}
        references={references}
        label={description}
        xLabel="extracción n"
        aspect={0.45}
      />
      <p className={styles.panelTitle}>
        Proporciones en n = {n} contra la densidad Beta del límite
      </p>
      <SliceHistogram
        values={slice}
        domain={[0, 1]}
        curves={curves}
        markers={[{ value: target, color: DATA_COLORS.secondary, dashed: true }]}
        label={`Histograma de las proporciones. ${description}`}
        axisLabel="proporción de rojas"
        aspect={0.3}
      />
    </VizFrame>
  );
}
