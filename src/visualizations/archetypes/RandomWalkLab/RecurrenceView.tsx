import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  latticeStep,
  POLYA_RETURN_PROBABILITY,
  returnByTime,
} from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS, SERIES_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart, type Series } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';

const DIMENSIONS = [1, 2, 3] as const;
const FRAMES = 240;
const FRAMES_PER_SECOND = 30;

interface RecurrenceViewProps {
  title: string;
  steps: number;
  walkers: number;
  seed: number;
}

/** First return time to the origin of a walk on Z^d, or -1 if it does not return within `steps`. */
function firstReturn(dimension: number, steps: number, random: Random): number {
  const position = new Int32Array(dimension);
  for (let n = 1; n <= steps; n += 1) {
    const { axis, sign } = latticeStep(dimension, random);
    position[axis] = (position[axis] ?? 0) + sign;
    if (position.every((value) => value === 0)) return n;
  }
  return -1;
}

/**
 * Pólya's theorem made visible: the fraction of walkers that have come back
 * to the origin by time n, in one, two and three dimensions, against the
 * exact probability from the renewal equation. The first two curves keep
 * climbing towards 1 (slowly in the plane), the third levels off near 0.34.
 */
export function RecurrenceView({
  title,
  steps: initialSteps,
  walkers: initialWalkers,
  seed: initialSeed,
}: RecurrenceViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'pasos',
          label: 'Pasos máximos',
          symbol: 'n',
          min: 50,
          max: 4000,
          step: 50,
          default: initialSteps,
        },
        {
          type: 'number',
          key: 'caminantes',
          label: 'Caminantes por dimensión',
          symbol: 'K',
          min: 50,
          max: 1000,
          step: 50,
          default: initialWalkers,
        },
      ]),
    [initialSteps, initialWalkers],
  );
  const parameters = useParameters(definitions);
  const { pasos: steps, caminantes: count } = parameters.values;
  const seed = useSeed(initialSeed);
  const returns = useMemo(() => {
    const random = new Random(seed.seed);
    return DIMENSIONS.map((d) => {
      const times = Array.from({ length: count }, () => firstReturn(d, steps, random));
      return times.filter((t) => t > 0).sort((a, b) => a - b);
    });
  }, [steps, count, seed.seed]);
  const exact = useMemo(() => DIMENSIONS.map((d) => returnByTime(d, steps)), [steps]);
  const { shown: frame, playback } = useReveal(
    FRAMES,
    FRAMES_PER_SECOND,
    `${steps}|${count}|${seed.seed}`,
    1,
  );
  // Time grows geometrically with the frame so the logarithmic axis fills at an even pace.
  const n = Math.max(2, Math.round(steps ** (frame / FRAMES)));
  const fractionBy = (sorted: number[], time: number) => {
    let low = 0;
    let high = sorted.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if ((sorted[mid] ?? 0) <= time) low = mid + 1;
      else high = mid;
    }
    return low / count;
  };
  const grid = useMemo(() => {
    const points: number[] = [];
    for (let k = 0; k <= 160; k += 1) points.push(Math.max(2, Math.round(steps ** (k / 160))));
    return [...new Set(points)];
  }, [steps]);
  const series: Series[] = DIMENSIONS.flatMap((_, i) => {
    const color = SERIES_COLORS[i] ?? DATA_COLORS.primary;
    const sorted = returns[i] ?? [];
    const exactCurve = exact[i] ?? new Float64Array(1);
    return [
      {
        points: grid.map((t) => ({ x: t, y: exactCurve[t - (t % 2)] ?? 0 })),
        color,
        dashed: true,
        width: 1.5,
      },
      {
        points: grid.filter((t) => t <= n).map((t) => ({ x: t, y: fractionBy(sorted, t) })),
        color,
        width: 2.5,
        step: true,
      },
    ];
  });
  const observed = DIMENSIONS.map((_, i) => fractionBy(returns[i] ?? [], n));
  const exactNow = DIMENSIONS.map((_, i) => exact[i]?.[n - (n % 2)] ?? 0);

  const description =
    `Fracción de caminantes que ya regresaron al origen en el paso ${n}: ` +
    DIMENSIONS.map(
      (d, i) =>
        `dimensión ${d}, ${formatNumber(observed[i] ?? 0, 3)} (exacta ${formatNumber(exactNow[i] ?? 0, 3)})`,
    ).join('; ') +
    '. Pólya: el regreso es seguro en 1 y 2 dimensiones y tiene probabilidad 0.34 en 3.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso n', value: `${n} de ${steps}` },
        ...DIMENSIONS.map((d, i) => ({
          label: `Regresaron en dimensión ${d} (exacta)`,
          value: `${formatNumber(observed[i] ?? 0, 3)} (${formatNumber(exactNow[i] ?? 0, 3)})`,
          color: SERIES_COLORS[i],
        })),
        { label: 'Límite en dimensión 3', value: formatNumber(POLYA_RETURN_PROBABILITY[3], 4) },
      ]}
      legend={[
        ...DIMENSIONS.map((d, i) => ({
          label: `Dimensión ${d}, simulada`,
          color: SERIES_COLORS[i] ?? DATA_COLORS.primary,
          shape: 'line' as const,
        })),
        {
          label: 'Probabilidad exacta de haber regresado',
          color: DATA_COLORS.muted,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(\\text{regreso antes de } ${n}) : \\quad d=1:\\ ${formatNumber(exactNow[0] ?? 0, 3)},\\quad d=2:\\ ${formatNumber(exactNow[1] ?? 0, 3)},\\quad d=3:\\ ${formatNumber(exactNow[2] ?? 0, 3)} \\to 0.340`}
      />
      <SeriesChart
        series={series}
        xDomain={[2, steps]}
        yDomain={[0, 1]}
        logX
        label={description}
        xLabel="n (pasos, escala logarítmica)"
        yLabel="fracción que ya regresó"
        aspect={0.6}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <line
              x1={x(2)}
              x2={x(steps)}
              y1={y(POLYA_RETURN_PROBABILITY[3])}
              y2={y(POLYA_RETURN_PROBABILITY[3])}
              stroke={SERIES_COLORS[2]}
              strokeDasharray="2 4"
              strokeWidth={1.5}
            />
            <line
              x1={x(n)}
              x2={x(n)}
              y1={y(0)}
              y2={y(1)}
              stroke={DATA_COLORS.muted}
              strokeDasharray="4 4"
            />
          </g>
        )}
      </SeriesChart>
    </VizFrame>
  );
}
