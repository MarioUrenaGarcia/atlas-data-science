import { useMemo } from 'react';
import { poisson } from '../../../lib/distributions/discrete.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { countUpTo, poissonArrivals } from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CountHistogram } from '../../shared/CountHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { LaneTimeline } from './LaneTimeline.tsx';
import styles from './PointProcessTimeline.module.css';
import { staircase } from './staircase.ts';
import { useRunClock } from './useRunClock.ts';

interface PoissonViewProps {
  title: string;
  rate: number;
  horizon: number;
  runs: number;
  seed: number;
}

/** Earlier runs drawn faintly behind the current one. */
const SHOWN_PREVIOUS = 12;

function factorialLatex(k: number): string {
  return `${k}!`;
}

/**
 * Arrivals of a Poisson process fall on a time line while the counting path
 * N(t) climbs one step per arrival. Repeating the experiment builds the
 * histogram of N(T), which approaches the Poisson(lambda T) mass function.
 */
export function PoissonView({ title, rate, horizon, runs, seed: initialSeed }: PoissonViewProps) {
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
          type: 'number',
          key: 'horizonte',
          label: 'Horizonte',
          symbol: 'T',
          min: 2,
          max: 40,
          step: 1,
          default: horizon,
        },
      ]),
    [rate, horizon],
  );
  const parameters = useParameters(definitions);
  const lambda = parameters.values.tasa;
  const T = parameters.values.horizonte;
  const seed = useSeed(initialSeed);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () => poissonArrivals(lambda, T, random));
  }, [lambda, T, runs, seed.seed]);
  const clock = useRunClock({
    key: `${lambda}|${T}|${runs}|${seed.seed}`,
    runs,
    horizon: T,
    secondsPerRun: 7,
  });
  const arrivals = data[clock.current] ?? [];
  const k = countUpTo(arrivals, clock.t);
  const mean = lambda * T;
  const finals = useMemo(
    () => data.slice(0, clock.completed).map((times) => times.length),
    [data, clock.completed],
  );
  const simMean = finals.length > 0 ? finals.reduce((t, v) => t + v, 0) / finals.length : 0;
  const simVar =
    finals.length > 1
      ? finals.reduce((t, v) => t + (v - simMean) ** 2, 0) / (finals.length - 1)
      : 0;
  const law = useMemo(() => poisson(lambda * T), [lambda, T]);
  const kMax = Math.max(8, Math.ceil(mean + 4 * Math.sqrt(mean) + 2));
  const lt = lambda * clock.t;
  const exactNow = poisson(Math.max(1e-9, lt)).pmf(k);
  const header = `N(${formatNumber(clock.t, 2)}) = ${k}, \\qquad P(N(t) = ${k}) = e^{-\\lambda t}\\frac{(\\lambda t)^{${k}}}{${factorialLatex(k)}} = e^{-${formatNumber(lt, 2)}}\\frac{${formatNumber(lt, 2)}^{${k}}}{${factorialLatex(k)}} = ${formatNumber(exactNow, 4)}`;
  const previous = data
    .slice(Math.max(0, clock.current - SHOWN_PREVIOUS), clock.current)
    .map((times) => ({
      points: staircase(times, T),
      color: DATA_COLORS.neutral,
      width: 1,
      step: true,
    }));
  const description =
    `Proceso de Poisson con tasa ${formatNumber(lambda, 1)} en [0, ${T}]. Corrida ${clock.current + 1} de ${runs}: ` +
    `${k} llegadas hasta t = ${formatNumber(clock.t, 2)}. Corridas terminadas ${clock.completed}, ` +
    `media de N(T) ${formatNumber(simMean, 2)} y varianza ${formatNumber(simVar, 2)}, frente a λT = ${formatNumber(mean, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Corrida', value: `${clock.current + 1} de ${runs}` },
        { label: 'N(t) en la corrida actual', value: String(k), color: DATA_COLORS.primary },
        { label: 'λt', value: formatNumber(lt, 2) },
        { label: 'Media simulada de N(T)', value: formatNumber(simMean, 2) },
        { label: 'Varianza simulada de N(T)', value: formatNumber(simVar, 2) },
        { label: 'λT (media y varianza exactas)', value: formatNumber(mean, 2) },
      ]}
      legend={[
        { label: 'Llegadas', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'N(t) de la corrida actual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Corridas anteriores', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Recta λt', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Frecuencia simulada de N(T)', color: DATA_COLORS.secondary },
        { label: 'Poisson(λT) exacta', color: DATA_COLORS.tertiary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <LaneTimeline
        lanes={[{ label: 'llegadas', times: arrivals, color: DATA_COLORS.primary }]}
        t={clock.t}
        domain={[0, T]}
        fall={T / 30}
        label={`Línea de tiempo de la corrida ${clock.current + 1}: ${k} llegadas hasta t = ${formatNumber(clock.t, 2)}.`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Conteo acumulado N(t)</p>
          <SeriesChart
            series={[
              ...previous,
              {
                points: [
                  { x: 0, y: 0 },
                  { x: T, y: mean },
                ],
                color: DATA_COLORS.highlight,
                dashed: true,
              },
              {
                points: staircase(arrivals, clock.t),
                color: DATA_COLORS.primary,
                width: 2.5,
                step: true,
              },
            ]}
            xDomain={[0, T]}
            yDomain={[0, kMax]}
            xLabel="tiempo t"
            yLabel="N(t)"
            aspect={0.62}
            label={`Escalera del conteo: N(t) = ${k}; la recta λt marca el valor esperado ${formatNumber(lt, 2)}.`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Distribución de N(T) en {clock.completed} corridas</p>
          <CountHistogram
            values={finals}
            pmf={law.pmf}
            kMax={kMax}
            label={`Histograma de N(T) en ${clock.completed} corridas frente a la masa Poisson con media ${formatNumber(mean, 2)}.`}
            axisLabel="N(T)"
          />
        </div>
      </div>
    </VizFrame>
  );
}
