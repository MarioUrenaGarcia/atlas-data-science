import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  compoundPoissonMoments,
  countUpTo,
  coveringIntervals,
  hawkesBranchingRatio,
  INTENSITY_IDS,
  intensityProfile,
  INTERARRIVAL_IDS,
  interarrivalLaw,
  JUMP_IDS,
  jumpLaw,
  hawkesIntensity,
  hawkesStationaryRate,
  integrate,
  interarrivalTimes,
  lengthBiasedMean,
  poissonArrivals,
  renewalArrivals,
  renewalFunction,
  simulateHawkes,
  thinnedArrivals,
} from '../../../src/lib/stochastic/pointProcesses.ts';

function meanVariance(values: readonly number[]): { mean: number; variance: number } {
  const mean = values.reduce((total, v) => total + v, 0) / values.length;
  const variance = values.reduce((total, v) => total + (v - mean) ** 2, 0) / (values.length - 1);
  return { mean, variance };
}

describe('homogeneous Poisson process', () => {
  it('has Poisson(lambda t) counts: mean and variance equal lambda t', () => {
    const random = new Random(7);
    const counts = Array.from({ length: 4000 }, () => poissonArrivals(3, 2, random).length);
    const { mean, variance } = meanVariance(counts);
    expect(mean).toBeCloseTo(6, 0);
    expect(Math.abs(variance - 6)).toBeLessThan(0.5);
  });

  it('has exponential interarrival times with mean 1 / lambda', () => {
    const random = new Random(11);
    const gaps = interarrivalTimes(poissonArrivals(2, 5000, random));
    const { mean, variance } = meanVariance(gaps);
    expect(Math.abs(mean - 0.5)).toBeLessThan(0.02);
    expect(Math.abs(variance - 0.25)).toBeLessThan(0.02);
  });

  it('counts sorted times up to t', () => {
    expect(countUpTo([0.5, 1, 2, 3], 2)).toBe(3);
    expect(countUpTo([0.5, 1, 2, 3], 0.1)).toBe(0);
    expect(countUpTo([], 4)).toBe(0);
  });

  it('is reproducible for a fixed seed', () => {
    expect(poissonArrivals(1, 10, new Random(3))).toEqual(poissonArrivals(1, 10, new Random(3)));
  });
});

describe('thinning', () => {
  it('integrates with Simpson exactly for cubics', () => {
    expect(integrate((x) => x ** 3 - x, 0, 2, 10)).toBeCloseTo(2, 12);
    expect(integrate((x) => Math.sin(x), 0, Math.PI)).toBeCloseTo(2, 8);
  });

  it('keeps on average the integral of the intensity', () => {
    const intensity = (t: number) => 2 + 2 * Math.sin(t);
    const random = new Random(5);
    const counts = Array.from(
      { length: 3000 },
      () => thinnedArrivals(intensity, 4, 6, random).filter((c) => c.accepted).length,
    );
    const expected = integrate(intensity, 0, 6);
    const { mean, variance } = meanVariance(counts);
    expect(Math.abs(mean - expected)).toBeLessThan(0.2);
    expect(Math.abs(variance / mean - 1)).toBeLessThan(0.08);
  });
});

describe('compound Poisson', () => {
  it('matches E[S] = lambda t E[Y] and Var(S) = lambda t E[Y^2]', () => {
    const exact = compoundPoissonMoments(2, 3, 1.5, 1.5 * 1.5 * 2);
    expect(exact.mean).toBeCloseTo(9, 12);
    expect(exact.variance).toBeCloseTo(27, 12);
    const random = new Random(9);
    const totals = Array.from({ length: 6000 }, () =>
      poissonArrivals(2, 3, random).reduce((total) => total + random.exponential(1 / 1.5), 0),
    );
    const { mean, variance } = meanVariance(totals);
    expect(Math.abs(mean - 9)).toBeLessThan(0.15);
    expect(Math.abs(variance - 27) / 27).toBeLessThan(0.06);
  });
});

describe('renewal processes', () => {
  it('solves the renewal equation for exponential gaps: m(t) = lambda t', () => {
    const rate = 1.5;
    const m = renewalFunction((t) => 1 - Math.exp(-rate * t), 4, 400);
    expect(m[400]).toBeCloseTo(6, 2);
    expect(m[100]).toBeCloseTo(1.5, 2);
  });

  it('solves it for Erlang(2, lambda) gaps against the closed form', () => {
    const rate = 2;
    const exact = (t: number) => (rate * t) / 2 - 0.25 + Math.exp(-2 * rate * t) / 4;
    const m = renewalFunction((t) => 1 - Math.exp(-rate * t) * (1 + rate * t), 5, 500);
    expect(Math.abs((m[500] ?? 0) - exact(5))).toBeLessThan(1e-3);
    expect(Math.abs((m[100] ?? 0) - exact(1))).toBeLessThan(1e-3);
  });

  it('keeps the asymptote t / mu + (sigma^2 - mu^2) / (2 mu^2) for a bursty lognormal law', () => {
    const law = interarrivalLaw('lognormal', 1);
    const m = renewalFunction(law.cdf, 100, 400);
    // CV 2: sigma^2 = 4 mu^2, so the offset is (4 - 1) / 2 = 1.5.
    expect(Math.abs((m[400] ?? 0) - 101.5)).toBeLessThan(1.5);
  });

  it('satisfies N(t) / t to 1 / mu (elementary renewal theorem)', () => {
    const random = new Random(21);
    const arrivals = renewalArrivals(() => random.uniform(0, 4), 20000);
    expect(Math.abs(arrivals.length / 20000 - 0.5)).toBeLessThan(0.01);
  });

  it('finds the length-biased mean and the covering intervals', () => {
    expect(lengthBiasedMean(2, 4)).toBeCloseTo(4, 12);
    expect(lengthBiasedMean(3, 0)).toBeCloseTo(3, 12);
    expect(coveringIntervals([1, 3, 6], [2, 4, 0.5, 7])).toEqual([
      { start: 1, end: 3 },
      { start: 3, end: 6 },
      null,
      null,
    ]);
  });

  it('shows the inspection paradox for uniform gaps', () => {
    const random = new Random(4);
    const arrivals = renewalArrivals(() => random.uniform(0, 2), 50000);
    const inspections = Array.from({ length: 20000 }, () => random.uniform(10, 49990));
    const lengths = coveringIntervals(arrivals, inspections).flatMap((interval) =>
      interval ? [interval.end - interval.start] : [],
    );
    const { mean } = meanVariance(lengths);
    // E[X^2] / E[X] = (1 / 3 + 1) / 1 = 4 / 3 for Uniform(0, 2).
    expect(Math.abs(mean - 4 / 3)).toBeLessThan(0.02);
  });
});

describe('Hawkes process', () => {
  const parameters = { mu: 1, alpha: 0.8, beta: 2 };

  it('computes intensity, branching ratio and stationary rate', () => {
    expect(hawkesIntensity([], 3, parameters)).toBe(1);
    expect(hawkesIntensity([1], 2, parameters)).toBeCloseTo(1 + 0.8 * Math.exp(-2), 12);
    expect(hawkesBranchingRatio(parameters)).toBeCloseTo(0.4, 12);
    expect(hawkesStationaryRate(parameters)).toBeCloseTo(1 / 0.6, 12);
    expect(hawkesStationaryRate({ mu: 1, alpha: 3, beta: 2 })).toBe(Infinity);
  });

  it('produces events at the stationary rate mu / (1 - n)', () => {
    const random = new Random(12);
    const events = simulateHawkes(parameters, 20000, random, 200000);
    expect(Math.abs(events.length / 20000 - 1 / 0.6) / (1 / 0.6)).toBeLessThan(0.04);
    const sorted = events.every((event, i) => i === 0 || (events[i - 1]?.time ?? 0) <= event.time);
    expect(sorted).toBe(true);
    expect(events.every((event, i) => event.parent < i)).toBe(true);
  });
});

describe('families used by the visualizations', () => {
  it('interarrival laws have the requested mean and ordered variability', () => {
    const cv = INTERARRIVAL_IDS.map((id) => {
      const law = interarrivalLaw(id, 2);
      expect(law.mean).toBeCloseTo(2, 10);
      return Math.sqrt(law.variance) / law.mean;
    });
    expect(cv[0]).toBeCloseTo(1, 10);
    expect(cv[3]).toBeCloseTo(2, 10);
    expect(cv[4]).toBeLessThan(0.1);
  });

  it('intensity profiles stay below their bound', () => {
    for (const id of INTENSITY_IDS) {
      const profile = intensityProfile(id, 3, 10);
      for (let t = 0; t <= 10; t += 0.01) {
        expect(profile.intensity(t)).toBeLessThanOrEqual(profile.max + 1e-12);
        expect(profile.intensity(t)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('jump laws have the declared mean and variance', () => {
    const random = new Random(2);
    for (const id of JUMP_IDS) {
      const law = jumpLaw(id, 1.5);
      const draws = Array.from({ length: 20000 }, () => law.sample(random));
      const { mean, variance } = meanVariance(draws);
      expect(Math.abs(mean - law.mean)).toBeLessThan(0.05);
      expect(Math.abs(variance - law.variance)).toBeLessThan(0.05 * Math.max(1, law.variance));
    }
  });
});
