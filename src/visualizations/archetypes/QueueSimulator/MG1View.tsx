import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { singleQueue } from '../../../lib/stochastic/queueNetwork.ts';
import { mg1Metrics } from '../../../lib/stochastic/queues.ts';
import { squaredCv, TIME_KINDS, type TimeKind } from '../../../lib/stochastic/serviceTimes.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import {
  ARRIVALS_PER_SECOND,
  kindParameter,
  lastBlockedTime,
  rateParameter,
  timeSpec,
} from './queueHelpers.ts';
import { QueueScene } from './QueueScene.tsx';
import styles from './QueueSimulator.module.css';
import { useQueueRun } from './useQueueRun.ts';

interface MG1ViewProps {
  title: string;
  seed: number;
  customers: number;
  lambda?: number;
  mu?: number;
  service?: TimeKind;
  cv2?: number;
}

const RHO_CURVE_MAX = 0.95;
const CURVE_POINTS = 80;
const FAMILY_NAMES: Record<TimeKind, string> = {
  M: 'exponencial',
  D: 'determinista',
  E: 'Erlang 4',
  H: 'hiperexponencial',
};

/**
 * M/G/1: Poisson arrivals and service times with the same mean but
 * different variability. The Pollaczek-Khinchine formula makes the mean
 * wait grow with the second moment of the service time.
 */
export function MG1View({ title, seed, customers, ...config }: MG1ViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        kindParameter('servicio', config.service, 'M'),
        {
          type: 'number',
          key: 'cv2',
          label: 'Variabilidad del servicio hiperexponencial',
          symbol: 'C²',
          min: 1.5,
          max: 12,
          step: 0.5,
          digits: 1,
          default: config.cv2 ?? 4,
          shownWhen: { key: 'servicio', values: ['H'] },
        },
        rateParameter('lambda', config.lambda, 0.8),
        rateParameter('mu', config.mu, 1),
      ]),
    [config.service, config.cv2, config.lambda, config.mu],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string>;
  const kind = values.servicio as TimeKind;
  const scvParam = Number(values.cv2);
  const lambda = Number(values.lambda);
  const mu = Number(values.mu);
  const meanService = 1 / mu;
  const spec = timeSpec(kind, meanService, scvParam);
  const cs2 = squaredCv(spec);
  const rho = lambda * meanService;
  const theory = mg1Metrics(lambda, meanService, cs2);

  const run = useQueueRun({
    key: `${kind}|${scvParam}|${lambda}|${mu}`,
    initialSeed: seed,
    timePerSecond: ARRIVALS_PER_SECOND / lambda,
    build: (s) =>
      singleQueue({
        arrival: { kind: 'M', mean: 1 / lambda },
        service: spec,
        servers: 1,
        maxArrivals: customers,
        recordLimit: customers,
        seed: s,
      }),
    isDone: (sim) => sim.arrivalsExhausted,
  });
  const { sim } = run;
  const station = sim.stations[0];
  // The simulation is mutable and advances between renders, so the running
  // mean is recomputed on every render instead of being memoized.
  const running = (() => {
    const waits = station?.waits ?? [];
    const stride = Math.max(1, Math.ceil(waits.length / 600));
    const points: { x: number; y: number }[] = [];
    let sum = 0;
    waits.forEach((w, i) => {
      sum += w;
      if (i % stride === 0 || i === waits.length - 1) points.push({ x: i + 1, y: sum / (i + 1) });
    });
    return points;
  })();
  if (!station) return null;

  const simulatedWq = station.started > 0 ? station.sumWait / station.started : 0;
  const curves = TIME_KINDS.map((k, index) => {
    const scv = squaredCv(timeSpec(k, 1, scvParam));
    return {
      points: Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
        const r = (RHO_CURVE_MAX * i) / CURVE_POINTS;
        // Wq in units of the mean service time: rho (1 + C^2) / (2 (1 - rho)).
        return { x: r, y: (r * (1 + scv)) / (2 * (1 - r)) };
      }),
      color: seriesColor(index),
      width: k === kind ? 3 : 1.5,
      dashed: k !== kind,
    };
  });
  const wqMax = Math.max(4, theory ? (theory.Wq / meanService) * 1.4 : 4);
  const second = (1 + cs2) * meanService * meanService;
  const f = (v: number, d = 3) => formatNumber(v, d);
  const header = theory
    ? `W_q = \\frac{\\lambda\\,\\mathbb{E}[S^2]}{2(1 - \\rho)} = \\frac{\\lambda\\,(1 + C_s^2)\\,\\mathbb{E}[S]^2}{2(1 - \\rho)} = \\frac{${f(lambda, 2)}\\,(1 + ${f(cs2, 2)})\\,(${f(meanService, 2)})^2}{2\\,(1 - ${f(rho)})} = ${f(theory.Wq)}`
    : `\\rho = \\lambda\\,\\mathbb{E}[S] = ${f(rho)} \\ge 1:\\ \\text{no hay estado estable}`;
  const description =
    `Cola M/G/1 con servicio ${FAMILY_NAMES[kind]} de media ${f(meanService, 2)} y coeficiente de variación al cuadrado ${f(cs2, 2)}. ` +
    `Espera media en la fila simulada ${f(simulatedWq, 2)}` +
    (theory
      ? `, fórmula de Pollaczek-Khinchine ${f(theory.Wq, 2)}.`
      : '; el sistema es inestable.');

  return (
    <VizFrame
      title={title}
      playback={run.playback}
      seed={run.seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Clientes atendidos', value: String(station.started) },
        { label: 'E[S]', value: f(meanService, 3) },
        { label: 'C²s = Var(S)/E[S]²', value: f(cs2, 3) },
        { label: 'E[S²]', value: f(second, 3) },
        { label: 'ρ = λ E[S]', value: f(rho, 3) },
        { label: 'Wq simulado', value: f(simulatedWq, 3), color: DATA_COLORS.primary },
        {
          label: 'Wq de Pollaczek-Khinchine',
          value: theory ? f(theory.Wq, 3) : 'sin estado estable',
        },
        {
          label: 'L simulado',
          value: f(sim.clock > 0 ? station.areaN / sim.clock : 0, 3),
        },
        { label: 'L teórico', value: theory ? f(theory.L, 3) : 'sin estado estable' },
      ]}
      legend={TIME_KINDS.map((k, index) => ({
        label: `Servicio ${FAMILY_NAMES[k]}`,
        color: seriesColor(index),
        shape: k === kind ? 'line' : 'dashed',
      }))}
      description={description}
    >
      <FormulaLine tex={header} />
      <QueueScene
        station={station}
        servers={1}
        capacity={Number.POSITIVE_INFINITY}
        clock={sim.clock}
        lastBlocked={lastBlockedTime(sim)}
        flash={0}
        label={description}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Espera media según la variabilidad del servicio</p>
          <SeriesChart
            series={curves}
            xDomain={[0, 1]}
            yDomain={[0, wqMax]}
            label="Espera media en la fila, en unidades de E[S], como función de la utilización para cuatro distribuciones de servicio."
            xLabel="utilización ρ"
            yLabel="Wq / E[S]"
          >
            {({ x, y }) =>
              rho < 1 ? (
                <g aria-hidden="true">
                  <line
                    x1={x(rho)}
                    x2={x(rho)}
                    y1={y(0)}
                    y2={y(wqMax)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={x(rho)}
                    cy={y(Math.min(wqMax, simulatedWq / meanService))}
                    r={5}
                    fill={DATA_COLORS.primary}
                    stroke={DATA_COLORS.text}
                  />
                </g>
              ) : null
            }
          </SeriesChart>
        </div>
        <div>
          <p className={styles.panelTitle}>Promedio acumulado de las esperas</p>
          <SeriesChart
            series={[
              { points: running, color: DATA_COLORS.primary, width: 1.6 },
              ...(theory
                ? [
                    {
                      points: [
                        { x: 1, y: theory.Wq },
                        { x: Math.max(2, station.started), y: theory.Wq },
                      ],
                      color: seriesColor(TIME_KINDS.indexOf(kind)),
                      dashed: true,
                    },
                  ]
                : []),
            ]}
            xDomain={[1, Math.max(2, station.started)]}
            yDomain={[0, Math.max(1, (theory?.Wq ?? 0) * 2, ...running.map((p) => p.y)) * 1.05]}
            label="Promedio de las esperas de los clientes atendidos hasta ahora frente al valor de la fórmula."
            xLabel="clientes atendidos"
            yLabel="espera media"
          />
        </div>
      </div>
    </VizFrame>
  );
}
