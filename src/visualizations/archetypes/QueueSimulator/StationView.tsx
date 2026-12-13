import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { singleQueue } from '../../../lib/stochastic/queueNetwork.ts';
import {
  mmcMetrics,
  mmckDistribution,
  mmckMetrics,
  mmcProbability,
  mmInfinityMetrics,
  mg1Metrics,
  poissonProbability,
  type QueueMetrics,
} from '../../../lib/stochastic/queues.ts';
import { DEFAULT_PHASES, squaredCv, type TimeKind } from '../../../lib/stochastic/serviceTimes.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import type { Readout } from '../../core/Readouts.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { CountChart } from './CountChart.tsx';
import {
  ARRIVALS_PER_SECOND,
  displayRange,
  kindParameter,
  lastBlockedTime,
  pathPoints,
  rateParameter,
  serversParameter,
  summarize,
  timeSpec,
} from './queueHelpers.ts';
import { QueueScene } from './QueueScene.tsx';
import styles from './QueueSimulator.module.css';
import type { CapacityOption } from './schema.ts';
import { useQueueRun } from './useQueueRun.ts';

export type StationMode = 'kendall' | 'mm1' | 'mmc' | 'mminf';

interface StationViewProps {
  mode: StationMode;
  title: string;
  seed: number;
  customers: number;
  lambda?: number;
  mu?: number;
  servers?: number;
  arrivals?: TimeKind;
  service?: TimeKind;
  capacity?: CapacityOption;
}

const CAPACITY_OPTIONS: CapacityOption[] = ['sin-limite', '1', '2', '3', '5', '8', '12', '20'];

function definitionsFor(
  mode: StationMode,
  props: Pick<StationViewProps, 'lambda' | 'mu' | 'servers' | 'arrivals' | 'service' | 'capacity'>,
): ParameterDefinition[] {
  switch (mode) {
    case 'kendall':
      return [
        kindParameter('llegadas', props.arrivals, 'M'),
        kindParameter('servicio', props.service, 'M'),
        serversParameter(props.servers, 1, 6),
        {
          type: 'select',
          key: 'capacidad',
          label: 'Capacidad del sistema (K)',
          options: CAPACITY_OPTIONS.map((value) => ({
            value,
            label: value === 'sin-limite' ? 'sin límite' : value,
          })),
          default: props.capacity ?? 'sin-limite',
        },
        rateParameter('lambda', props.lambda, 0.8),
        rateParameter('mu', props.mu, 1),
      ];
    case 'mm1':
      return [rateParameter('lambda', props.lambda, 0.8), rateParameter('mu', props.mu, 1)];
    case 'mmc':
      return [
        serversParameter(props.servers, 3, 12),
        rateParameter('lambda', props.lambda, 2.4, 10),
        rateParameter('mu', props.mu, 1),
      ];
    case 'mminf':
      return [
        kindParameter('servicio', props.service, 'M'),
        rateParameter('lambda', props.lambda, 3, 10),
        rateParameter('mu', props.mu, 0.5),
      ];
  }
}

/**
 * One station simulated customer by customer next to its exact steady-state
 * results: Kendall notation explorer, M/M/1, M/M/c and M/M/infinity.
 */
export function StationView(props: StationViewProps) {
  const { mode, title } = props;
  const { lambda: lambda0, mu: mu0, servers: servers0, arrivals: arrivals0 } = props;
  const { service: service0, capacity: capacity0 } = props;
  const definitions = useMemo(
    () =>
      definitionsFor(mode, {
        lambda: lambda0,
        mu: mu0,
        servers: servers0,
        arrivals: arrivals0,
        service: service0,
        capacity: capacity0,
      }),
    [mode, lambda0, mu0, servers0, arrivals0, service0, capacity0],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string>;
  const lambda = Number(values.lambda);
  const mu = Number(values.mu);
  const servers =
    mode === 'mminf' ? Number.POSITIVE_INFINITY : mode === 'mm1' ? 1 : Number(values.servidores);
  const arrivalKind = (mode === 'kendall' ? values.llegadas : 'M') as TimeKind;
  const serviceKind = (mode === 'kendall' || mode === 'mminf' ? values.servicio : 'M') as TimeKind;
  const capacityOption = (mode === 'kendall' ? values.capacidad : 'sin-limite') as CapacityOption;
  const capacity =
    capacityOption === 'sin-limite'
      ? Number.POSITIVE_INFINITY
      : Math.max(Number(capacityOption), servers);

  const theory: QueueMetrics | null = useMemo(() => {
    if (mode === 'mminf') return mmInfinityMetrics(lambda, mu);
    if (arrivalKind !== 'M') return null;
    if (serviceKind === 'M') {
      if (Number.isFinite(capacity)) return mmckMetrics(lambda, mu, servers, capacity);
      return mmcMetrics(lambda, mu, servers);
    }
    if (servers === 1 && !Number.isFinite(capacity))
      return mg1Metrics(lambda, 1 / mu, squaredCv(timeSpec(serviceKind, 1 / mu)));
    return null;
  }, [mode, lambda, mu, servers, capacity, arrivalKind, serviceKind]);

  const probability = useMemo((): ((n: number) => number) | null => {
    if (mode === 'mminf') return (n) => poissonProbability(lambda / mu, n);
    if (arrivalKind !== 'M' || serviceKind !== 'M') return null;
    if (Number.isFinite(capacity)) {
      const p = mmckDistribution(lambda, mu, servers, capacity);
      return (n) => p[n] ?? 0;
    }
    if (lambda >= servers * mu) return null;
    return (n) => mmcProbability(lambda, mu, servers, n);
  }, [mode, lambda, mu, servers, capacity, arrivalKind, serviceKind]);

  const bins = Number.isFinite(capacity)
    ? capacity
    : probability
      ? displayRange(probability)
      : Math.min(40, Math.max(12, Number.isFinite(servers) ? servers + 10 : 20));

  const key = `${mode}|${lambda}|${mu}|${servers}|${arrivalKind}|${serviceKind}|${capacity}`;
  const run = useQueueRun({
    key,
    initialSeed: props.seed,
    timePerSecond: ARRIVALS_PER_SECOND / lambda,
    build: (seed) =>
      singleQueue({
        arrival: timeSpec(arrivalKind, 1 / lambda),
        service: timeSpec(serviceKind, 1 / mu),
        servers,
        capacity,
        maxArrivals: props.customers,
        seed,
      }),
    isDone: (sim) => sim.arrivalsExhausted,
  });
  const { sim } = run;
  const station = sim.stations[0];
  // The simulation is mutable and advances between renders, so the summary is
  // recomputed on every render instead of being memoized.
  const summary = station ? summarize(sim, station, servers, bins) : null;
  if (!station || !summary) return null;

  const rho = lambda / (servers * mu);
  const a = lambda / mu;
  const header = headerFor(mode, {
    lambda,
    mu,
    servers,
    rho,
    a,
    theory,
    arrivalKind,
    serviceKind,
    capacity,
  });
  const theoryText = (value: number | undefined, digits = 3) =>
    value === undefined || !Number.isFinite(value)
      ? 'sin fórmula cerrada'
      : formatNumber(value, digits);
  const readouts: Readout[] = [
    { label: 'Llegadas', value: `${sim.externalArrivals} de ${props.customers}` },
    { label: 'Tiempo simulado', value: formatNumber(sim.clock, 1) },
    {
      label: 'L simulado (media en el sistema)',
      value: formatNumber(summary.L, 3),
      color: DATA_COLORS.primary,
    },
    { label: 'L teórico', value: theory ? theoryText(theory.L) : 'sin fórmula cerrada' },
    { label: 'W simulado (tiempo en el sistema)', value: formatNumber(summary.W, 3) },
    { label: 'W teórico', value: theory ? theoryText(theory.W) : 'sin fórmula cerrada' },
  ];
  if (mode !== 'mminf') {
    readouts.push(
      { label: 'Wq simulado (espera en la fila)', value: formatNumber(summary.Wq, 3) },
      { label: 'Wq teórico', value: theory ? theoryText(theory.Wq) : 'sin fórmula cerrada' },
      { label: 'Utilización simulada', value: formatNumber(summary.utilization, 3) },
      {
        label: 'Utilización teórica',
        value: theory ? formatNumber(theory.rho, 3) : formatNumber(Math.min(1, rho), 3),
      },
    );
  }
  if (mode === 'mmc') {
    const separate = mmcMetrics(lambda / servers, mu, 1);
    readouts.push(
      { label: 'P(esperar) simulada', value: formatNumber(summary.pWait, 3) },
      {
        label: 'P(esperar) de Erlang C',
        value: theory ? formatNumber(theory.pWait, 3) : 'sin estado estable',
      },
      {
        label: `W con ${servers} filas separadas M/M/1`,
        value: separate ? formatNumber(separate.W, 3) : 'sin estado estable',
      },
    );
  }
  if (mode === 'kendall' && Number.isFinite(capacity)) {
    readouts.push(
      {
        label: 'Rechazados (simulado)',
        value: formatNumber(summary.blockedShare, 3),
        color: DATA_COLORS.negative,
      },
      {
        label: 'Rechazados (teórico)',
        value: theory ? formatNumber(theory.pBlock, 3) : 'sin fórmula cerrada',
      },
    );
  }

  const theoryProbabilities = probability
    ? Array.from({ length: bins + 1 }, (_, n) => probability(n))
    : null;
  const points = pathPoints(sim);
  const yMax = Math.max(4, ...points.map((p) => p.y)) * 1.1;
  const description =
    `Cola ${kendallText(arrivalKind, serviceKind, servers, capacity)} con tasa de llegadas ${formatNumber(lambda, 2)} ` +
    `y tasa de servicio ${formatNumber(mu, 2)}. Han llegado ${sim.externalArrivals} clientes; ` +
    `hay ${station.queue.length} en la fila y ${station.inService.length} en servicio. ` +
    `Número medio en el sistema simulado ${formatNumber(summary.L, 2)}` +
    (theory ? `, teórico ${formatNumber(theory.L, 2)}.` : '.');

  return (
    <VizFrame
      title={title}
      playback={run.playback}
      seed={run.seed}
      parameters={{ ...parameters, values }}
      readouts={readouts}
      legend={[
        { label: 'Cliente en la fila', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Cliente en servicio', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Distribución teórica', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'L teórico', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <QueueScene
        station={station}
        servers={servers}
        capacity={capacity}
        clock={sim.clock}
        lastBlocked={lastBlockedTime(sim)}
        flash={1 / lambda}
        label={description}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Clientes en el sistema a lo largo del tiempo</p>
          <SeriesChart
            series={[
              { points, color: DATA_COLORS.primary, width: 1.2, step: true },
              ...(theory
                ? [
                    {
                      points: [
                        { x: 0, y: theory.L },
                        { x: Math.max(1, sim.clock), y: theory.L },
                      ],
                      color: DATA_COLORS.highlight,
                      dashed: true,
                    },
                  ]
                : []),
            ]}
            xDomain={[0, Math.max(1, sim.clock)]}
            yDomain={[0, yMax]}
            label={`Número en el sistema hasta el tiempo ${formatNumber(sim.clock, 1)}.`}
            xLabel="tiempo"
            yLabel="N(t)"
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Fracción del tiempo con n clientes</p>
          <CountChart
            simulated={summary.distribution}
            theory={theoryProbabilities}
            label="Distribución simulada del número en el sistema frente a la teórica."
            marker={Number.isFinite(servers) && servers > 1 ? { at: servers, label: 'fila' } : null}
          />
        </div>
      </div>
    </VizFrame>
  );
}

function letterTex(kind: TimeKind): string {
  if (kind === 'E') return `\\text{E}_{${DEFAULT_PHASES}}`;
  if (kind === 'H') return '\\text{H}_{2}';
  return `\\text{${kind}}`;
}

function kendallText(a: TimeKind, s: TimeKind, servers: number, capacity: number): string {
  const c = Number.isFinite(servers) ? String(servers) : 'infinito';
  return `${a}/${s}/${c}${Number.isFinite(capacity) ? `/${capacity}` : ''}`;
}

interface HeaderInput {
  lambda: number;
  mu: number;
  servers: number;
  rho: number;
  a: number;
  theory: QueueMetrics | null;
  arrivalKind: TimeKind;
  serviceKind: TimeKind;
  capacity: number;
}

function headerFor(mode: StationMode, h: HeaderInput): string {
  const f = (v: number, d = 3) => formatNumber(v, d);
  switch (mode) {
    case 'kendall': {
      const code = [
        letterTex(h.arrivalKind),
        letterTex(h.serviceKind),
        String(h.servers),
        ...(Number.isFinite(h.capacity) ? [String(h.capacity)] : []),
      ].join('/');
      return `A/S/c${Number.isFinite(h.capacity) ? '/K' : ''} = ${code},\\qquad \\rho = \\frac{\\lambda}{c\\,\\mu} = \\frac{${f(h.lambda, 2)}}{${h.servers} \\cdot ${f(h.mu, 2)}} = ${f(h.rho)}`;
    }
    case 'mm1':
      if (!h.theory)
        return `\\rho = \\frac{\\lambda}{\\mu} = \\frac{${f(h.lambda, 2)}}{${f(h.mu, 2)}} = ${f(h.rho)} \\ge 1:\\ \\text{no hay estado estable}`;
      return `\\rho = \\frac{${f(h.lambda, 2)}}{${f(h.mu, 2)}} = ${f(h.rho)},\\quad L = \\frac{\\rho}{1 - \\rho} = ${f(h.theory.L)},\\quad W = \\frac{1}{\\mu - \\lambda} = ${f(h.theory.W)}`;
    case 'mmc':
      if (!h.theory)
        return `\\rho = \\frac{\\lambda}{c\\,\\mu} = ${f(h.rho)} \\ge 1:\\ \\text{no hay estado estable}`;
      return `a = \\frac{\\lambda}{\\mu} = ${f(h.a)},\\ \\rho = \\frac{a}{c} = ${f(h.rho)},\\ C(${h.servers}, ${f(h.a, 2)}) = ${f(h.theory.pWait)},\\ W_q = \\frac{C}{c\\mu - \\lambda} = ${f(h.theory.Wq)}`;
    case 'mminf':
      return `N \\sim \\operatorname{Poisson}\\!\\left(\\lambda\\,\\mathbb{E}[S]\\right) = \\operatorname{Poisson}\\!\\left(\\frac{${f(h.lambda, 2)}}{${f(h.mu, 2)}}\\right) = \\operatorname{Poisson}(${f(h.a)})`;
  }
}
