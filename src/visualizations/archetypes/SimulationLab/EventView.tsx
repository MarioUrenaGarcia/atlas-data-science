import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  singleQueue,
  type ProcessedEvent,
  type StationState,
} from '../../../lib/stochastic/queueNetwork.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { QueueScene } from '../QueueSimulator/QueueScene.tsx';
import type { ModeConfig } from './schema.ts';
import styles from './SimulationLab.module.css';

const EVENTS_PER_SECOND = 1.5;
/** Pending events listed in the calendar panel. */
const CALENDAR_ROWS = 4;

interface Snapshot {
  clock: number;
  event: ProcessedEvent | null;
  station: StationState;
  pending: { time: number; label: string }[];
  /** Area under N(t) up to the clock, for the running time average. */
  area: number;
  inSystem: number;
}

interface EventViewProps {
  config: ModeConfig<'eventos'>;
  title: string;
  seed: number;
}

function eventLabel(kind: string, customer: number): string {
  return kind === 'arrival' ? 'llegada' : `salida del cliente ${customer + 1}`;
}

/**
 * Discrete-event simulation of a queue, one event per step. The clock jumps
 * to the earliest event in the calendar, the state changes only there, the
 * new events it generates are scheduled, and the area under the number in
 * system grows by N times the jump. Every snapshot is computed once from the
 * seed, so the step bar can move backwards and forwards through the run.
 */
export function EventView({ config, title, seed: initialSeed }: EventViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'lambda',
          label: 'Tasa de llegadas',
          symbol: 'λ',
          min: 0.2,
          max: 3,
          step: 0.1,
          digits: 1,
          default: config.lambda ?? 1,
        },
        {
          type: 'number',
          key: 'mu',
          label: 'Tasa de servicio',
          symbol: 'μ',
          min: 0.2,
          max: 3,
          step: 0.1,
          digits: 1,
          default: config.mu ?? 1.25,
        },
        {
          type: 'number',
          key: 'servidores',
          label: 'Servidores',
          symbol: 'c',
          min: 1,
          max: 3,
          step: 1,
          default: config.servidores ?? 1,
        },
      ]),
    [config.lambda, config.mu, config.servidores],
  );
  const parameters = useParameters(definitions);
  const { lambda, mu, servidores: servers } = parameters.values;
  const customers = config.clientes ?? 20;
  const seed = useSeed(initialSeed);

  const snapshots = useMemo(() => {
    const sim = singleQueue({
      arrival: { kind: 'M', mean: 1 / lambda },
      service: { kind: 'M', mean: 1 / mu },
      servers,
      maxArrivals: customers,
      seed: seed.seed,
    });
    const copy = (station: StationState): StationState => ({
      ...station,
      queue: [...station.queue],
      inService: station.inService.map((entry) => ({ ...entry })),
    });
    const snapshot = (event: ProcessedEvent | null): Snapshot => {
      const station = sim.stations[0] as StationState;
      let arrivals = sim.externalArrivals;
      return {
        clock: sim.clock,
        event,
        station: copy(station),
        pending: sim
          .pendingEvents()
          .slice(0, CALENDAR_ROWS)
          .map(({ time, event: next }) => {
            if (next.kind === 'arrival') arrivals += 1;
            return {
              time,
              label:
                next.kind === 'arrival'
                  ? `llegada del cliente ${arrivals}`
                  : eventLabel(next.kind, next.customer),
            };
          }),
        area: sim.areaSystem,
        inSystem: sim.inSystem,
      };
    };
    const list: Snapshot[] = [snapshot(null)];
    while (!sim.finished) {
      const event = sim.step();
      if (!event) break;
      list.push(snapshot(event));
    }
    return list;
  }, [lambda, mu, servers, customers, seed.seed]);

  const labels = useMemo(
    () =>
      snapshots.map((s, i) =>
        s.event
          ? `${i}. ${s.event.kind === 'arrival' ? `llegada del cliente ${s.event.customer + 1}` : `salida del cliente ${s.event.customer + 1}`} en t = ${formatNumber(s.clock, 2)}`
          : 'Estado inicial',
      ),
    [snapshots],
  );
  const { index, playback } = useStepTimeline({
    count: snapshots.length - 1,
    labels,
    rate: EVENTS_PER_SECOND,
    resetKey: `${lambda}|${mu}|${servers}|${customers}|${seed.seed}`,
  });
  const current = snapshots[index] ?? snapshots[0];
  const previous = snapshots[Math.max(0, index - 1)] ?? current;
  if (!current || !previous) return null;
  const path = snapshots.slice(0, index + 1).map((s) => ({ x: s.clock, y: s.inSystem }));
  const timeAverage = current.clock > 0 ? current.area / current.clock : 0;
  const horizon = snapshots.at(-1)?.clock ?? 1;
  const yMax = Math.max(4, ...snapshots.map((s) => s.inSystem)) + 1;
  const f = (v: number, d = 2) => formatNumber(v, d);
  const jump = current.clock - previous.clock;
  const event = current.event;
  const header = event
    ? `t \\leftarrow ${f(current.clock)},\\quad \\text{${event.kind === 'arrival' ? 'llegada' : 'salida'}}:\\ N = ${event.before} \\to ${event.after},\\quad \\text{área} \\mathrel{+}= ${event.before} \\times ${f(jump)} = ${f(event.before * jump)}`
    : `t = 0,\\quad N = 0,\\quad \\text{primer evento programado en } t = ${f(current.pending[0]?.time ?? 0)}`;

  const description =
    (event
      ? `Evento ${index}: ${labels[index]}. ${event.blocked ? 'El cliente fue rechazado. ' : ''}`
      : 'Estado inicial. ') +
    `Reloj ${f(current.clock)}, ${current.inSystem} clientes en el sistema, ${current.station.queue.length} en la fila. ` +
    `Próximos eventos: ${current.pending.map((p) => `${p.label} en ${f(p.time)}`).join('; ') || 'ninguno'}. ` +
    `Promedio de N(t) hasta ahora ${f(timeAverage, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Reloj t', value: f(current.clock), color: DATA_COLORS.highlight },
        { label: 'Eventos procesados', value: `${index} de ${snapshots.length - 1}` },
        {
          label: 'Clientes en el sistema N(t)',
          value: String(current.inSystem),
          color: DATA_COLORS.primary,
        },
        { label: 'En la fila', value: String(current.station.queue.length) },
        { label: 'Área bajo N(t)', value: f(current.area, 3) },
        {
          label: 'Promedio temporal de N(t)',
          value: f(timeAverage, 3),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Cliente en la fila', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Cliente en servicio', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'N(t)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Reloj', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <QueueScene
        station={current.station}
        servers={servers}
        capacity={Number.POSITIVE_INFINITY}
        clock={current.clock}
        lastBlocked={null}
        flash={0}
        label={description}
        showIds
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Calendario de eventos pendientes</p>
          <table className={styles.calendar}>
            <thead>
              <tr>
                <th scope="col">Tiempo</th>
                <th scope="col">Evento</th>
              </tr>
            </thead>
            <tbody>
              {current.pending.length === 0 ? (
                <tr>
                  <td colSpan={2}>sin eventos: la simulación terminó</td>
                </tr>
              ) : (
                current.pending.map((p, i) => (
                  <tr key={`${p.time}-${p.label}`} className={i === 0 ? styles.next : undefined}>
                    <td className="mono">{f(p.time)}</td>
                    <td>{p.label}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div>
          <p className={styles.panelTitle}>Número de clientes en el sistema</p>
          <SeriesChart
            series={[{ points: path, color: DATA_COLORS.primary, width: 2, step: true }]}
            xDomain={[0, Math.max(1, horizon)]}
            yDomain={[0, yMax]}
            label="Número de clientes en el sistema a lo largo del tiempo simulado"
            xLabel="tiempo simulado"
            yLabel="clientes"
            aspect={0.6}
            minHeight={200}
          >
            {({ x, y }) => (
              <line
                x1={x(current.clock)}
                x2={x(current.clock)}
                y1={y(0)}
                y2={y(yMax)}
                stroke={DATA_COLORS.highlight}
                strokeDasharray="4 3"
                aria-hidden="true"
              />
            )}
          </SeriesChart>
        </div>
      </div>
    </VizFrame>
  );
}
