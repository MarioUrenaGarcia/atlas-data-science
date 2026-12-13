import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  countUpTo,
  interarrivalLaw,
  renewalArrivals,
  renewalFunction,
  type InterarrivalId,
} from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { LaneTimeline } from './LaneTimeline.tsx';
import { INTERARRIVAL_OPTIONS } from './options.ts';
import styles from './PointProcessTimeline.module.css';
import { useRunClock } from './useRunClock.ts';

interface RenewalViewProps {
  title: string;
  law: InterarrivalId;
  mean: number;
  horizon: number;
  runs: number;
  seed: number;
}

const GRID = 120;
const RENEWAL_STEPS = 1500;
const SHOWN_PREVIOUS = 10;

/**
 * Renewal process with a chosen interarrival law. The left panel follows
 * N(t)/t, which tends to 1/mu (elementary renewal theorem); the right panel
 * averages N(t) over the completed runs and compares it with the renewal
 * function m(t), obtained by solving the renewal equation, and its line
 * t/mu + (sigma^2 - mu^2) / (2 mu^2).
 */
export function RenewalView({
  title,
  law: initialLaw,
  mean: initialMean,
  horizon,
  runs,
  seed: initialSeed,
}: RenewalViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'distribucion',
          label: 'Ley de los tiempos entre renovaciones',
          options: INTERARRIVAL_OPTIONS,
          default: initialLaw,
        },
        {
          type: 'number',
          key: 'media',
          label: 'Media',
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
  const T = horizon;
  const law = useMemo(() => interarrivalLaw(lawId, mu), [lawId, mu]);
  const seed = useSeed(initialSeed);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () => renewalArrivals(() => law.sample(random), T));
  }, [law, T, runs, seed.seed]);
  const clock = useRunClock({
    key: `${lawId}|${mu}|${T}|${runs}|${seed.seed}`,
    runs,
    horizon: T,
    secondsPerRun: 9,
  });
  const arrivals = data[clock.current] ?? [];
  const k = countUpTo(arrivals, clock.t);
  const exactM = useMemo(() => renewalFunction(law.cdf, T, RENEWAL_STEPS), [law, T]);
  const sigma2 = law.variance;
  const intercept = (sigma2 - mu * mu) / (2 * mu * mu);
  const average = useMemo(() => {
    const done = data.slice(0, clock.completed);
    if (done.length === 0) return [];
    return Array.from({ length: GRID + 1 }, (_, i) => {
      const t = (T * i) / GRID;
      return {
        x: t,
        y: done.reduce((total, times) => total + countUpTo(times, t), 0) / done.length,
      };
    });
  }, [data, clock.completed, T]);
  const ratioPath = (times: readonly number[], until: number) => {
    const points: { x: number; y: number }[] = [];
    times.forEach((time, i) => {
      if (time > until) return;
      points.push({ x: time, y: (i + 1) / time });
    });
    if (until > 0) points.push({ x: until, y: countUpTo(times, until) / until });
    return points;
  };
  const previous = data
    .slice(Math.max(0, clock.current - SHOWN_PREVIOUS), clock.current)
    .map((times) => ({ points: ratioPath(times, T), color: DATA_COLORS.neutral, width: 1 }));
  const rateNow = clock.t > 0 ? k / clock.t : 0;
  const header = `\\frac{N(t)}{t} = \\frac{${k}}{${formatNumber(clock.t, 2)}} = ${formatNumber(rateNow, 3)} \\;\\to\\; \\frac{1}{\\mu} = ${formatNumber(1 / mu, 3)}, \\qquad m(t) \\approx \\frac{t}{\\mu} + \\frac{\\sigma^2 - \\mu^2}{2\\mu^2} = \\frac{t}{\\mu} ${intercept < 0 ? '-' : '+'} ${formatNumber(Math.abs(intercept), 3)}`;
  const exactPoints = exactM.map((value, i) => ({ x: (T * i) / RENEWAL_STEPS, y: value }));
  const mT = exactM.at(-1) ?? T / mu;
  const simT = average.at(-1)?.y ?? 0;
  const description =
    `Proceso de renovación con tiempos ${INTERARRIVAL_OPTIONS.find((o) => o.value === lawId)?.label ?? ''} de media ${formatNumber(mu, 1)}. ` +
    `Corrida ${clock.current + 1}: N(t)/t = ${formatNumber(rateNow, 3)} frente a 1/μ = ${formatNumber(1 / mu, 3)}. ` +
    `Promedio de N(T) en ${clock.completed} corridas ${formatNumber(simT, 2)}, función de renovación m(T) = ${formatNumber(mT, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Corrida', value: `${clock.current + 1} de ${runs}` },
        { label: 'N(t)', value: String(k) },
        { label: 'N(t)/t', value: formatNumber(rateNow, 3), color: DATA_COLORS.primary },
        { label: '1/μ', value: formatNumber(1 / mu, 3) },
        { label: 'Coeficiente de variación σ/μ', value: formatNumber(Math.sqrt(sigma2) / mu, 2) },
        { label: 'Promedio simulado de N(T)', value: formatNumber(simT, 2) },
        { label: 'm(T) exacta', value: formatNumber(mT, 2) },
        { label: 'T/μ', value: formatNumber(T / mu, 2) },
      ]}
      legend={[
        { label: 'Renovaciones', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Corrida actual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Corridas anteriores', color: DATA_COLORS.neutral, shape: 'line' },
        { label: '1/μ y recta t/μ', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Promedio de N(t)', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Función de renovación m(t)', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <LaneTimeline
        lanes={[{ label: 'renovaciones', times: arrivals, color: DATA_COLORS.primary }]}
        t={clock.t}
        domain={[0, T]}
        fall={T / 30}
        label={`Renovaciones de la corrida ${clock.current + 1}: ${k} hasta t = ${formatNumber(clock.t, 2)}.`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Tasa empírica N(t)/t</p>
          <SeriesChart
            series={[
              ...previous,
              {
                points: [
                  { x: 0, y: 1 / mu },
                  { x: T, y: 1 / mu },
                ],
                color: DATA_COLORS.highlight,
                dashed: true,
              },
              { points: ratioPath(arrivals, clock.t), color: DATA_COLORS.primary, width: 2.5 },
            ]}
            xDomain={[0, T]}
            yDomain={[0, 3 / mu]}
            xLabel="tiempo t"
            yLabel="N(t)/t"
            aspect={0.62}
            label={`N(t)/t de la corrida actual, ${formatNumber(rateNow, 3)}, frente a 1/μ.`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Función de renovación m(t) = E[N(t)]</p>
          <SeriesChart
            series={[
              {
                points: [
                  { x: 0, y: 0 },
                  { x: T, y: T / mu },
                ],
                color: DATA_COLORS.highlight,
                dashed: true,
              },
              { points: exactPoints, color: DATA_COLORS.tertiary, width: 2 },
              { points: average, color: DATA_COLORS.secondary, width: 2 },
            ]}
            xDomain={[0, T]}
            yDomain={[0, Math.max(T / mu, mT) * 1.08]}
            xLabel="tiempo t"
            yLabel="m(t)"
            aspect={0.62}
            label={`Promedio de N(t) en ${clock.completed} corridas frente a la función de renovación.`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
