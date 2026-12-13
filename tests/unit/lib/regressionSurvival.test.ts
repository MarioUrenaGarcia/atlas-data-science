import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  coxRegression,
  coxSurvival,
  cumulativeIncidence,
  kaplanMeier,
  logRank,
  medianSurvival,
  nelsonAalen,
  proportionalHazardsCheck,
  riskTable,
  schoenfeldResiduals,
  splitAtSwitch,
  stepValue,
  weibullAft,
  type SurvivalRecord,
} from '../../../src/lib/regression/survival.ts';

// Classic textbook sample: times with + marking censoring: 6, 6, 6, 6+, 7, 9+, 10, 10+, 11+, 13, 16.
const sample: SurvivalRecord[] = [
  [6, 1],
  [6, 1],
  [6, 1],
  [6, 0],
  [7, 1],
  [9, 0],
  [10, 1],
  [10, 0],
  [11, 0],
  [13, 1],
  [16, 1],
].map(([time, event]) => ({ time: time ?? 0, event: event ?? 0 }));

describe('Kaplan-Meier and Nelson-Aalen', () => {
  it('drops only at event times by the product limit', () => {
    const km = kaplanMeier(sample);
    expect(stepValue(km, 5)).toBe(1);
    expect(stepValue(km, 6)).toBeCloseTo(8 / 11, 12);
    expect(stepValue(km, 7)).toBeCloseTo((8 / 11) * (6 / 7), 12);
    expect(stepValue(km, 9)).toBeCloseTo((8 / 11) * (6 / 7), 12);
    expect(stepValue(km, 10)).toBeCloseTo((8 / 11) * (6 / 7) * (4 / 5), 12);
    expect(stepValue(km, 16)).toBe(0);
    expect(medianSurvival(km)).toBe(10);
  });

  it('computes the risk table and Greenwood errors', () => {
    const table = riskTable(sample);
    expect(table[0]).toEqual({ time: 6, atRisk: 11, events: 3, censored: 1 });
    const km = kaplanMeier(sample);
    const first = km[0];
    expect(first?.standardError).toBeCloseTo((8 / 11) * Math.sqrt(3 / (11 * 8)), 12);
  });

  it('sums d / n for the cumulative hazard', () => {
    const na = nelsonAalen(sample);
    expect(na[0]?.cumulativeHazard).toBeCloseTo(3 / 11, 12);
    expect(na[1]?.cumulativeHazard).toBeCloseTo(3 / 11 + 1 / 7, 12);
    expect(na[0]?.survival).toBeGreaterThan(kaplanMeier(sample)[0]?.survival ?? 1);
  });
});

describe('log-rank', () => {
  it('is zero for identical groups and large for well separated ones', () => {
    const same = [
      ...sample.map((d) => ({ ...d, group: 0 })),
      ...sample.map((d) => ({ ...d, group: 1 })),
    ];
    expect(logRank(same).statistic).toBeCloseTo(0, 10);
    const random = new Random(3);
    const separated = Array.from({ length: 80 }, (_, i) => ({
      time: random.exponential(i % 2 === 0 ? 1 : 0.25),
      event: 1,
      group: i % 2,
    }));
    const test = logRank(separated);
    expect(test.pValue).toBeLessThan(0.001);
    expect(test.observed.reduce((s, v) => s + v, 0)).toBeCloseTo(
      test.expected.reduce((s, v) => s + v, 0),
      8,
    );
  });
});

describe('Cox model', () => {
  const random = new Random(5);
  const data: SurvivalRecord[] = Array.from({ length: 300 }, () => {
    const x = random.normal(0, 1);
    const t = random.exponential(0.1 * Math.exp(0.7 * x));
    const c = random.uniform(0, 30);
    return { time: Math.min(t, c), event: t <= c ? 1 : 0, covariates: [x] };
  });
  const fit = coxRegression(data);

  it('recovers the log hazard ratio', () => {
    expect(fit.coefficients[0]).toBeCloseTo(0.7, 0);
    expect(Math.abs((fit.coefficients[0] ?? 0) - 0.7)).toBeLessThan(
      3 * (fit.standardErrors[0] ?? 0),
    );
    expect(fit.hazardRatios[0]).toBeCloseTo(Math.exp(fit.coefficients[0] ?? 0), 12);
  });

  it('gives lower survival to higher risk subjects', () => {
    const low = coxSurvival(fit, [-1]);
    const high = coxSurvival(fit, [1]);
    expect(high[50]?.survival).toBeLessThan(low[50]?.survival ?? 0);
  });

  it('shows no trend in the Schoenfeld residuals under proportional hazards', () => {
    const check = proportionalHazardsCheck(schoenfeldResiduals(data, fit));
    expect(check.pValue).toBeGreaterThan(0.01);
  });

  it('with no covariate effect, the partial likelihood score is zero at zero', () => {
    const flat = data.map((d) => ({ ...d, covariates: [0.5] }));
    expect(coxRegression(flat).coefficients[0] ?? 0).toBeCloseTo(0, 6);
  });
});

describe('other survival models', () => {
  it('recovers a Weibull AFT slope', () => {
    const random = new Random(9);
    const data = Array.from({ length: 400 }, () => {
      const x = random.uniform(0, 1);
      const w = Math.log(random.exponential(1));
      return { time: Math.exp(1 + 0.8 * x + 0.5 * w), event: 1, covariates: [x] };
    });
    const fit = weibullAft(data, 6000, 0.1);
    expect(fit.slope).toBeCloseTo(0.8, 0);
    expect(fit.scale).toBeCloseTo(0.5, 1);
  });

  it('keeps the cumulative incidences below one minus the overall survival', () => {
    const data = [
      { time: 1, event: 1, cause: 1 },
      { time: 2, event: 1, cause: 2 },
      { time: 3, event: 0, cause: 0 },
      { time: 4, event: 1, cause: 1 },
      { time: 5, event: 1, cause: 2 },
    ];
    const ci = cumulativeIncidence(data, 2);
    const last = ci[ci.length - 1]?.incidence ?? [];
    const km = kaplanMeier(data);
    expect((last[0] ?? 0) + (last[1] ?? 0)).toBeCloseTo(1 - (km[km.length - 1]?.survival ?? 0), 12);
  });

  it('splits follow up at a covariate switch', () => {
    const records = splitAtSwitch([
      { time: 10, event: 1, switchTime: 4 },
      { time: 3, event: 0, switchTime: 5 },
    ]);
    expect(records).toEqual([
      { time: 4, event: 0, entry: 0, covariates: [0] },
      { time: 10, event: 1, entry: 4, covariates: [1] },
      { time: 3, event: 0, entry: 0, covariates: [0] },
    ]);
  });
});
