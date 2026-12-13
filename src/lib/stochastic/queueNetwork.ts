import { Random } from '../random/index.ts';
import { EventList } from './eventList.ts';
import { sampleTime, type TimeSpec } from './serviceTimes.ts';

/**
 * Discrete-event simulation of a network of queues. A single queue is the
 * network with one station and no routing. The clock jumps from event to
 * event (external arrivals and service completions); between events the
 * state is constant, so time averages are exact areas under step functions.
 */

/** Draws the next time; `index` counts draws of that stream, for replaying fixed data. */
export type TimeDraw = (random: Random, index: number) => number;

export interface StationConfig {
  /** Number of servers; Infinity gives an M/G/infinity station. */
  servers: number;
  /** Maximum customers at the station, in service or waiting; Infinity if unlimited. */
  capacity: number;
  service: TimeDraw;
}

export interface NetworkConfig {
  stations: StationConfig[];
  /** External interarrival time of each station, or null when it receives none. */
  arrivals: (TimeDraw | null)[];
  /** routing[i][j]: probability of moving from i to j; the missing mass leaves. */
  routing?: number[][];
  /** External arrivals stop after this many, counted over all stations. */
  maxArrivals: number;
  /** Largest count tracked in the time-in-state histogram of each station. */
  histogramSize?: number;
  /** Largest count per station tracked in the joint histogram of stations 0 and 1. */
  jointSize?: number;
  /** Keeps the system-count path while it has fewer points than this. */
  pathLimit?: number;
  /** Keeps arrival and departure times of this many first customers. */
  recordLimit?: number;
  seed: number;
}

export type QueueEventKind = 'arrival' | 'departure';

export interface QueueEvent {
  kind: QueueEventKind;
  station: number;
  /** Customer leaving, for departures; arrivals get their id when processed. */
  customer: number;
}

/** What happened at one processed event, for step-by-step displays. */
export interface ProcessedEvent {
  time: number;
  kind: QueueEventKind;
  station: number;
  customer: number;
  /** Station the customer moved to after a departure, or -1 if it left. */
  routedTo: number;
  /** True when the arrival found the station full and was lost. */
  blocked: boolean;
  /** Number in the system before and after the event. */
  before: number;
  after: number;
}

export interface StationState {
  /** Customers waiting, in order of arrival. */
  queue: number[];
  /** Customers in service with their completion times. */
  inService: { customer: number; start: number; end: number; server: number }[];
  /** Areas under the count, queue length and busy servers. */
  areaN: number;
  areaQ: number;
  areaBusy: number;
  arrivals: number;
  blocked: number;
  departures: number;
  /** Customers that started service, with the sum of their waits. */
  started: number;
  sumWait: number;
  /** Customers that found every server busy on arrival. */
  waited: number;
  sumSojourn: number;
  /** Waits of the first customers served here, in order of service start. */
  waits: number[];
  /** Time spent with exactly n customers, the last cell gathering larger counts. */
  timeAt: Float64Array;
}

export interface CustomerRecord {
  id: number;
  arrival: number;
  /** Start of the first service, so arrival to start is the first wait. */
  start: number;
  departure: number;
}

const DEFAULT_HISTOGRAM = 60;
const DEFAULT_PATH_LIMIT = 40000;
const DEFAULT_RECORD_LIMIT = 4000;

export class QueueNetwork {
  readonly config: NetworkConfig;
  readonly stations: StationState[];
  clock = 0;
  /** External arrival attempts, accepted or not. */
  externalArrivals = 0;
  /** Customers that entered the network. */
  entered = 0;
  completed = 0;
  inSystem = 0;
  areaSystem = 0;
  sumSystemTime = 0;
  sumSystemWait = 0;
  /** Change points (time, count) of the number in the whole system. */
  readonly path: { t: number; n: number }[] = [{ t: 0, n: 0 }];
  readonly records: CustomerRecord[] = [];
  readonly joint: Float64Array | null;
  readonly log: ProcessedEvent[] = [];
  private readonly events = new EventList<QueueEvent>();
  private readonly random: Random;
  private readonly systemArrival = new Map<number, number>();
  private readonly stationArrival = new Map<number, number>();
  private readonly waitSoFar = new Map<number, number>();
  private readonly firstStart = new Map<number, number>();
  private readonly arrivalDraws: number[];
  private readonly serviceDraws: number[];

  constructor(config: NetworkConfig) {
    this.config = config;
    this.random = new Random(config.seed);
    const size = (config.histogramSize ?? DEFAULT_HISTOGRAM) + 1;
    this.stations = config.stations.map(() => ({
      queue: [],
      inService: [],
      areaN: 0,
      areaQ: 0,
      areaBusy: 0,
      arrivals: 0,
      blocked: 0,
      departures: 0,
      started: 0,
      sumWait: 0,
      waited: 0,
      sumSojourn: 0,
      waits: [],
      timeAt: new Float64Array(size),
    }));
    const jointSize = config.jointSize ?? 0;
    this.joint =
      jointSize > 0 && config.stations.length >= 2 ? new Float64Array((jointSize + 1) ** 2) : null;
    this.arrivalDraws = config.stations.map(() => 0);
    this.serviceDraws = config.stations.map(() => 0);
    config.arrivals.forEach((draw, station) => {
      if (draw) this.scheduleArrival(station, 0);
    });
  }

  /** Time of the next pending event, or Infinity when none remains. */
  nextEventTime(): number {
    return this.events.peek()?.time ?? Number.POSITIVE_INFINITY;
  }

  /** Pending events in processing order. */
  pendingEvents(): { time: number; event: QueueEvent }[] {
    return this.events.sorted().map((item) => ({ time: item.time, event: item.data }));
  }

  /** True once no external arrival remains scheduled. */
  get arrivalsExhausted(): boolean {
    return this.externalArrivals >= this.config.maxArrivals;
  }

  /** True when arrivals are over and every customer has left. */
  get finished(): boolean {
    return this.events.size === 0;
  }

  /** Processes every event up to time t and moves the clock to t. */
  advanceTo(t: number): void {
    while (this.events.size > 0 && (this.events.peek()?.time ?? Infinity) <= t) this.step();
    if (t > this.clock && Number.isFinite(t)) this.accumulate(t);
  }

  /** Processes exactly one event, moving the clock to its time. */
  step(): ProcessedEvent | null {
    const item = this.events.pop();
    if (!item) return null;
    this.accumulate(item.time);
    const before = this.inSystem;
    const { kind, station } = item.data;
    let record: ProcessedEvent;
    if (kind === 'arrival') {
      const id = this.externalArrivals;
      this.externalArrivals += 1;
      if (this.externalArrivals < this.config.maxArrivals) this.scheduleArrival(station, this.clock);
      const accepted = this.enterStation(station, id, true);
      record = {
        time: this.clock,
        kind,
        station,
        customer: id,
        routedTo: -1,
        blocked: !accepted,
        before,
        after: this.inSystem,
      };
    } else {
      const routedTo = this.completeService(station, item.data.customer);
      record = {
        time: this.clock,
        kind,
        station,
        customer: item.data.customer,
        routedTo,
        blocked: false,
        before,
        after: this.inSystem,
      };
    }
    if (this.path.length < (this.config.pathLimit ?? DEFAULT_PATH_LIMIT) && before !== this.inSystem)
      this.path.push({ t: this.clock, n: this.inSystem });
    this.log.push(record);
    if (this.log.length > 60) this.log.shift();
    return record;
  }

  /** Number at each station. */
  counts(): number[] {
    return this.stations.map((s) => s.queue.length + s.inService.length);
  }

  private scheduleArrival(station: number, now: number): void {
    const draw = this.config.arrivals[station];
    if (!draw) return;
    const index = this.arrivalDraws[station] ?? 0;
    this.arrivalDraws[station] = index + 1;
    this.events.schedule(now + draw(this.random, index), { kind: 'arrival', station, customer: -1 });
  }

  private accumulate(t: number): void {
    const dt = t - this.clock;
    if (dt > 0) {
      this.areaSystem += dt * this.inSystem;
      const counts: number[] = [];
      for (const s of this.stations) {
        const n = s.queue.length + s.inService.length;
        counts.push(n);
        s.areaN += dt * n;
        s.areaQ += dt * s.queue.length;
        s.areaBusy += dt * s.inService.length;
        const cell = Math.min(n, s.timeAt.length - 1);
        s.timeAt[cell] = (s.timeAt[cell] ?? 0) + dt;
      }
      if (this.joint) {
        const side = Math.round(Math.sqrt(this.joint.length));
        const a = Math.min(counts[0] ?? 0, side - 1);
        const b = Math.min(counts[1] ?? 0, side - 1);
        this.joint[a * side + b] = (this.joint[a * side + b] ?? 0) + dt;
      }
    }
    this.clock = Math.max(this.clock, t);
  }

  /** Returns false when the station is full and the customer is lost. */
  private enterStation(station: number, id: number, external: boolean): boolean {
    const s = this.stations[station] as StationState;
    const config = this.config.stations[station] as StationConfig;
    if (s.queue.length + s.inService.length >= config.capacity) {
      s.blocked += 1;
      if (!external) this.leaveSystem(id);
      return false;
    }
    if (external) {
      this.entered += 1;
      this.inSystem += 1;
      this.systemArrival.set(id, this.clock);
      this.waitSoFar.set(id, 0);
    }
    s.arrivals += 1;
    this.stationArrival.set(id, this.clock);
    if (s.inService.length < config.servers) this.startService(station, id);
    else {
      s.waited += 1;
      s.queue.push(id);
    }
    return true;
  }

  private startService(station: number, id: number): void {
    const s = this.stations[station] as StationState;
    const config = this.config.stations[station] as StationConfig;
    const wait = this.clock - (this.stationArrival.get(id) ?? this.clock);
    s.started += 1;
    s.sumWait += wait;
    if (s.waits.length < (this.config.recordLimit ?? DEFAULT_RECORD_LIMIT)) s.waits.push(wait);
    if (!this.firstStart.has(id)) this.firstStart.set(id, this.clock);
    this.waitSoFar.set(id, (this.waitSoFar.get(id) ?? 0) + wait);
    const index = this.serviceDraws[station] ?? 0;
    this.serviceDraws[station] = index + 1;
    const end = this.clock + config.service(this.random, index);
    // Lowest free server, so that displays can keep each server in place.
    let server = 0;
    while (s.inService.some((entry) => entry.server === server)) server += 1;
    s.inService.push({ customer: id, start: this.clock, end, server });
    this.events.schedule(end, { kind: 'departure', station, customer: id });
  }

  /** Ends a service, starts the next one and routes the customer. Returns the destination or -1. */
  private completeService(station: number, id: number): number {
    const s = this.stations[station] as StationState;
    s.inService = s.inService.filter((entry) => entry.customer !== id);
    s.departures += 1;
    s.sumSojourn += this.clock - (this.stationArrival.get(id) ?? this.clock);
    const next = s.queue.shift();
    if (next !== undefined) this.startService(station, next);
    const row = this.config.routing?.[station];
    let destination = -1;
    if (row) {
      const u = this.random.next();
      let cumulative = 0;
      for (let j = 0; j < row.length; j += 1) {
        cumulative += row[j] ?? 0;
        if (u < cumulative) {
          destination = j;
          break;
        }
      }
    }
    if (destination >= 0) {
      this.enterStation(destination, id, false);
      return destination;
    }
    this.leaveSystem(id);
    return -1;
  }

  private leaveSystem(id: number): void {
    const arrival = this.systemArrival.get(id) ?? this.clock;
    this.inSystem -= 1;
    this.completed += 1;
    this.sumSystemTime += this.clock - arrival;
    this.sumSystemWait += this.waitSoFar.get(id) ?? 0;
    if (this.records.length < (this.config.recordLimit ?? DEFAULT_RECORD_LIMIT))
      this.records.push({
        id,
        arrival,
        start: this.firstStart.get(id) ?? this.clock,
        departure: this.clock,
      });
    this.systemArrival.delete(id);
    this.stationArrival.delete(id);
    this.waitSoFar.delete(id);
    this.firstStart.delete(id);
  }

  /** Customers still in the network with their arrival and first service start (NaN if waiting). */
  openCustomers(): { id: number; arrival: number; start: number }[] {
    return [...this.systemArrival.entries()].map(([id, arrival]) => ({
      id,
      arrival,
      start: this.firstStart.get(id) ?? Number.NaN,
    }));
  }
}

/** Draw that samples a family from serviceTimes. */
export function drawFrom(spec: TimeSpec): TimeDraw {
  return (random) => sampleTime(spec, random);
}

/** Draw that replays fixed values, cycling if more are requested. */
export function drawFixed(values: readonly number[]): TimeDraw {
  return (_random, index) => values[index % values.length] ?? 0;
}

export interface SingleQueueOptions {
  arrival: TimeSpec | TimeDraw;
  service: TimeSpec | TimeDraw;
  servers: number;
  capacity?: number;
  maxArrivals: number;
  seed: number;
  histogramSize?: number;
  pathLimit?: number;
  recordLimit?: number;
}

/** Convenience constructor for a single station fed by one arrival stream. */
export function singleQueue(options: SingleQueueOptions): QueueNetwork {
  const asDraw = (value: TimeSpec | TimeDraw) =>
    typeof value === 'function' ? value : drawFrom(value);
  return new QueueNetwork({
    stations: [
      {
        servers: options.servers,
        capacity: options.capacity ?? Number.POSITIVE_INFINITY,
        service: asDraw(options.service),
      },
    ],
    arrivals: [asDraw(options.arrival)],
    maxArrivals: options.maxArrivals,
    histogramSize: options.histogramSize,
    pathLimit: options.pathLimit,
    recordLimit: options.recordLimit,
    seed: options.seed,
  });
}
