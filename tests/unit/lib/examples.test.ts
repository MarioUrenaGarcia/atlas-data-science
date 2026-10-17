import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { correlationAt, incrementCovariance } from '../../../src/lib/stochastic/foundations.ts';
import {
  fdCovariance,
  incrementProcessCovariance,
  simulateFdProcess,
  simulateIncrementProcess,
  simulateStationarityProcess,
  simulateToyProcess,
  stationarityDensity,
  stationarityMoments,
  TOY_PROCESS_IDS,
  toyTimes,
} from '../../../src/lib/stochastic/examples.ts';

function moments(values: readonly number[]) {
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  const v = values.reduce((a, b) => a + (b - m) ** 2, 0) / (values.length - 1);
  return { m, v };
}

describe('example processes', () => {
  it('produce paths on their grids with the right kind of states', () => {
    const random = new Random(1);
    for (const id of TOY_PROCESS_IDS) {
      const path = simulateToyProcess(id, random);
      expect(path.length).toBe(toyTimes(id).length);
      if (id === 'markov') expect([...path].every((v) => v >= 0 && v <= 2)).toBe(true);
      if (id === 'poisson')
        expect([...path].every((v, i) => i === 0 || v >= (path[i - 1] ?? 0))).toBe(true);
    }
  });

  it('same marginals, different joint laws', () => {
    expect(correlationAt(fdCovariance('browniano'), 0.25, 1)).toBeCloseTo(0.5, 12);
    expect(correlationAt(fdCovariance('raiz-por-normal'), 0.25, 1)).toBeCloseTo(1, 12);
    const times = [0, 0.25, 1];
    const random = new Random(4);
    const draws = Array.from({ length: 20000 }, () =>
      simulateFdProcess('browniano', times, random),
    );
    const { v } = moments(draws.map((d) => d[2] ?? 0));
    expect(Math.abs(v - 1)).toBeLessThan(0.04);
  });

  it('increments: independence and stationarity by process', () => {
    const square = incrementProcessCovariance('browniano-reloj-cuadratico');
    expect(incrementCovariance(square, 0, 0.5, 1, 1.5)).toBeCloseTo(0, 12);
    expect(incrementCovariance(square, 0, 0.5, 0, 0.5)).toBeCloseTo(0.25, 12);
    expect(incrementCovariance(square, 1, 1.5, 1, 1.5)).toBeCloseTo(1.25, 12);
    const poisson = incrementProcessCovariance('poisson');
    expect(incrementCovariance(poisson, 0, 0.5, 1, 1.5)).toBeCloseTo(0, 12);
    expect(incrementCovariance(poisson, 1, 1.5, 1, 1.5)).toBeCloseTo(1.5, 12);
    const times = Array.from({ length: 21 }, (_, i) => i / 10);
    const random = new Random(9);
    const paths = Array.from({ length: 20000 }, () =>
      simulateIncrementProcess('browniano-reloj-cuadratico', times, random),
    );
    const late = moments(paths.map((p) => (p[15] ?? 0) - (p[10] ?? 0)));
    expect(Math.abs(late.v - 1.25) / 1.25).toBeLessThan(0.04);
  });

  it('stationarity examples have their exact moments', () => {
    expect(stationarityMoments('ar1-desde-lejos', 0)).toEqual({ mean: 4, variance: 0 });
    expect(stationarityMoments('caminata-gaussiana', 8).variance).toBeCloseTo(2, 12);
    const random = new Random(2);
    const paths = Array.from({ length: 20000 }, () =>
      simulateStationarityProcess('alternante', 3, random),
    );
    for (const t of [0, 1]) {
      const { m, v } = moments(paths.map((p) => p[t] ?? 0));
      expect(Math.abs(m)).toBeLessThan(0.03);
      expect(Math.abs(v - 1)).toBeLessThan(0.04);
    }
    const phase = Array.from({ length: 20000 }, () =>
      simulateStationarityProcess('fase-aleatoria', 5, random),
    );
    expect(Math.abs(moments(phase.map((p) => p[5] ?? 0)).v - 1)).toBeLessThan(0.04);
    // The uniform density integrates to one on its support.
    expect(stationarityDensity('alternante', 1, 0) * 2 * Math.sqrt(3)).toBeCloseTo(1, 12);
  });
});
