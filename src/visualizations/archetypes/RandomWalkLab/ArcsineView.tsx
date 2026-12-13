import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  arcsineCdf,
  discreteArcsinePmf,
  lastZero,
  simulateWalk,
  timePositive,
} from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import { ProcessCanvas, type ProcessInterval } from '../../shared/ProcessCanvas.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import styles from './RandomWalkLab.module.css';

const SWEEP_SECONDS = 12;
/** Bars are merged until there are at most this many, so long walks stay legible. */
const MAX_BARS = 50;

type ArcsineStatistic = 'tiempo-positivo' | 'ultimo-cero';

interface ArcsineViewProps {
  title: string;
  steps: number;
  walks: number;
  statistic: ArcsineStatistic;
  seed: number;
}

function positiveIntervals(path: Int32Array): ProcessInterval[] {
  const intervals: ProcessInterval[] = [];
  let start = -1;
  for (let i = 1; i < path.length; i += 1) {
    const positive = (path[i - 1] ?? 0) + (path[i] ?? 0) > 0;
    if (positive && start < 0) start = i - 1;
    if (!positive && start >= 0) {
      intervals.push({ from: start, to: i - 1, color: DATA_COLORS.secondary });
      start = -1;
    }
  }
  if (start >= 0)
    intervals.push({ from: start, to: path.length - 1, color: DATA_COLORS.secondary });
  return intervals;
}

/**
 * The arcsine law: in a fair game of 2n tosses, the fraction of time one
 * player is ahead is most likely close to 0 or 1, not to 1/2. Walks are
 * generated one after another; the current one shows its time above zero
 * shaded, and the histogram of the fractions approaches the U-shaped
 * discrete arcsine law u_{2k} u_{2n-2k}.
 */
export function ArcsineView({
  title,
  steps: initialSteps,
  walks: initialWalks,
  statistic: initialStatistic,
  seed: initialSeed,
}: ArcsineViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'estadistico',
          label: 'Estadístico',
          options: [
            { value: 'tiempo-positivo', label: 'Fracción del tiempo arriba de 0' },
            { value: 'ultimo-cero', label: 'Instante de la última visita a 0' },
          ],
          default: initialStatistic,
        },
        {
          type: 'number',
          key: 'pasos',
          label: 'Pasos por caminata',
          symbol: '2n',
          min: 10,
          max: 1000,
          step: 2,
          default: initialSteps,
        },
        {
          type: 'number',
          key: 'caminatas',
          label: 'Caminatas',
          symbol: 'K',
          min: 50,
          max: 5000,
          step: 50,
          default: initialWalks,
        },
      ]),
    [initialSteps, initialWalks, initialStatistic],
  );
  const parameters = useParameters(definitions);
  const { estadistico, pasos: steps, caminatas: count } = parameters.values;
  const statistic = estadistico as ArcsineStatistic;
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateWalk(steps, 0.5, random));
  }, [steps, count, seed.seed]);
  const values = useMemo(
    () =>
      paths.map((path) => (statistic === 'tiempo-positivo' ? timePositive(path) : lastZero(path))),
    [paths, statistic],
  );
  const { shown, playback } = useReveal(
    count,
    count / SWEEP_SECONDS,
    `${steps}|${count}|${seed.seed}`,
    1,
  );
  const half = steps / 2;
  const pmf = useMemo(() => discreteArcsinePmf(half), [half]);
  const group = Math.max(1, Math.ceil((half + 1) / MAX_BARS));
  const groups = Math.ceil((half + 1) / group);
  const counts = new Array<number>(groups).fill(0);
  for (const value of values.slice(0, shown)) {
    const k = Math.round(value / 2);
    counts[Math.floor(k / group)] = (counts[Math.floor(k / group)] ?? 0) + 1;
  }
  const bars = counts.map((c, g) => {
    let exact = 0;
    for (let k = g * group; k < Math.min(half + 1, (g + 1) * group); k += 1) exact += pmf[k] ?? 0;
    return { x: ((g * group + (group - 1) / 2) * 2) / steps, value: c / shown, exact };
  });
  const current = paths[shown - 1] ?? new Int32Array(1);
  const currentValue = values[shown - 1] ?? 0;
  const fractions = values.slice(0, shown).map((v) => v / steps);
  const extreme = fractions.filter((f) => f <= 0.1 || f >= 0.9).length / Math.max(1, shown);
  const middle = fractions.filter((f) => f >= 0.4 && f <= 0.6).length / Math.max(1, shown);
  const times = useMemo(() => Float64Array.from({ length: steps + 1 }, (_, i) => i), [steps]);
  const reach = Math.max(4, ...current.map((v) => Math.abs(v))) + 1;
  const statisticLabel =
    statistic === 'tiempo-positivo'
      ? 'fracción del tiempo arriba de 0'
      : 'instante de la última visita a 0, dividido entre 2n';

  const description =
    `${shown} de ${count} caminatas de ${steps} pasos. La última pasó ${formatNumber(currentValue / steps, 2)} del tiempo ${statistic === 'tiempo-positivo' ? 'arriba de 0' : 'antes de su última visita a 0'}. ` +
    `Fracción de caminatas en los extremos (menos de 0.1 o más de 0.9): ${formatNumber(extreme, 3)}; cerca de la mitad (0.4 a 0.6): ${formatNumber(middle, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Caminatas', value: `${shown} de ${count}` },
        {
          label: 'Valor de la última caminata',
          value: formatNumber(currentValue / steps, 3),
          color: DATA_COLORS.primary,
        },
        {
          label: 'En los extremos, observado',
          value: formatNumber(extreme, 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'En los extremos, ley del arcoseno', value: formatNumber(2 * arcsineCdf(0.1), 3) },
        { label: 'Entre 0.4 y 0.6, observado', value: formatNumber(middle, 3) },
        {
          label: 'Entre 0.4 y 0.6, ley del arcoseno',
          value: formatNumber(arcsineCdf(0.6) - arcsineCdf(0.4), 3),
        },
      ]}
      legend={[
        { label: 'Caminata actual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Tramos arriba de 0', color: DATA_COLORS.secondary },
        { label: 'Probabilidad exacta', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P\\left(\\tfrac{\\text{${statistic === 'tiempo-positivo' ? 'tiempo arriba' : 'último cero'}}}{2n} \\le x\\right) \\approx \\tfrac{2}{\\pi}\\arcsin\\sqrt{x}, \\qquad \\text{última caminata: } ${formatNumber(currentValue / steps, 3)}`}
      />
      <ProcessCanvas
        times={times}
        paths={[current]}
        revealed={steps + 1}
        yDomain={[-reach, reach]}
        label={`Caminata número ${shown} con sus tramos arriba de 0 sombreados`}
        xLabel="paso"
        highlightColors={[DATA_COLORS.primary]}
        intervals={
          statistic === 'tiempo-positivo'
            ? positiveIntervals(current)
            : [{ from: 0, to: currentValue, color: DATA_COLORS.secondary }]
        }
        levels={[{ y: 0, color: DATA_COLORS.muted }]}
        aspect={0.32}
        maxHeight={260}
      />
      <p className={styles.panelTitle}>Distribución de la {statisticLabel}</p>
      <DiscreteBars
        bars={bars}
        domain={[0, 1]}
        barWidth={(2 * group) / steps}
        label={`Histograma de la ${statisticLabel} sobre ${shown} caminatas, con la ley exacta del arcoseno`}
        xLabel={statisticLabel}
        aspect={0.36}
        minTop={0.05}
      />
    </VizFrame>
  );
}
