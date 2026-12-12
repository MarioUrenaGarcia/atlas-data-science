import type { QueueNetwork, StationState } from '../../../lib/stochastic/queueNetwork.ts';
import {
  DEFAULT_HYPER_SCV,
  DEFAULT_PHASES,
  TIME_KIND_LABELS,
  TIME_KINDS,
  type TimeKind,
  type TimeSpec,
} from '../../../lib/stochastic/serviceTimes.ts';
import type { NumberParameter, SelectParameter } from '../../core/parameters.ts';

/** Arrivals shown per real second at 1x, whatever the arrival rate. */
export const ARRIVALS_PER_SECOND = 2;

export function rateParameter(
  key: 'lambda' | 'mu',
  value: number | undefined,
  fallback: number,
  max = 4,
): NumberParameter {
  return {
    type: 'number',
    key,
    label: key === 'lambda' ? 'Tasa de llegadas' : 'Tasa de servicio por servidor',
    symbol: key === 'lambda' ? 'λ' : 'μ',
    min: 0.1,
    max,
    step: 0.05,
    digits: 2,
    default: value ?? fallback,
  };
}

export function kindParameter(
  key: 'llegadas' | 'servicio',
  value: TimeKind | undefined,
  fallback: TimeKind,
): SelectParameter {
  return {
    type: 'select',
    key,
    label: key === 'llegadas' ? 'Tiempos entre llegadas (A)' : 'Tiempos de servicio (S)',
    options: TIME_KINDS.map((kind) => ({ value: kind, label: TIME_KIND_LABELS[kind] })),
    default: value ?? fallback,
  };
}

export function serversParameter(value: number | undefined, fallback: number, max: number) {
  return {
    type: 'number' as const,
    key: 'servidores',
    label: 'Servidores',
    symbol: 'c',
    min: 1,
    max,
    step: 1,
    default: value ?? fallback,
  };
}

export function timeSpec(kind: TimeKind, mean: number, scv = DEFAULT_HYPER_SCV): TimeSpec {
  return { kind, mean, phases: DEFAULT_PHASES, scv };
}

/** Time averages and customer averages of one station up to the current clock. */
export interface StationSummary {
  L: number;
  Lq: number;
  W: number;
  Wq: number;
  utilization: number;
  pWait: number;
  blockedShare: number;
  distribution: number[];
}

export function summarize(
  sim: QueueNetwork,
  station: StationState,
  servers: number,
  bins: number,
): StationSummary {
  const T = sim.clock;
  const share = (value: number, total: number) => (total > 0 ? value / total : 0);
  const distribution = Array.from({ length: bins + 1 }, (_, n) => share(station.timeAt[n] ?? 0, T));
  return {
    L: share(station.areaN, T),
    Lq: share(station.areaQ, T),
    W: share(station.sumSojourn, station.departures),
    Wq: share(station.sumWait, station.started),
    utilization: Number.isFinite(servers) ? share(station.areaBusy, servers * T) : 0,
    pWait: share(station.waited, station.arrivals),
    blockedShare: share(station.blocked, station.arrivals + station.blocked),
    distribution,
  };
}

/** Time of the most recent rejected arrival in the event log. */
export function lastBlockedTime(sim: QueueNetwork): number | null {
  for (let i = sim.log.length - 1; i >= 0; i -= 1) {
    const event = sim.log[i];
    if (event?.blocked) return event.time;
  }
  return null;
}

/** System count path for charts, thinned to at most `limit` change points. */
export function pathPoints(sim: QueueNetwork, limit = 3000): { x: number; y: number }[] {
  const stride = Math.max(1, Math.ceil(sim.path.length / limit));
  const points: { x: number; y: number }[] = [];
  for (let i = 0; i < sim.path.length; i += stride) {
    const p = sim.path[i];
    if (p) points.push({ x: p.t, y: p.n });
  }
  points.push({ x: sim.clock, y: sim.inSystem });
  return points;
}

/** Smallest n with P(N > n) below `tail`, from a probability function. */
export function displayRange(probability: (n: number) => number, tail = 0.005, cap = 40): number {
  let cumulative = 0;
  for (let n = 0; n < cap; n += 1) {
    cumulative += probability(n);
    if (1 - cumulative < tail) return Math.max(6, n);
  }
  return cap;
}
