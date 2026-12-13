import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  countUpTo,
  hawkesBranchingRatio,
  hawkesIntensity,
  hawkesStationaryRate,
  simulateHawkes,
} from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { LaneTimeline } from './LaneTimeline.tsx';
import styles from './PointProcessTimeline.module.css';
import { staircase } from './staircase.ts';
import { useRunClock } from './useRunClock.ts';

interface HawkesViewProps {
  title: string;
  base: number;
  alpha: number;
  beta: number;
  horizon: number;
  seed: number;
}

const GRID = 800;
const MAX_EVENTS = 3000;
/** Windows used for the index of dispersion of the counts. */
const COUNT_WINDOWS = 40;

/**
 * Self-exciting process: every event raises the intensity by alpha, and the
 * excess decays at rate beta. Baseline events (immigrants) and triggered
 * events (offspring) are colored apart, with arcs from each offspring to the
 * event that triggered it. The count grows at mu / (1 - alpha / beta) instead
 * of mu, and counts in windows are overdispersed.
 */
export function HawkesView({
  title,
  base,
  alpha: initialAlpha,
  beta: initialBeta,
  horizon,
  seed: initialSeed,
}: HawkesViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'base',
          label: 'Tasa base',
          symbol: 'μ',
          min: 0.1,
          max: 3,
          step: 0.1,
          digits: 1,
          default: base,
        },
        {
          type: 'number',
          key: 'alfa',
          label: 'Salto de la intensidad',
          symbol: 'α',
          min: 0,
          max: 4,
          step: 0.1,
          digits: 1,
          default: initialAlpha,
        },
        {
          type: 'number',
          key: 'beta',
          label: 'Tasa de decaimiento',
          symbol: 'β',
          min: 0.2,
          max: 5,
          step: 0.1,
          digits: 1,
          default: initialBeta,
        },
      ]),
    [base, initialAlpha, initialBeta],
  );
  const parameters = useParameters(definitions);
  const mu = parameters.values.base;
  const alpha = parameters.values.alfa;
  const beta = parameters.values.beta;
  const T = horizon;
  const params = useMemo(() => ({ mu, alpha, beta }), [mu, alpha, beta]);
  const seed = useSeed(initialSeed);
  const events = useMemo(
    () => simulateHawkes(params, T, new Random(seed.seed), MAX_EVENTS),
    [params, T, seed.seed],
  );
  const times = useMemo(() => events.map((e) => e.time), [events]);
  const clock = useRunClock({
    key: `${mu}|${alpha}|${beta}|${T}|${seed.seed}`,
    runs: 1,
    horizon: T,
    secondsPerRun: 16,
  });
  const intensity = useMemo(
    () =>
      Array.from({ length: GRID + 1 }, (_, i) => {
        const t = (T * i) / GRID;
        return { x: t, y: hawkesIntensity(times, t, params) };
      }),
    [times, params, T],
  );
  const k = countUpTo(times, clock.t);
  const ratio = hawkesBranchingRatio(params);
  const stationary = hawkesStationaryRate(params);
  const lambdaNow = hawkesIntensity(times, clock.t, params);
  const immigrants = events.slice(0, k).filter((e) => e.parent < 0).length;
  const counts = useMemo(() => {
    const result = new Array<number>(COUNT_WINDOWS).fill(0);
    for (const time of times) {
      const index = Math.min(COUNT_WINDOWS - 1, Math.floor((time / T) * COUNT_WINDOWS));
      result[index] = (result[index] ?? 0) + 1;
    }
    return result;
  }, [times, T]);
  const meanCount = counts.reduce((t, v) => t + v, 0) / COUNT_WINDOWS;
  const varCount =
    counts.reduce((t, v) => t + (v - meanCount) ** 2, 0) / Math.max(1, COUNT_WINDOWS - 1);
  const shownIntensity = intensity.filter((p) => p.x <= clock.t);
  const yTop = Math.max(mu * 2, ...intensity.map((p) => p.y)) * 1.1;
  const colors = events.map((e) => (e.parent < 0 ? DATA_COLORS.primary : DATA_COLORS.secondary));
  const excitation = lambdaNow - mu;
  const header = `\\lambda(${formatNumber(clock.t, 2)}) = \\mu + \\sum_{t_i < t} \\alpha e^{-\\beta (t - t_i)} = ${formatNumber(mu, 2)} + ${formatNumber(excitation, 2)} = ${formatNumber(lambdaNow, 2)}, \\qquad n = \\frac{\\alpha}{\\beta} = ${formatNumber(ratio, 2)}`;
  const truncated = events.length >= MAX_EVENTS;
  const description =
    `Proceso de Hawkes con μ = ${formatNumber(mu, 1)}, α = ${formatNumber(alpha, 1)}, β = ${formatNumber(beta, 1)}; razón de ramificación ${formatNumber(ratio, 2)}. ` +
    `${k} eventos hasta t = ${formatNumber(clock.t, 1)}, de ellos ${immigrants} de la tasa base. Intensidad actual ${formatNumber(lambdaNow, 2)}.` +
    (ratio < 1
      ? ` Tasa estacionaria ${formatNumber(stationary, 3)}.`
      : ' Con n de 1 o más el proceso explota.');

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Eventos N(t)', value: String(k) },
        {
          label: 'Intensidad λ(t)',
          value: formatNumber(lambdaNow, 2),
          color: DATA_COLORS.tertiary,
        },
        { label: 'Razón de ramificación n = α/β', value: formatNumber(ratio, 2) },
        { label: 'N(t)/t', value: formatNumber(clock.t > 0 ? k / clock.t : 0, 3) },
        { label: 'μ / (1 - n)', value: ratio < 1 ? formatNumber(stationary, 3) : 'no existe' },
        {
          label: 'Fracción de eventos base (exacta 1 - n)',
          value: formatNumber(k > 0 ? immigrants / k : 0, 3),
        },
        {
          label: 'Varianza/media de conteos por ventana',
          value: formatNumber(meanCount > 0 ? varCount / meanCount : 0, 2),
        },
        ...(truncated
          ? [{ label: 'Aviso', value: `simulación cortada en ${MAX_EVENTS} eventos` }]
          : []),
      ]}
      legend={[
        { label: 'Evento de la tasa base', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Evento provocado', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Intensidad λ(t)', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Tasa base μ y recta μt', color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Recta μt/(1 - n)', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div>
        <p className={styles.panelTitle}>Intensidad condicional λ(t)</p>
        <SeriesChart
          series={[
            {
              points: [
                { x: 0, y: mu },
                { x: T, y: mu },
              ],
              color: DATA_COLORS.neutral,
              dashed: true,
            },
            { points: shownIntensity, color: DATA_COLORS.tertiary, width: 1.8 },
          ]}
          xDomain={[0, T]}
          yDomain={[0, yTop]}
          xLabel="tiempo t"
          yLabel="λ(t)"
          aspect={0.3}
          minHeight={180}
          label={`Intensidad del proceso de Hawkes hasta t = ${formatNumber(clock.t, 1)}; vale ${formatNumber(lambdaNow, 2)}.`}
        />
      </div>
      <LaneTimeline
        lanes={[{ label: 'eventos', times, color: DATA_COLORS.primary, colors }]}
        t={clock.t}
        domain={[0, T]}
        fall={T / 60}
        laneHeight={90}
        label="Eventos del proceso con arcos que unen cada evento provocado con el evento que lo provocó."
        under={({ x, laneY }) => {
          const y = laneY(0);
          return (
            <g aria-hidden="true">
              {events.map((event, i) => {
                if (event.parent < 0 || event.time > clock.t) return null;
                const parent = events[event.parent];
                if (!parent) return null;
                const x0 = x(parent.time);
                const x1 = x(event.time);
                const lift = Math.min(60, 10 + (x1 - x0) * 0.5);
                return (
                  <path
                    key={i}
                    d={`M${x0},${y} Q${(x0 + x1) / 2},${y - lift} ${x1},${y}`}
                    fill="none"
                    stroke={DATA_COLORS.secondary}
                    strokeOpacity={0.5}
                    strokeWidth={1.2}
                  />
                );
              })}
            </g>
          );
        }}
      />
      <div>
        <p className={styles.panelTitle}>Conteo N(t)</p>
        <SeriesChart
          series={[
            {
              points: [
                { x: 0, y: 0 },
                { x: T, y: mu * T },
              ],
              color: DATA_COLORS.neutral,
              dashed: true,
            },
            ...(ratio < 1
              ? [
                  {
                    points: [
                      { x: 0, y: 0 },
                      { x: T, y: stationary * T },
                    ],
                    color: DATA_COLORS.highlight,
                    dashed: true,
                  },
                ]
              : []),
            {
              points: staircase(times, clock.t),
              color: DATA_COLORS.primary,
              width: 2.5,
              step: true,
            },
          ]}
          xDomain={[0, T]}
          yDomain={[0, Math.max(times.length, mu * T, ratio < 1 ? stationary * T : 0) * 1.05 + 1]}
          xLabel="tiempo t"
          yLabel="N(t)"
          aspect={0.34}
          minHeight={190}
          label={`Conteo de eventos ${k} frente a las rectas μt y μt/(1 - n).`}
        />
      </div>
    </VizFrame>
  );
}
