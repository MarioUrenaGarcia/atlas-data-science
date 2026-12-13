import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { EventList } from '../../../src/lib/stochastic/eventList.ts';
import {
  drawFixed,
  drawFrom,
  QueueNetwork,
  singleQueue,
} from '../../../src/lib/stochastic/queueNetwork.ts';
import {
  erlangB,
  erlangC,
  jacksonJointProbability,
  jacksonNetwork,
  kingmanWait,
  mg1Metrics,
  mm1Metrics,
  mm1Probability,
  mmcMetrics,
  mmckDistribution,
  mmckMetrics,
  mmcProbability,
  mmInfinityMetrics,
  poissonProbability,
  trafficEquations,
} from '../../../src/lib/stochastic/queues.ts';
import {
  hyperexponentialPhases,
  sampleTime,
  squaredCv,
} from '../../../src/lib/stochastic/serviceTimes.ts';

describe('M/M/1 formulas', () => {
  it('matches the textbook values for lambda = 2, mu = 3', () => {
    const m = mm1Metrics(2, 3);
    expect(m).not.toBeNull();
    expect(m?.rho).toBeCloseTo(2 / 3, 12);
    expect(m?.L).toBeCloseTo(2, 12);
    expect(m?.Lq).toBeCloseTo(4 / 3, 12);
    expect(m?.W).toBeCloseTo(1, 12);
    expect(m?.Wq).toBeCloseTo(2 / 3, 12);
  });

  it('has no steady state when rho >= 1', () => {
    expect(mm1Metrics(3, 3)).toBeNull();
    expect(mm1Metrics(4, 3)).toBeNull();
  });

  it('has a geometric distribution that sums to one', () => {
    let total = 0;
    for (let n = 0; n < 400; n += 1) total += mm1Probability(0.8, n);
    expect(total).toBeCloseTo(1, 10);
    expect(mm1Probability(0.8, 0)).toBeCloseTo(0.2, 12);
  });
});

describe('Erlang formulas and M/M/c', () => {
  it('computes Erlang B by recursion', () => {
    expect(erlangB(1, 1)).toBeCloseTo(0.5, 12);
    expect(erlangB(2, 1)).toBeCloseTo(0.2, 12);
  });

  it('computes Erlang C for M/M/2 with a = 1', () => {
    expect(erlangC(2, 1)).toBeCloseTo(1 / 3, 12);
    const m = mmcMetrics(1, 1, 2);
    expect(m?.Lq).toBeCloseTo(1 / 3, 12);
    expect(m?.L).toBeCloseTo(4 / 3, 12);
    expect(m?.W).toBeCloseTo(4 / 3, 12);
  });

  it('reduces to M/M/1 with one server', () => {
    const a = mmcMetrics(2, 3, 1);
    const b = mm1Metrics(2, 3);
    expect(a?.L).toBeCloseTo(b?.L ?? 0, 12);
    expect(a?.Wq).toBeCloseTo(b?.Wq ?? 0, 12);
    expect(mmcProbability(2, 3, 1, 4)).toBeCloseTo(mm1Probability(2 / 3, 4), 12);
  });

  it('has probabilities that sum to one and agree with Erlang C', () => {
    let total = 0;
    let waiting = 0;
    for (let n = 0; n < 600; n += 1) {
      const p = mmcProbability(7, 1, 9, n);
      total += p;
      if (n >= 9) waiting += p;
    }
    expect(total).toBeCloseTo(1, 10);
    expect(waiting).toBeCloseTo(erlangC(9, 7), 10);
  });

  it('handles finite capacity M/M/c/K', () => {
    const p = mmckDistribution(1, 1, 1, 2);
    p.forEach((value) => expect(value).toBeCloseTo(1 / 3, 12));
    const m = mmckMetrics(1, 1, 1, 2);
    expect(m.pBlock).toBeCloseTo(1 / 3, 12);
    expect(m.L).toBeCloseTo(1, 12);
    expect(m.lambdaEff).toBeCloseTo(2 / 3, 12);
    expect(m.W).toBeCloseTo(1.5, 12);
  });

  it('gives Poisson counts for M/M/infinity', () => {
    expect(mmInfinityMetrics(3, 0.5).L).toBeCloseTo(6, 12);
    expect(poissonProbability(2, 3)).toBeCloseTo((Math.exp(-2) * 8) / 6, 12);
  });
});

describe('Pollaczek-Khinchine and Kingman', () => {
  it('halves the M/M/1 wait for deterministic service', () => {
    const md1 = mg1Metrics(0.5, 1, 0);
    const mm1 = mg1Metrics(0.5, 1, 1);
    expect(mm1?.Wq).toBeCloseTo(mm1Metrics(0.5, 1)?.Wq ?? 0, 12);
    expect(md1?.Wq).toBeCloseTo(0.5, 12);
    expect(mg1Metrics(1, 1, 0)).toBeNull();
  });

  it('agrees with Kingman for Poisson arrivals', () => {
    expect(kingmanWait(0.7, 1, 1, 3)).toBeCloseTo(mg1Metrics(0.7, 1, 3)?.Wq ?? 0, 12);
  });
});

describe('Jackson networks', () => {
  it('solves the traffic equations of a tandem and of a feedback loop', () => {
    const tandem = trafficEquations(
      [1, 0],
      [
        [0, 1],
        [0, 0],
      ],
    );
    expect(tandem[0]).toBeCloseTo(1, 12);
    expect(tandem[1]).toBeCloseTo(1, 12);
    expect(trafficEquations([1], [[0.5]])[0]).toBeCloseTo(2, 12);
  });

  it('solves a three-station network', () => {
    const routing = [
      [0, 0.6, 0.4],
      [0, 0, 0.5],
      [0.2, 0, 0],
    ];
    const lambda = trafficEquations([2, 0, 0], routing);
    // lambda1 = 2 + 0.2 lambda3, lambda2 = 0.6 lambda1, lambda3 = 0.4 lambda1 + 0.5 lambda2.
    const l1 = lambda[0] ?? 0;
    expect(lambda[1]).toBeCloseTo(0.6 * l1, 10);
    expect(lambda[2]).toBeCloseTo(0.7 * l1, 10);
    expect(l1).toBeCloseTo(2 + 0.2 * 0.7 * l1, 10);
  });

  it('uses the product form', () => {
    const stations = [
      { external: 1, mu: 2, servers: 1 },
      { external: 0, mu: 4, servers: 1 },
    ];
    const routing = [
      [0, 1],
      [0, 0],
    ];
    const result = jacksonNetwork(stations, routing);
    expect(result.stable).toBe(true);
    expect(result.L).toBeCloseTo(1 + 1 / 3, 12);
    expect(result.W).toBeCloseTo(4 / 3, 12);
    expect(jacksonJointProbability(stations, result.lambda, [0, 0])).toBeCloseTo(0.5 * 0.75, 12);
  });
});

describe('time families', () => {
  it('builds a balanced hyperexponential with the requested variability', () => {
    const { p, rate1, rate2 } = hyperexponentialPhases(2, 4);
    expect(p / rate1 + (1 - p) / rate2).toBeCloseTo(2, 12);
    const second = (2 * p) / rate1 ** 2 + (2 * (1 - p)) / rate2 ** 2;
    expect(second / 4 - 1).toBeCloseTo(4, 10);
  });

  it('samples with the right mean and coefficient of variation', () => {
    const random = new Random(5);
    for (const spec of [
      { kind: 'M' as const, mean: 2 },
      { kind: 'E' as const, mean: 2, phases: 4 },
      { kind: 'H' as const, mean: 2, scv: 4 },
    ]) {
      const n = 200000;
      let s = 0;
      let s2 = 0;
      for (let i = 0; i < n; i += 1) {
        const x = sampleTime(spec, random);
        s += x;
        s2 += x * x;
      }
      const m = s / n;
      expect(m).toBeCloseTo(2, 1);
      expect((s2 / n - m * m) / (m * m)).toBeCloseTo(squaredCv(spec), 0);
    }
  });
});

describe('event list', () => {
  it('returns events by time and then by scheduling order', () => {
    const list = new EventList<string>();
    list.schedule(3, 'c');
    list.schedule(1, 'a');
    list.schedule(2, 'b');
    list.schedule(1, 'a2');
    expect(list.sorted().map((e) => e.data)).toEqual(['a', 'a2', 'b', 'c']);
    expect([list.pop()?.data, list.pop()?.data, list.pop()?.data, list.pop()?.data]).toEqual([
      'a',
      'a2',
      'b',
      'c',
    ]);
    expect(list.pop()).toBeUndefined();
  });
});

describe('queue simulation', () => {
  it('replays a hand-computed single-server example', () => {
    // Arrivals at 1, 2, 6; services 3, 2, 1. Departures at 4, 6 and 7.
    const sim = singleQueue({
      arrival: drawFixed([1, 1, 4]),
      service: drawFixed([3, 2, 1]),
      servers: 1,
      maxArrivals: 3,
      seed: 1,
    });
    while (!sim.finished) sim.step();
    expect(sim.records.map((r) => [r.arrival, r.departure])).toEqual([
      [1, 4],
      [2, 6],
      [6, 7],
    ]);
    expect(sim.stations[0]?.sumWait).toBeCloseTo(2, 12);
    // Area under N(t): 1 on [1,2], 2 on [2,4], 1 on [4,6], 1 on [6,7] = 1 + 4 + 2 + 1.
    expect(sim.areaSystem).toBeCloseTo(8, 12);
    expect(sim.sumSystemTime).toBeCloseTo(8, 12);
  });

  it('reproduces M/M/1 averages and Little law', () => {
    const sim = singleQueue({
      arrival: { kind: 'M', mean: 2 },
      service: { kind: 'M', mean: 1 },
      servers: 1,
      maxArrivals: 200000,
      seed: 11,
    });
    while (!sim.finished) sim.step();
    const T = sim.clock;
    const L = sim.areaSystem / T;
    const W = sim.sumSystemTime / sim.completed;
    expect(L).toBeCloseTo(1, 1);
    expect(W).toBeCloseTo(2, 1);
    expect(L).toBeCloseTo((sim.completed / T) * W, 6);
    const p0 = (sim.stations[0]?.timeAt[0] ?? 0) / T;
    expect(p0).toBeCloseTo(0.5, 1);
  });

  it('reproduces Erlang C in M/M/3', () => {
    const sim = singleQueue({
      arrival: { kind: 'M', mean: 1 / 2.4 },
      service: { kind: 'M', mean: 1 },
      servers: 3,
      maxArrivals: 200000,
      seed: 3,
    });
    while (!sim.finished) sim.step();
    const s = sim.stations[0];
    const theory = mmcMetrics(2.4, 1, 3);
    expect((s?.waited ?? 0) / (s?.arrivals ?? 1)).toBeCloseTo(theory?.pWait ?? 0, 1);
    expect((s?.sumWait ?? 0) / (s?.started ?? 1)).toBeCloseTo(theory?.Wq ?? 0, 1);
  });

  it('never queues with infinitely many servers', () => {
    const sim = singleQueue({
      arrival: { kind: 'M', mean: 0.25 },
      service: { kind: 'D', mean: 2 },
      servers: Number.POSITIVE_INFINITY,
      maxArrivals: 50000,
      seed: 4,
    });
    while (!sim.finished) sim.step();
    expect(sim.stations[0]?.sumWait).toBe(0);
    expect(sim.areaSystem / sim.clock).toBeCloseTo(8, 0);
  });

  it('blocks arrivals at capacity', () => {
    const sim = singleQueue({
      arrival: { kind: 'M', mean: 1 },
      service: { kind: 'M', mean: 1 },
      servers: 1,
      capacity: 2,
      maxArrivals: 100000,
      seed: 8,
    });
    while (!sim.finished) sim.step();
    const s = sim.stations[0];
    expect((s?.blocked ?? 0) / sim.externalArrivals).toBeCloseTo(1 / 3, 1);
  });

  it('simulates a tandem Jackson network', () => {
    const sim = new QueueNetwork({
      stations: [
        { servers: 1, capacity: Infinity, service: drawFrom({ kind: 'M', mean: 0.5 }) },
        { servers: 1, capacity: Infinity, service: drawFrom({ kind: 'M', mean: 0.25 }) },
      ],
      arrivals: [drawFrom({ kind: 'M', mean: 1 }), null],
      routing: [
        [0, 1],
        [0, 0],
      ],
      maxArrivals: 150000,
      jointSize: 4,
      seed: 21,
    });
    while (!sim.finished) sim.step();
    const L = sim.areaSystem / sim.clock;
    expect(L).toBeCloseTo(4 / 3, 1);
    const p00 = (sim.joint?.[0] ?? 0) / sim.clock;
    expect(p00).toBeCloseTo(0.375, 1);
  });
});
