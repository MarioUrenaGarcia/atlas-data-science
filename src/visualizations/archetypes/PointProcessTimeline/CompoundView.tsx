import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  compoundPoissonMoments,
  countUpTo,
  jumpLaw,
  poissonArrivals,
  type JumpId,
} from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { LaneTimeline } from './LaneTimeline.tsx';
import styles from './PointProcessTimeline.module.css';
import { useRunClock } from './useRunClock.ts';

interface CompoundViewProps {
  title: string;
  rate: number;
  jump: JumpId;
  mean: number;
  horizon: number;
  runs: number;
  seed: number;
}

const JUMP_OPTIONS = [
  { value: 'exponencial', label: 'Exponencial' },
  { value: 'constante', label: 'Constante' },
  { value: 'uniforme', label: 'Uniforme en [0, 2m]' },
  { value: 'normal', label: 'Normal (admite negativos)' },
] as const;
const SHOWN_PREVIOUS = 10;
const BINS = 36;

interface Run {
  times: number[];
  jumps: number[];
}

function pathPoints(run: Run, t: number): { x: number; y: number }[] {
  const points = [{ x: 0, y: 0 }];
  let total = 0;
  run.times.forEach((time, i) => {
    if (time > t) return;
    total += run.jumps[i] ?? 0;
    points.push({ x: time, y: total });
  });
  points.push({ x: t, y: total });
  return points;
}

/**
 * Compound Poisson process: each arrival brings a random jump Y_i and the
 * path S(t) adds them. The histogram of S(T) over many runs is compared with
 * the exact mean lambda T E[Y] and variance lambda T E[Y^2] through a normal
 * curve with those moments.
 */
export function CompoundView({
  title,
  rate,
  jump: initialJump,
  mean: initialMean,
  horizon,
  runs,
  seed: initialSeed,
}: CompoundViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'tasa',
          label: 'Tasa de llegadas',
          symbol: 'λ',
          min: 0.2,
          max: 5,
          step: 0.1,
          digits: 1,
          default: rate,
        },
        {
          type: 'select',
          key: 'salto',
          label: 'Ley del tamaño de salto',
          options: JUMP_OPTIONS,
          default: initialJump,
        },
        {
          type: 'number',
          key: 'media',
          label: 'Media del salto',
          symbol: 'E[Y]',
          min: -5,
          max: 10,
          step: 0.5,
          digits: 1,
          default: initialMean,
        },
      ]),
    [rate, initialJump, initialMean],
  );
  const parameters = useParameters(definitions);
  const lambda = parameters.values.tasa;
  const jumpId = parameters.values.salto as JumpId;
  const rawMean = parameters.values.media;
  // Only the normal law admits negative means; a zero mean would collapse the other laws.
  const m =
    jumpId === 'normal' ? (rawMean === 0 ? 0.5 : rawMean) : Math.max(0.5, Math.abs(rawMean));
  const law = useMemo(() => jumpLaw(jumpId, m), [jumpId, m]);
  const T = horizon;
  const seed = useSeed(initialSeed);
  const data = useMemo<Run[]>(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () => {
      const times = poissonArrivals(lambda, T, random);
      return { times, jumps: times.map(() => law.sample(random)) };
    });
  }, [lambda, law, T, runs, seed.seed]);
  const clock = useRunClock({
    key: `${lambda}|${jumpId}|${m}|${T}|${runs}|${seed.seed}`,
    runs,
    horizon: T,
    secondsPerRun: 7,
  });
  const run = data[clock.current] ?? { times: [], jumps: [] };
  const k = countUpTo(run.times, clock.t);
  const current = run.jumps.slice(0, k).reduce((t, v) => t + v, 0);
  const exact = compoundPoissonMoments(lambda, T, law.mean, law.variance + law.mean ** 2);
  const finals = useMemo(
    () => data.slice(0, clock.completed).map((r) => r.jumps.reduce((t, v) => t + v, 0)),
    [data, clock.completed],
  );
  const simMean = finals.length > 0 ? finals.reduce((t, v) => t + v, 0) / finals.length : 0;
  const simVar =
    finals.length > 1
      ? finals.reduce((t, v) => t + (v - simMean) ** 2, 0) / (finals.length - 1)
      : 0;
  const sd = Math.sqrt(exact.variance);
  const lo = Math.min(0, exact.mean - 4 * sd);
  const hi = Math.max(exact.mean + 4 * sd, 1);
  const width = (hi - lo) / BINS;
  const density = useMemo(
    () => binValues(finals, { start: lo, width, count: BINS }),
    [finals, lo, width],
  );
  const curves = useMemo(
    () => [{ f: normal(exact.mean, sd).pdf, color: DATA_COLORS.tertiary, dashed: true }],
    [exact.mean, sd],
  );
  const yAll = data.slice(0, Math.max(1, clock.completed + 1)).flatMap((r) => {
    let total = 0;
    return r.jumps.map((y) => (total += y));
  });
  const yLo = Math.min(0, ...yAll, exact.mean - 3 * sd);
  const yHi = Math.max(1, ...yAll, exact.mean + 3 * sd);
  const shownJumps = run.jumps.slice(Math.max(0, k - 3), k);
  const header =
    k === 0
      ? `S(${formatNumber(clock.t, 2)}) = 0, \\qquad \\mathbb{E}[S(t)] = \\lambda t\\,\\mathbb{E}[Y] = ${formatNumber(lambda * clock.t * law.mean, 2)}`
      : `S(${formatNumber(clock.t, 2)}) = \\sum_{i=1}^{${k}} Y_i = ${k > 3 ? `\\cdots + ` : ''}${shownJumps
          .map((y) => formatNumber(y, 2))
          .join(' + ')
          .replace(
            /\+ -/g,
            '- ',
          )} = ${formatNumber(current, 2)}, \\qquad \\mathbb{E}[S(t)] = \\lambda t\\,\\mathbb{E}[Y] = ${formatNumber(lambda * clock.t * law.mean, 2)}`;
  const radii = run.jumps.map((y) =>
    Math.min(
      9,
      2.5 + (5 * Math.abs(y)) / Math.max(1e-9, Math.abs(law.mean) + Math.sqrt(law.variance)),
    ),
  );
  const colors = run.jumps.map((y) => (y >= 0 ? DATA_COLORS.primary : DATA_COLORS.negative));
  const previous = data
    .slice(Math.max(0, clock.current - SHOWN_PREVIOUS), clock.current)
    .map((r) => ({ points: pathPoints(r, T), color: DATA_COLORS.neutral, width: 1, step: true }));
  const description =
    `Proceso de Poisson compuesto con tasa ${formatNumber(lambda, 1)} y saltos ${JUMP_OPTIONS.find((o) => o.value === jumpId)?.label ?? ''} de media ${formatNumber(m, 1)}. ` +
    `Corrida ${clock.current + 1}: ${k} saltos, S(t) = ${formatNumber(current, 2)}. ` +
    `En ${clock.completed} corridas, media de S(T) ${formatNumber(simMean, 2)} (exacta ${formatNumber(exact.mean, 2)}) y varianza ${formatNumber(simVar, 2)} (exacta ${formatNumber(exact.variance, 2)}).`;

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Corrida', value: `${clock.current + 1} de ${runs}` },
        { label: 'N(t)', value: String(k) },
        { label: 'S(t)', value: formatNumber(current, 2), color: DATA_COLORS.primary },
        { label: 'Media simulada de S(T)', value: formatNumber(simMean, 2) },
        { label: 'λT E[Y]', value: formatNumber(exact.mean, 2) },
        { label: 'Varianza simulada de S(T)', value: formatNumber(simVar, 2) },
        { label: 'λT E[Y²]', value: formatNumber(exact.variance, 2) },
      ]}
      legend={[
        { label: 'Salto positivo', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Salto negativo', color: DATA_COLORS.negative, shape: 'circle' },
        { label: 'Recta λt E[Y]', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Corridas anteriores', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Normal con la media y varianza exactas',
          color: DATA_COLORS.tertiary,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <LaneTimeline
        lanes={[
          {
            label: 'llegadas (tamaño = |Y|)',
            times: run.times,
            color: DATA_COLORS.primary,
            colors,
            radii,
          },
        ]}
        t={clock.t}
        domain={[0, T]}
        fall={T / 30}
        label={`Llegadas de la corrida ${clock.current + 1}; el tamaño de cada marca indica el tamaño del salto.`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Trayectoria S(t)</p>
          <SeriesChart
            series={[
              ...previous,
              {
                points: [
                  { x: 0, y: 0 },
                  { x: T, y: exact.mean },
                ],
                color: DATA_COLORS.highlight,
                dashed: true,
              },
              {
                points: pathPoints(run, clock.t),
                color: DATA_COLORS.primary,
                width: 2.5,
                step: true,
              },
            ]}
            xDomain={[0, T]}
            yDomain={[yLo, yHi]}
            xLabel="tiempo t"
            yLabel="S(t)"
            aspect={0.62}
            label={`Trayectoria del proceso compuesto, S(t) = ${formatNumber(current, 2)}.`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>S(T) en {clock.completed} corridas</p>
          <DensityHistogram
            start={lo}
            width={width}
            densities={density}
            curves={curves}
            domain={[lo, hi]}
            minTop={0.4 / Math.max(1, sd)}
            aspect={0.62}
            axisLabel="S(T)"
            label={`Histograma de S(T) frente a la normal con media ${formatNumber(exact.mean, 2)} y varianza ${formatNumber(exact.variance, 2)}.`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
