import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { singleQueue } from '../../../lib/stochastic/queueNetwork.ts';
import { mmcMetrics } from '../../../lib/stochastic/queues.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import {
  ARRIVALS_PER_SECOND,
  lastBlockedTime,
  pathPoints,
  rateParameter,
  serversParameter,
} from './queueHelpers.ts';
import { QueueScene } from './QueueScene.tsx';
import styles from './QueueSimulator.module.css';
import { useQueueRun } from './useQueueRun.ts';

interface StabilityViewProps {
  title: string;
  seed: number;
  customers: number;
  lambda?: number;
  mu?: number;
  servers?: number;
}

const RHO_MAX = 0.97;
const CURVE_POINTS = 90;

/**
 * Utilization rho = lambda / (c mu) decides stability: below 1 the count
 * fluctuates around a finite mean, above 1 it grows like (lambda - c mu) t.
 */
export function StabilityView({ title, seed, customers, ...config }: StabilityViewProps) {
  const definitions = useMemo(
    () => [
      rateParameter('lambda', config.lambda, 1.1),
      rateParameter('mu', config.mu, 1),
      serversParameter(config.servers, 1, 6),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const lambda = values.lambda ?? 1;
  const mu = values.mu ?? 1;
  const servers = values.servidores ?? 1;
  const capacityRate = servers * mu;
  const rho = lambda / capacityRate;
  const theory = mmcMetrics(lambda, mu, servers);

  const run = useQueueRun({
    key: `${lambda}|${mu}|${servers}`,
    initialSeed: seed,
    timePerSecond: (ARRIVALS_PER_SECOND * 2) / lambda,
    build: (s) =>
      singleQueue({
        arrival: { kind: 'M', mean: 1 / lambda },
        service: { kind: 'M', mean: 1 / mu },
        servers,
        maxArrivals: customers,
        seed: s,
      }),
    isDone: (sim) => sim.arrivalsExhausted,
  });
  const { sim } = run;
  const station = sim.stations[0];
  if (!station) return null;

  const T = sim.clock;
  const points = pathPoints(sim);
  const drift = lambda - capacityRate;
  const yMax =
    Math.max(5, sim.inSystem, ...points.map((p) => p.y), drift > 0 ? drift * T : 0) * 1.1;
  const utilization = T > 0 ? station.areaBusy / (servers * T) : 0;
  const growth = T > 0 ? sim.inSystem / T : 0;
  const f = (v: number, d = 3) => formatNumber(v, d);
  const header =
    rho < 1
      ? `\\rho = \\frac{\\lambda}{c\\,\\mu} = \\frac{${f(lambda, 2)}}{${servers} \\cdot ${f(mu, 2)}} = ${f(rho)} < 1:\\quad L = ${f(theory?.L ?? 0)}\\ \\text{(finito)}`
      : `\\rho = \\frac{\\lambda}{c\\,\\mu} = \\frac{${f(lambda, 2)}}{${servers} \\cdot ${f(mu, 2)}} = ${f(rho)} \\ge 1:\\quad N(t) \\approx (\\lambda - c\\,\\mu)\\,t = ${f(drift)}\\,t`;
  const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
    const r = (RHO_MAX * i) / CURVE_POINTS;
    return { x: r, y: mmcMetrics(r * capacityRate, mu, servers)?.L ?? Number.NaN };
  });
  const lMax = Math.max(10, (theory?.L ?? 0) * 1.3);
  const simulatedL = T > 0 ? station.areaN / T : 0;
  const description =
    `Utilización rho igual a ${f(rho, 3)}. Tiempo ${f(T, 1)}: hay ${sim.inSystem} clientes en el sistema; ` +
    `fracción del tiempo con servidores ocupados ${f(utilization, 3)}. ` +
    (rho < 1
      ? `El número medio teórico es ${f(theory?.L ?? 0, 2)}.`
      : `La fila crece a razón teórica de ${f(Math.max(0, drift), 2)} clientes por unidad de tiempo.`);

  return (
    <VizFrame
      title={title}
      playback={run.playback}
      seed={run.seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'ρ = λ / (c μ)', value: f(rho, 3) },
        { label: 'Utilización simulada', value: f(utilization, 3), color: DATA_COLORS.secondary },
        { label: 'Utilización teórica min(ρ, 1)', value: f(Math.min(1, rho), 3) },
        {
          label: 'Clientes en el sistema ahora',
          value: String(sim.inSystem),
          color: DATA_COLORS.primary,
        },
        { label: 'N(t) / t', value: f(growth, 3) },
        { label: 'λ - c μ', value: f(drift, 3) },
        { label: 'L simulado', value: f(simulatedL, 3) },
        { label: 'L teórico', value: theory ? f(theory.L, 3) : 'infinito' },
      ]}
      legend={[
        { label: 'N(t) simulado', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: rho < 1 ? 'L teórico' : 'Recta (λ - c μ) t',
          color: DATA_COLORS.highlight,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <QueueScene
        station={station}
        servers={servers}
        capacity={Number.POSITIVE_INFINITY}
        clock={T}
        lastBlocked={lastBlockedTime(sim)}
        flash={0}
        label={description}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Clientes en el sistema</p>
          <SeriesChart
            series={[
              { points, color: DATA_COLORS.primary, width: 1.2, step: true },
              {
                points:
                  rho < 1
                    ? [
                        { x: 0, y: theory?.L ?? 0 },
                        { x: Math.max(1, T), y: theory?.L ?? 0 },
                      ]
                    : [
                        { x: 0, y: 0 },
                        { x: Math.max(1, T), y: Math.max(0, drift) * Math.max(1, T) },
                      ],
                color: DATA_COLORS.highlight,
                dashed: true,
              },
            ]}
            xDomain={[0, Math.max(1, T)]}
            yDomain={[0, yMax]}
            label={description}
            xLabel="tiempo"
            yLabel="N(t)"
          />
        </div>
        <div>
          <p className={styles.panelTitle}>L explota cuando ρ se acerca a 1</p>
          <SeriesChart
            series={[{ points: curve, color: DATA_COLORS.tertiary, width: 2 }]}
            xDomain={[0, 1.3]}
            yDomain={[0, lMax]}
            label="Número medio teórico en el sistema como función de la utilización, con una asíntota vertical en 1."
            xLabel="utilización ρ"
            yLabel="L"
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                <line
                  x1={x(1)}
                  x2={x(1)}
                  y1={y(0)}
                  y2={y(lMax)}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="4 3"
                />
                <line
                  x1={x(Math.min(1.3, rho))}
                  x2={x(Math.min(1.3, rho))}
                  y1={y(0)}
                  y2={y(lMax)}
                  stroke={DATA_COLORS.muted}
                />
                {rho < 1 && (
                  <circle
                    cx={x(rho)}
                    cy={y(Math.min(lMax, simulatedL))}
                    r={5}
                    fill={DATA_COLORS.primary}
                    stroke={DATA_COLORS.text}
                  />
                )}
              </g>
            )}
          </SeriesChart>
        </div>
      </div>
    </VizFrame>
  );
}
