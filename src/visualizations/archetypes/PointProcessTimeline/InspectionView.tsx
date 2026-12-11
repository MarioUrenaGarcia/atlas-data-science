import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  countUpTo,
  coveringIntervals,
  interarrivalLaw,
  lengthBiasedMean,
  renewalArrivals,
  type InterarrivalId,
} from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LaneTimeline } from './LaneTimeline.tsx';
import { INTERARRIVAL_OPTIONS } from './options.ts';
import styles from './PointProcessTimeline.module.css';
import { useRunClock } from './useRunClock.ts';

interface InspectionViewProps {
  title: string;
  law: InterarrivalId;
  mean: number;
  inspections: number;
  seed: number;
}

const WINDOWS = 20;
/** Buses expected in one window of the time line. */
const BUSES_PER_WINDOW = 10;
const BINS = 30;

/**
 * Buses arrive as a renewal process and passengers arrive at uniformly
 * random times. Each passenger falls in one interval between buses; long
 * intervals catch more passengers, so the intervals seen by passengers have
 * the length-biased density x f(x) / mu and mean E[X^2] / E[X] >= mu.
 */
export function InspectionView({
  title,
  law: initialLaw,
  mean: initialMean,
  inspections,
  seed: initialSeed,
}: InspectionViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'distribucion',
          label: 'Ley de los intervalos entre autobuses',
          options: INTERARRIVAL_OPTIONS,
          default: initialLaw,
        },
        {
          type: 'number',
          key: 'media',
          label: 'Intervalo medio',
          symbol: 'μ',
          min: 0.2,
          max: 5,
          step: 0.1,
          digits: 1,
          default: initialMean,
        },
      ]),
    [initialLaw, initialMean],
  );
  const parameters = useParameters(definitions);
  const lawId = parameters.values.distribucion as InterarrivalId;
  const mu = parameters.values.media;
  const law = useMemo(() => interarrivalLaw(lawId, mu), [lawId, mu]);
  const window = BUSES_PER_WINDOW * mu;
  const H = WINDOWS * window;
  const seed = useSeed(initialSeed);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    // Extra buses after H so that every passenger has a closing bus.
    const buses = renewalArrivals(() => law.sample(random), H + 40 * mu);
    const passengers = Array.from({ length: inspections }, () => random.uniform(mu, H)).sort(
      (a, b) => a - b,
    );
    const intervals = coveringIntervals(buses, passengers);
    return { buses, passengers, intervals };
  }, [law, H, mu, inspections, seed.seed]);
  const clock = useRunClock({
    key: `${lawId}|${mu}|${inspections}|${seed.seed}`,
    runs: WINDOWS,
    horizon: window,
    secondsPerRun: 9,
    fastSecondsPerRun: 0.3,
  });
  const start = clock.current * window;
  const now = start + clock.t;
  const busesSoFar = countUpTo(data.buses, now);
  const gaps = useMemo(
    () =>
      data.buses
        .slice(0, busesSoFar)
        .map((t, i) => t - (i === 0 ? 0 : (data.buses[i - 1] ?? 0)))
        .slice(1),
    [data.buses, busesSoFar],
  );
  const seen = useMemo(() => {
    const lengths: number[] = [];
    const waits: number[] = [];
    data.passengers.forEach((time, i) => {
      const interval = data.intervals[i];
      if (!interval || interval.end > now) return;
      lengths.push(interval.end - interval.start);
      waits.push(interval.end - time);
    });
    return { lengths, waits };
  }, [data, now]);
  const average = (values: readonly number[]) =>
    values.length > 0 ? values.reduce((t, v) => t + v, 0) / values.length : 0;
  const biased = lengthBiasedMean(mu, law.variance);
  const hi = Math.min(law.quantile(0.995), 10 * mu) * 1.15;
  const width = hi / BINS;
  const gapDensity = useMemo(
    () => binValues(gaps, { start: 0, width, count: BINS }),
    [gaps, width],
  );
  const seenDensity = useMemo(
    () => binValues(seen.lengths, { start: 0, width, count: BINS }),
    [seen.lengths, width],
  );
  const curves = useMemo(
    () => [
      { f: law.pdf, color: DATA_COLORS.tertiary, dashed: true },
      { f: (x: number) => (x * law.pdf(x)) / mu, color: DATA_COLORS.highlight },
    ],
    [law, mu],
  );
  const lastIndex = seen.lengths.length - 1;
  const header =
    lastIndex < 0
      ? `\\mathbb{E}[L] = \\frac{\\mathbb{E}[X^2]}{\\mathbb{E}[X]} = \\mu + \\frac{\\sigma^2}{\\mu} = ${formatNumber(biased, 3)} \\;\\ge\\; \\mu = ${formatNumber(mu, 2)}`
      : `L_{${lastIndex + 1}} = ${formatNumber(seen.lengths[lastIndex] ?? 0, 3)}, \\quad \\bar{L} = ${formatNumber(average(seen.lengths), 3)} \\;\\to\\; \\frac{\\mathbb{E}[X^2]}{\\mathbb{E}[X]} = \\mu + \\frac{\\sigma^2}{\\mu} = ${formatNumber(biased, 3)}`;
  const description =
    `Autobuses con intervalos ${INTERARRIVAL_OPTIONS.find((o) => o.value === lawId)?.label ?? ''} de media ${formatNumber(mu, 1)}. ` +
    `Intervalo medio entre autobuses ${formatNumber(average(gaps), 3)}; intervalo medio que contiene a un pasajero ${formatNumber(average(seen.lengths), 3)} ` +
    `frente a E[X²]/E[X] = ${formatNumber(biased, 3)}. Espera media ${formatNumber(average(seen.waits), 3)} frente a ${formatNumber(biased / 2, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Pasajeros con autobús', value: String(seen.lengths.length) },
        {
          label: 'Intervalo medio entre autobuses',
          value: formatNumber(average(gaps), 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'μ', value: formatNumber(mu, 3) },
        {
          label: 'Intervalo medio visto por pasajeros',
          value: formatNumber(average(seen.lengths), 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'E[X²]/E[X]', value: formatNumber(biased, 3) },
        { label: 'Espera media de los pasajeros', value: formatNumber(average(seen.waits), 3) },
        { label: 'E[X²]/(2E[X])', value: formatNumber(biased / 2, 3) },
      ]}
      legend={[
        { label: 'Autobús', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Pasajero e intervalo que lo contiene', color: DATA_COLORS.highlight },
        { label: 'Densidad f(x)', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Densidad sesgada x f(x)/μ', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <LaneTimeline
        lanes={[{ label: 'autobuses', times: data.buses, color: DATA_COLORS.primary }]}
        t={now}
        domain={[start, start + window]}
        fall={window / 40}
        laneHeight={80}
        label={`Ventana de ${formatNumber(start, 1)} a ${formatNumber(start + window, 1)}: autobuses y pasajeros, con el intervalo que contiene a cada pasajero.`}
        under={({ x, laneY }) => {
          const y = laneY(0);
          return (
            <g aria-hidden="true">
              {data.passengers.map((time, i) => {
                if (time > now || time < start || time > start + window) return null;
                const interval = data.intervals[i];
                if (!interval) return null;
                const closed = interval.end <= now;
                const left = x(Math.max(start, interval.start));
                const right = x(Math.min(now, interval.end));
                const level = y + 14 + (i % 3) * 6;
                return (
                  <g key={i}>
                    <line
                      x1={left}
                      x2={right}
                      y1={level}
                      y2={level}
                      stroke={DATA_COLORS.highlight}
                      strokeWidth={closed ? 3 : 1.5}
                      strokeOpacity={closed ? 0.8 : 0.5}
                    />
                    <path d={`M${x(time)},${y - 4} l-4,-9 l8,0 z`} fill={DATA_COLORS.highlight} />
                  </g>
                );
              })}
            </g>
          );
        }}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Intervalos entre autobuses</p>
          <DensityHistogram
            start={0}
            width={width}
            densities={gapDensity}
            curves={curves.slice(0, 1)}
            domain={[0, hi]}
            minTop={1 / mu}
            aspect={0.62}
            axisLabel="x"
            label={`Histograma de ${gaps.length} intervalos entre autobuses con la densidad f.`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Intervalo que contiene a un pasajero</p>
          <DensityHistogram
            start={0}
            width={width}
            densities={seenDensity}
            curves={curves}
            domain={[0, hi]}
            minTop={1 / mu}
            aspect={0.62}
            axisLabel="L"
            label={`Histograma de ${seen.lengths.length} intervalos vistos por pasajeros con la densidad sesgada por tamaño.`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
