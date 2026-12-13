import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  aliases,
  allEffects,
  bernoulliLogLikelihoodRatio,
  blockedAnova,
  centralComposite,
  completelyRandomized,
  coordinateExchange,
  cupedTheta,
  dCriterion,
  definingRelation,
  effectEstimate,
  experimentDays,
  fractionalFactorial,
  fullFactorial,
  leastSquares,
  minimumDetectableEffect,
  multiplyWords,
  predictionVariance,
  predictionVarianceFunction,
  relativeLift,
  randomizedBlocks,
  randomLatinSquare,
  resolution,
  sampleRatioTest,
  sequentialBoundary,
  splitPlot,
  sprtLimits,
  stationaryPoint,
  twoProportionTest,
  twoSamplePower,
  twoSampleSize,
} from '../../../src/lib/experiments/index.ts';

describe('field designs', () => {
  it('assign each treatment the right number of times', () => {
    const crd = completelyRandomized(12, 3, new Random(1));
    expect([0, 1, 2].map((t) => crd.filter((x) => x === t).length)).toEqual([4, 4, 4]);
    const rcbd = randomizedBlocks(4, 3, new Random(2));
    for (let b = 0; b < 4; b += 1) expect(new Set(rcbd.slice(3 * b, 3 * b + 3)).size).toBe(3);
  });

  it('builds Latin squares', () => {
    const t = 5;
    const sq = randomLatinSquare(t, new Random(3));
    for (let i = 0; i < t; i += 1) {
      expect(new Set(sq.slice(i * t, i * t + t)).size).toBe(t);
      expect(new Set(Array.from({ length: t }, (_, r) => sq[r * t + i])).size).toBe(t);
    }
  });

  it('split plots keep whole-plot levels together', () => {
    const { whole, sub } = splitPlot(2, 3, 2, new Random(4));
    expect(whole).toHaveLength(12);
    for (let i = 0; i < 12; i += 2) expect(whole[i]).toBe(whole[i + 1]);
    expect(new Set(sub)).toEqual(new Set([0, 1]));
  });

  it('anova partitions the total sum of squares', () => {
    const y = [5, 6, 7, 6, 7, 9, 8, 9, 10];
    const labels = [0, 1, 2, 0, 1, 2, 0, 1, 2];
    const rows = blockedAnova(y, labels, 3, { rows: 3 });
    const total = rows.find((r) => r.source === 'Total')!.ss;
    const parts = rows.filter((r) => r.source !== 'Total').reduce((a, r) => a + r.ss, 0);
    expect(parts).toBeCloseTo(total, 10);
    expect(rows.find((r) => r.source === 'Error')!.df).toBe(4);
  });
});

describe('factorial designs', () => {
  it('estimates effects exactly from a known model', () => {
    const design = fullFactorial(3);
    const y = design.map(([a = 0, b = 0, c = 0]) => 10 + 3 * a - 2 * b + 1.5 * a * b + 0 * c);
    expect(effectEstimate(design, y, 'A')).toBeCloseTo(6, 10);
    expect(effectEstimate(design, y, 'B')).toBeCloseTo(-4, 10);
    expect(effectEstimate(design, y, 'AB')).toBeCloseTo(3, 10);
    expect(effectEstimate(design, y, 'C')).toBeCloseTo(0, 10);
    expect(allEffects(3)).toEqual(['A', 'B', 'C', 'AB', 'AC', 'BC', 'ABC']);
  });

  it('computes defining relations, aliases and resolution', () => {
    expect(multiplyWords('AB', 'BC')).toBe('AC');
    expect(definingRelation(['D=ABC'])).toEqual(['ABCD']);
    expect(resolution(['D=ABC'])).toBe(4);
    expect(aliases('A', ['D=ABC'])).toEqual(['BCD']);
    expect(resolution(['D=AB', 'E=AC'])).toBe(3);
    expect(definingRelation(['D=AB', 'E=AC'])).toEqual(['ABD', 'ACE', 'BCDE']);
    const frac = fractionalFactorial(4, ['D=ABC']);
    expect(frac).toHaveLength(8);
    frac.forEach(([a = 0, b = 0, c = 0, d = 0]) => expect(d).toBe(a * b * c));
  });
});

describe('response surfaces', () => {
  it('fits a quadratic exactly on a central composite design', () => {
    const { points } = centralComposite(Math.SQRT2, 3);
    const truth = (p: { x1: number; x2: number }) =>
      50 + 4 * p.x1 - 3 * p.x2 - 2 * p.x1 ** 2 - p.x2 ** 2 + 0.5 * p.x1 * p.x2;
    const b = leastSquares('cuadratico', points, points.map(truth))!;
    expect(b[0]).toBeCloseTo(50, 8);
    expect(b[5]).toBeCloseTo(0.5, 8);
    const s = stationaryPoint([50, 4, -3, -2, -1, 0.5])!;
    expect(4 - 4 * s.x1 + 0.5 * s.x2).toBeCloseTo(0, 8);
  });

  it('D-optimal search reaches the corners for a first-order model', () => {
    const start = [
      { x1: 0, x2: 0 },
      { x1: 0.5, x2: 0 },
      { x1: 0, x2: 0.5 },
      { x1: -0.5, x2: -0.5 },
    ];
    const history = coordinateExchange('lineal', start, [-1, -0.5, 0, 0.5, 1], 5);
    const final = history[history.length - 1]!;
    expect(dCriterion('lineal', final)).toBeCloseTo(64, 6);
    expect(predictionVariance('lineal', final, { x1: 0, x2: 0 })).toBeCloseTo(1, 8);
  });

  it('evaluates the prediction variance with a single inverse', () => {
    const corners = [
      { x1: -1, x2: -1 },
      { x1: 1, x2: -1 },
      { x1: -1, x2: 1 },
      { x1: 1, x2: 1 },
    ];
    const varianceAt = predictionVarianceFunction('lineal', corners);
    expect(varianceAt({ x1: 1, x2: 1 })).toBeCloseTo(3, 10);
    expect(varianceAt({ x1: 0.5, x2: -0.2 })).toBeCloseTo(
      predictionVariance('lineal', corners, { x1: 0.5, x2: -0.2 }),
      12,
    );
    const singular = predictionVarianceFunction('lineal', [corners[0]!, corners[0]!, corners[1]!]);
    expect(singular({ x1: 0, x2: 0 })).toBe(Infinity);
  });
});

describe('power and sample size', () => {
  it('matches textbook values', () => {
    expect(twoSampleSize(0.5, 1, 0.05, 0.8)).toBe(63);
    expect(twoSamplePower(0.5, 1, 63, 0.05)).toBeCloseTo(0.8, 2);
    expect(minimumDetectableEffect(1, 63, 0.05, 0.8)).toBeCloseTo(0.5, 2);
    expect(twoSamplePower(0, 1, 50, 0.05)).toBeCloseTo(0.05, 6);
    expect(experimentDays(10000, 2000, 0.5)).toBe(20);
  });
});

describe('A/B testing', () => {
  it('runs the two-proportion test', () => {
    const t = twoProportionTest(100, 1000, 130, 1000);
    expect(t.difference).toBeCloseTo(0.03, 10);
    expect(t.z).toBeCloseTo(2.098, 2);
    expect(t.pValue).toBeCloseTo(0.0359, 3);
  });

  it('detects sample ratio mismatch', () => {
    expect(sampleRatioTest([5000, 5000], [1, 1]).pValue).toBeCloseTo(1, 6);
    expect(sampleRatioTest([5100, 4900], [1, 1]).chi2).toBeCloseTo(4, 6);
    expect(sampleRatioTest([5100, 4900], [1, 1]).pValue).toBeCloseTo(0.0455, 3);
  });

  it('sequential boundaries and SPRT limits', () => {
    expect(sequentialBoundary('pocock', 5, 2)).toBeCloseTo(2.413, 3);
    expect(sequentialBoundary('obrien-fleming', 5, 5)).toBeCloseTo(2.04, 3);
    expect(sequentialBoundary('obrien-fleming', 5, 1)).toBeCloseTo(2.04 * Math.sqrt(5), 3);
    const l = sprtLimits(0.05, 0.2);
    expect(l.upper).toBeCloseTo(Math.log(16), 10);
    expect(l.lower).toBeCloseTo(Math.log(0.2 / 0.95), 10);
    expect(bernoulliLogLikelihoodRatio(1, 0.1, 0.2)).toBeCloseTo(Math.log(2), 10);
  });

  it('CUPED theta is the regression slope', () => {
    expect(cupedTheta([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(2, 10);
  });
});

describe('steepest ascent', () => {
  it('climbs toward the optimum and fits a quadratic there', async () => {
    const { steepestAscent } = await import('../../../src/lib/experiments/surface.ts');
    const f = (p: { x1: number; x2: number }) =>
      80 - ((p.x1 - 170) / 20) ** 2 - ((p.x2 - 45) / 10) ** 2;
    const runs = steepestAscent({
      f,
      start: { x1: 110, x2: 15 },
      halfWidth: { x1: 5, x2: 3 },
      noise: 0,
      cycles: 4,
      normal: () => 0,
    });
    const final = runs.at(-1)!;
    expect(final.kind).toBe('optimo');
    expect(final.optimum!.x1).toBeCloseTo(170, 0);
    expect(final.optimum!.x2).toBeCloseTo(45, 0);
  });
});

describe('trial simulations', () => {
  it('confounding biases the observational estimate but not the randomized one', async () => {
    const t = await import('../../../src/lib/experiments/trials.ts');
    const spec = {
      n: 4000,
      effect: 2,
      confounderOnOutcome: 3,
      confounderOnTreatment: 1.5,
      noise: 1,
      base: 10,
    };
    const obs = t.differenceInMeans(t.confoundedStudy(spec, false, new Random(1)));
    const rnd = t.differenceInMeans(t.confoundedStudy(spec, true, new Random(2)));
    expect(obs).toBeGreaterThan(3.5);
    expect(rnd).toBeCloseTo(2, 0);
  });

  it('double blinding removes expectation and assessor bias', async () => {
    const t = await import('../../../src/lib/experiments/trials.ts');
    const spec = {
      perArm: 4000,
      effect: 1,
      placeboResponse: 2,
      expectation: 1.5,
      assessorBias: 1,
      noise: 1,
    };
    const d = t.blindedTrial(spec, 'doble', 'placebo', new Random(3));
    const open = t.blindedTrial(spec, 'abierto', 'ninguno', new Random(4));
    const diff = (x: { treated: { values: number[] }; control: { values: number[] } }) =>
      t.average(x.treated.values) - t.average(x.control.values);
    expect(diff(d)).toBeCloseTo(1, 0);
    expect(diff(open)).toBeCloseTo(5.5, 0);
  });

  it('crossover estimate is unbiased without carryover and biased with it', async () => {
    const t = await import('../../../src/lib/experiments/trials.ts');
    const spec = {
      perSequence: 3000,
      effect: 4,
      periodEffect: 2,
      carryover: 0,
      between: 5,
      within: 1,
      base: 50,
    };
    expect(t.crossoverEstimate(t.crossoverTrial(spec, new Random(5)))).toBeCloseTo(4, 0);
    const biased = t.crossoverEstimate(t.crossoverTrial({ ...spec, carryover: 2 }, new Random(6)));
    expect(biased).toBeCloseTo(3, 0);
  });

  it('pseudoreplication understates the standard error', async () => {
    const t = await import('../../../src/lib/experiments/trials.ts');
    const data = t.clusteredExperiment(
      { unitsPerArm: 6, observationsPerUnit: 20, effect: 0, unitSd: 2, observationSd: 1, base: 10 },
      new Random(7),
    );
    const a = t.clusteredAnalysis(data);
    expect(a.seNaive).toBeLessThan(a.seUnits);
  });

  it('nested components recover the variances', async () => {
    const t = await import('../../../src/lib/experiments/trials.ts');
    const values = t.nestedData(
      {
        groups: 500,
        subgroupsPerGroup: 6,
        replicates: 5,
        groupSd: 2,
        subgroupSd: 1,
        errorSd: 0.5,
        base: 0,
      },
      new Random(8),
    );
    const c = t.nestedComponents(values);
    expect(c.error).toBeCloseTo(0.25, 1);
    expect(c.subgroup).toBeCloseTo(1, 0);
    expect(c.group).toBeCloseTo(4, 0);
  });
});

describe('interference', () => {
  it('individual randomization underestimates the total effect and clusters recover most of it', async () => {
    const ab = await import('../../../src/lib/experiments/abtest.ts');
    const net = ab.communityNetwork(200, 8, new Random(3));
    const spec = { effect: 1, spillover: 0.8, noise: 0.2 };
    const avg = (byCommunity: boolean) => {
      const r = new Random(4);
      let s = 0;
      for (let i = 0; i < 300; i += 1)
        s += ab.interferenceExperiment(net, spec, byCommunity, r).estimate;
      return s / 300;
    };
    expect(avg(false)).toBeCloseTo(1, 1);
    expect(avg(true)).toBeGreaterThan(1.5);
  });
});

describe('relative lift', () => {
  it('uses the delta method, wider than dividing the difference interval by pA', () => {
    const lift = relativeLift(1600, 40000, 1728, 40000);
    expect(lift.value).toBeCloseTo(0.08, 10);
    const pA = 0.04;
    const pB = 0.0432;
    const expected = Math.sqrt(
      (pB * (1 - pB)) / 40000 / pA ** 2 + (pB ** 2 * pA * (1 - pA)) / 40000 / pA ** 4,
    );
    expect(lift.se).toBeCloseTo(expected, 12);
    const naive = Math.sqrt((pA * (1 - pA)) / 40000 + (pB * (1 - pB)) / 40000) / pA;
    expect(lift.se).toBeGreaterThan(naive);
    expect(relativeLift(0, 100, 5, 100).se).toBe(Infinity);
  });
});
