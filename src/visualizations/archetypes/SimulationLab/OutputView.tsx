import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  averageReplications,
  batchMeansInterval,
  covers,
  lag1Autocorrelation,
  lindleyWaits,
  mean,
  naiveInterval,
  steadyStateWait,
  welchMovingAverage,
  type Interval,
} from '../../../lib/stochastic/outputAnalysis.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import type { ModeConfig } from './schema.ts';
import styles from './SimulationLab.module.css';

const MU = 1;
const CONFIDENCE = 0.95;
const REPLICAS_PER_SECOND = 6;
/** Window of Welch's moving average as a fraction of the run length. */
const WELCH_FRACTION = 0.02;
/** Points kept in the Welch curve and in the interval panel. */
const WELCH_POINTS = 400;
const SHOWN_INTERVALS = 40;

interface Replica {
  waits: number[];
  naive: Interval;
  batch: Interval;
  rho1: number;
}

interface OutputViewProps {
  config: ModeConfig<'salida'>;
  title: string;
  seed: number;
}

/**
 * Output analysis of a steady-state simulation: the waits in an M/M/1 queue
 * started with a long initial wait. Averaging replications shows the warm-up
 * that must be discarded (Welch's procedure); within one run the waits are
 * strongly autocorrelated, so the naive interval is too narrow and covers the
 * true mean far less than 95 % of the time, while batch means restore it.
 */
export function OutputView({ config, title, seed: initialSeed }: OutputViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'lambda',
          label: 'Tasa de llegadas (servicio μ = 1)',
          symbol: 'λ',
          min: 0.1,
          max: 0.95,
          step: 0.05,
          digits: 2,
          default: config.lambda ?? 0.8,
        },
        {
          type: 'number',
          key: 'calentamiento',
          label: 'Clientes descartados al inicio',
          symbol: 'd',
          min: 0,
          max: 5000,
          step: 50,
          default: config.calentamiento ?? 500,
        },
        {
          type: 'number',
          key: 'lotes',
          label: 'Número de lotes',
          symbol: 'b',
          min: 5,
          max: 50,
          step: 1,
          default: config.lotes ?? 20,
        },
      ]),
    [config.lambda, config.calentamiento, config.lotes],
  );
  const parameters = useParameters(definitions);
  const { lambda, calentamiento: warmup, lotes: batches } = parameters.values;
  const customers = config.clientes ?? 4000;
  const replicas = config.replicas ?? 100;
  const initialWait = config.espera ?? 20;
  const seed = useSeed(initialSeed);
  const truth = steadyStateWait(lambda, MU);

  const runs = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: replicas }, (): Replica => {
      const waits = lindleyWaits(lambda, MU, warmup + customers, random, initialWait);
      const kept = waits.slice(warmup);
      const { center, halfWidth } = batchMeansInterval(kept, batches, CONFIDENCE);
      return {
        waits,
        naive: naiveInterval(kept, CONFIDENCE),
        batch: { center, halfWidth },
        rho1: lag1Autocorrelation(kept),
      };
    });
  }, [lambda, warmup, customers, batches, replicas, initialWait, seed.seed]);

  const { index, playback } = useStepTimeline({
    count: replicas,
    rate: REPLICAS_PER_SECOND,
    resetKey: `${lambda}|${warmup}|${batches}|${customers}|${replicas}|${seed.seed}`,
  });
  const shown = runs.slice(0, Math.max(1, index));
  const current = shown.at(-1) as Replica;
  const welch = useMemo(() => {
    const average = averageReplications(runs.slice(0, Math.max(1, index)).map((r) => r.waits));
    const smooth = welchMovingAverage(
      average,
      Math.max(1, Math.round(average.length * WELCH_FRACTION)),
    );
    const stride = Math.max(1, Math.ceil(smooth.length / WELCH_POINTS));
    return smooth.filter((_, k) => k % stride === 0).map((y, k) => ({ x: k * stride, y }));
  }, [runs, index]);
  const naiveCover = index > 0 ? shown.filter((r) => covers(r.naive, truth)).length / index : 0;
  const batchCover = index > 0 ? shown.filter((r) => covers(r.batch, truth)).length / index : 0;
  const f = (v: number, d = 3) => formatNumber(v, d);
  const total = warmup + customers;
  const yMax = Math.max(initialWait, truth * 2.5, ...welch.map((p) => p.y)) * 1.05;
  const recent = shown.slice(-SHOWN_INTERVALS);
  const lo = Math.min(
    ...recent.flatMap((r) => [
      r.batch.center - r.batch.halfWidth,
      r.naive.center - r.naive.halfWidth,
    ]),
    truth,
  );
  const hi = Math.max(
    ...recent.flatMap((r) => [
      r.batch.center + r.batch.halfWidth,
      r.naive.center + r.naive.halfWidth,
    ]),
    truth,
  );
  const pad = (hi - lo) * 0.08;
  const keptMean = mean(current.waits.slice(warmup));

  const header = `W_q = \\frac{\\rho}{\\mu - \\lambda} = \\frac{${f(lambda, 2)}}{1 - ${f(lambda, 2)}} = ${f(truth)},\\quad \\text{lotes: } \\bar W \\pm t\\,\\frac{s_b}{\\sqrt{b}} = ${f(current.batch.center)} \\pm ${f(current.batch.halfWidth)},\\quad \\text{ingenuo: } \\pm ${f(current.naive.halfWidth)}`;

  const description =
    `Cola M/M/1 con λ = ${f(lambda, 2)} y μ = 1; el primer cliente espera ${f(initialWait, 1)}. Réplicas: ${index} de ${replicas}. ` +
    `Espera media estacionaria ${f(truth)}. En la última réplica, tras descartar ${warmup} clientes, la media es ${f(keptMean)} y la autocorrelación de un paso ${f(current.rho1)}. ` +
    `Intervalo ingenuo ${f(current.naive.center)} más o menos ${f(current.naive.halfWidth)}; por lotes ${f(current.batch.center)} más o menos ${f(current.batch.halfWidth)}. ` +
    `Cobertura acumulada: ingenuo ${f(naiveCover, 2)}, lotes ${f(batchCover, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Réplicas', value: `${index} de ${replicas}` },
        { label: 'Espera media estacionaria Wq', value: f(truth), color: DATA_COLORS.highlight },
        { label: 'Media de la réplica tras el calentamiento', value: f(keptMean) },
        { label: 'Autocorrelación de un paso', value: f(current.rho1) },
        {
          label: 'Semiancho al 95 %: ingenuo y por lotes',
          value: `${f(current.naive.halfWidth)} y ${f(current.batch.halfWidth)}`,
        },
        {
          label: 'Cobertura acumulada: ingenuo y por lotes',
          value: `${f(naiveCover, 2)} y ${f(batchCover, 2)}`,
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Promedio de Welch', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Wq exacta', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Fin del calentamiento', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Intervalo ingenuo', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Intervalo por lotes', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Espera promedio por número de cliente (Welch)</p>
          <SeriesChart
            series={[{ points: welch, color: DATA_COLORS.primary, width: 2 }]}
            xDomain={[0, total]}
            yDomain={[0, yMax]}
            label="Promedio entre réplicas de la espera de cada cliente, suavizado, con la espera estacionaria"
            xLabel="número de cliente"
            yLabel="espera media"
            aspect={0.7}
            minHeight={220}
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                <line
                  x1={x(0)}
                  x2={x(total)}
                  y1={y(truth)}
                  y2={y(truth)}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="5 4"
                />
                <line
                  x1={x(warmup)}
                  x2={x(warmup)}
                  y1={y(0)}
                  y2={y(yMax)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="3 3"
                />
              </g>
            )}
          </SeriesChart>
        </div>
        <div>
          <p className={styles.panelTitle}>Intervalos de las últimas réplicas</p>
          <SeriesChart
            series={[]}
            xDomain={[lo - pad, hi + pad]}
            yDomain={[0, SHOWN_INTERVALS + 1]}
            label="Intervalos de confianza ingenuos y por lotes de cada réplica, con la espera estacionaria"
            xLabel="espera media"
            aspect={0.7}
            minHeight={220}
            yTickFormat={() => ''}
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                <line
                  x1={x(truth)}
                  x2={x(truth)}
                  y1={y(0)}
                  y2={y(SHOWN_INTERVALS + 1)}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="5 4"
                />
                {recent.map((r, k) => {
                  const row = SHOWN_INTERVALS - k;
                  return (
                    <g key={k}>
                      <line
                        x1={x(r.batch.center - r.batch.halfWidth)}
                        x2={x(r.batch.center + r.batch.halfWidth)}
                        y1={y(row) - 2}
                        y2={y(row) - 2}
                        stroke={DATA_COLORS.secondary}
                        strokeWidth={covers(r.batch, truth) ? 2 : 3.5}
                      />
                      <line
                        x1={x(r.naive.center - r.naive.halfWidth)}
                        x2={x(r.naive.center + r.naive.halfWidth)}
                        y1={y(row) + 2}
                        y2={y(row) + 2}
                        stroke={DATA_COLORS.negative}
                        strokeWidth={covers(r.naive, truth) ? 2 : 3.5}
                      />
                    </g>
                  );
                })}
              </g>
            )}
          </SeriesChart>
        </div>
      </div>
    </VizFrame>
  );
}
