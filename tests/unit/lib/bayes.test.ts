import { describe, expect, it } from 'vitest';
import {
  abcRejection,
  expectationPropagationProbit,
  klGaussian,
  laplace1d,
  meanFieldGaussian,
  psisLoo,
  stochasticVi,
  waic,
} from '../../../src/lib/bayes/approximate.ts';
import {
  betaBinomialLogEvidence,
  betaBinomialPosterior,
  betaBinomialPredictive,
  dirichletLogEvidence,
  dirichletPosterior,
  gammaPoissonLogEvidence,
  gammaPoissonPosterior,
  gammaPoissonPredictive,
  nigMean,
  nigPosterior,
  normalNormalLogEvidence,
  normalNormalPosterior,
  normalNormalPredictive,
} from '../../../src/lib/bayes/conjugate.ts';
import {
  completePooling,
  empiricalBayesTau,
  partialPooling,
  tauPosteriorGrid,
} from '../../../src/lib/bayes/hierarchical.ts';
import {
  autocorrelation,
  effectiveSampleSize,
  gibbsBivariateNormal,
  hmc,
  importanceSampling,
  leapfrog,
  metropolis,
  monteCarloRunning,
  nuts,
  sliceSample,
  splitRhat,
} from '../../../src/lib/bayes/mcmc.ts';
import {
  chineseRestaurant,
  dpMixtureGibbs,
  expectedTables,
  indianBuffet,
  stickBreaking,
} from '../../../src/lib/bayes/nonparametric.ts';
import { linearPosterior, logisticLaplace } from '../../../src/lib/bayes/regression.ts';
import {
  equalTailedInterval,
  gridPosterior,
  highestDensityInterval,
  modelProbabilities,
  posteriorMode,
  sampleHdi,
} from '../../../src/lib/bayes/summaries.ts';
import { beta, gamma, normal } from '../../../src/lib/distributions/index.ts';
import { Random } from '../../../src/lib/random/index.ts';

const mean = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
const variance = (xs: readonly number[]) => {
  const m = mean(xs);
  return xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1);
};
const linspace = (a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

describe('conjugate models', () => {
  it('beta-binomial: posterior, uniform-prior evidence 1 / (n + 1) and predictive', () => {
    expect(betaBinomialPosterior({ a: 1, b: 1 }, 7, 10)).toEqual({ a: 8, b: 4 });
    expect(Math.exp(betaBinomialLogEvidence({ a: 1, b: 1 }, 7, 10))).toBeCloseTo(1 / 11, 12);
    const total = [0, 1, 2, 3].reduce(
      (s, k) => s + betaBinomialPredictive({ a: 8, b: 4 }, 3, k),
      0,
    );
    expect(total).toBeCloseTo(1, 12);
    expect(betaBinomialPredictive({ a: 8, b: 4 }, 1, 1)).toBeCloseTo(8 / 12, 12);
  });

  it('gamma-Poisson: evidence equals the product of sequential predictives', () => {
    const counts = [3, 1, 4, 1, 5];
    let state = { a: 2, b: 1 };
    let sequential = 0;
    for (const c of counts) {
      sequential += Math.log(gammaPoissonPredictive(state, c));
      state = gammaPoissonPosterior(state, [c]);
    }
    expect(gammaPoissonLogEvidence({ a: 2, b: 1 }, counts)).toBeCloseTo(sequential, 10);
    expect(state).toEqual({ a: 16, b: 6 });
  });

  it('normal-normal: precisions add and the evidence matches sequential prediction', () => {
    const data = [1.2, 0.4, 2.1];
    const post = normalNormalPosterior({ mean: 0, variance: 4 }, data, 1);
    expect(post.variance).toBeCloseTo(1 / (1 / 4 + 3), 12);
    expect(post.mean).toBeCloseTo((3.7 / 1) * post.variance, 12);
    let state = { mean: 0, variance: 4 };
    let sequential = 0;
    for (const x of data) {
      sequential += Math.log(normalNormalPredictive(state, 1).pdf(x));
      state = normalNormalPosterior(state, [x], 1);
    }
    expect(normalNormalLogEvidence({ mean: 0, variance: 4 }, data, 1)).toBeCloseTo(sequential, 10);
  });

  it('Dirichlet-multinomial: evidence of a sequence by sequential predictive', () => {
    const alpha = [1, 2, 0.5];
    const sequence = [0, 1, 1, 2, 0, 1];
    let a = [...alpha];
    let sequential = 0;
    for (const c of sequence) {
      sequential += Math.log((a[c] ?? 0) / a.reduce((s, v) => s + v, 0));
      a = dirichletPosterior(a, c === 0 ? [1, 0, 0] : c === 1 ? [0, 1, 0] : [0, 0, 1]);
    }
    expect(dirichletLogEvidence(alpha, [2, 3, 1])).toBeCloseTo(sequential, 10);
  });

  it('normal-inverse-gamma: mean of mu and a proper t marginal', () => {
    const post = nigPosterior({ mu: 0, kappa: 1, alpha: 2, beta: 2 }, [1, 2, 3]);
    expect(post.mu).toBeCloseTo(6 / 4, 12);
    expect(post.kappa).toBe(4);
    expect(post.alpha).toBe(3.5);
    expect(post.beta).toBeCloseTo(2 + 1 + (3 * 4) / 8, 12);
    const t = nigMean(post);
    const grid = linspace(-20, 20, 4001);
    const area = grid.reduce((s, x) => s + t.pdf(x), 0) * (grid[1]! - grid[0]!);
    expect(area).toBeCloseTo(1, 4);
  });
});

describe('posterior summaries', () => {
  it('HDI equals the equal-tailed interval for a symmetric density', () => {
    const d = normal(1, 2);
    const hdi = highestDensityInterval(d, 0.9);
    const et = equalTailedInterval(d, 0.9);
    expect(hdi[0]).toBeCloseTo(et[0], 5);
    expect(hdi[1]).toBeCloseTo(et[1], 5);
  });

  it('HDI of a skewed density is shorter and has equal density at its ends', () => {
    const d = gamma(2, 1);
    const hdi = highestDensityInterval(d, 0.95);
    const et = equalTailedInterval(d, 0.95);
    expect(hdi[1] - hdi[0]).toBeLessThan(et[1] - et[0]);
    expect(d.pdf(hdi[0])).toBeCloseTo(d.pdf(hdi[1]), 5);
    expect(d.cdf(hdi[1]) - d.cdf(hdi[0])).toBeCloseTo(0.95, 8);
  });

  it('posterior mode of a beta is (a - 1) / (a + b - 2)', () => {
    expect(posteriorMode(beta(8, 4))).toBeCloseTo(7 / 10, 6);
  });

  it('sample HDI contains the requested share of draws', () => {
    const r = new Random(4);
    const xs = Array.from({ length: 4000 }, () => r.normal());
    const [lo, hi] = sampleHdi(xs, 0.9);
    expect(xs.filter((x) => x >= lo && x <= hi).length / xs.length).toBeGreaterThanOrEqual(0.9);
    expect(lo).toBeCloseTo(-1.645, 1);
  });

  it('a grid posterior reproduces the conjugate beta posterior', () => {
    const grid = linspace(0, 1, 2001);
    const g = gridPosterior(
      grid,
      (t) => beta(2, 2).pdf(t),
      (t) => t ** 7 * (1 - t) ** 3,
    );
    const exact = beta(9, 5);
    expect(g.posterior[1000]).toBeCloseTo(exact.pdf(0.5), 4);
  });

  it('model probabilities sum to one and follow the Bayes factor', () => {
    const p = modelProbabilities([Math.log(3), 0]);
    expect(p[0]! + p[1]!).toBeCloseTo(1, 12);
    expect(p[0]! / p[1]!).toBeCloseTo(3, 12);
  });
});

describe('Monte Carlo and MCMC', () => {
  const logStdNormal = (x: readonly number[]) => -0.5 * x.reduce((s, v) => s + v * v, 0);
  const gradStdNormal = (x: readonly number[]) => x.map((v) => -v);

  it('running Monte Carlo standard errors shrink like 1 / sqrt(n)', () => {
    const r = new Random(1);
    const values = Array.from({ length: 4000 }, () => r.uniform() ** 2);
    const run = monteCarloRunning(values);
    expect(run.mean.at(-1)).toBeCloseTo(1 / 3, 1);
    expect((run.se[999]! / run.se[3999]!) ** 2).toBeCloseTo(4, 0);
  });

  it('importance sampling estimates a normal mean from a wider proposal', () => {
    const r = new Random(2);
    const result = importanceSampling(
      r,
      (x) => -0.5 * (x - 1) ** 2,
      { sample: (rr) => rr.normal(0, 3), logPdf: (x) => -(x * x) / 18 - Math.log(3) },
      (x) => x,
      20000,
    );
    expect(result.estimate).toBeCloseTo(1, 1);
    expect(result.ess).toBeLessThan(20000);
    expect(result.ess).toBeGreaterThan(5000);
  });

  it('Metropolis targets a standard normal', () => {
    const chain = metropolis(new Random(3), logStdNormal, [3], 1.5, 20000).map((s) => s.x[0]!);
    const kept = chain.slice(1000);
    expect(mean(kept)).toBeCloseTo(0, 1);
    expect(variance(kept)).toBeCloseTo(1, 1);
  });

  it('Gibbs reproduces the correlation of a bivariate normal', () => {
    const path = gibbsBivariateNormal(new Random(5), 0.8, [0, 0], 20000).filter(
      (_, i) => i % 2 === 0,
    );
    const xs = path.map((p) => p[0]!);
    const ys = path.map((p) => p[1]!);
    const mx = mean(xs);
    const my = mean(ys);
    const cov = xs.reduce((s, x, i) => s + (x - mx) * (ys[i]! - my), 0) / xs.length;
    expect(cov / Math.sqrt(variance(xs) * variance(ys))).toBeCloseTo(0.8, 1);
  });

  it('leapfrog nearly conserves the energy and HMC accepts almost always', () => {
    const { x, p } = leapfrog(gradStdNormal, [1, 0], [0, 1], 0.1, 30);
    const h = (q: readonly number[], m: readonly number[]) =>
      (q[0]! ** 2 + q[1]! ** 2 + m[0]! ** 2 + m[1]! ** 2) / 2;
    expect(h(x, p)).toBeCloseTo(h([1, 0], [0, 1]), 2);
    const steps = hmc(new Random(6), logStdNormal, gradStdNormal, [2, 2], 0.2, 15, 2000);
    expect(mean(steps.map((s) => s.acceptance))).toBeGreaterThan(0.95);
    expect(mean(steps.slice(200).map((s) => s.x[0]!))).toBeCloseTo(0, 1);
  });

  it('NUTS targets a standard normal and adapts the trajectory length', () => {
    const steps = nuts(new Random(7), logStdNormal, gradStdNormal, [1, -1], 0.3, 3000);
    const xs = steps.slice(200).map((s) => s.x[0]!);
    expect(mean(xs)).toBeCloseTo(0, 1);
    expect(variance(xs)).toBeCloseTo(1, 0);
    expect(new Set(steps.map((s) => s.depth)).size).toBeGreaterThan(1);
  });

  it('slice sampling targets a gamma(3, 1)', () => {
    const steps = sliceSample(
      new Random(8),
      (x) => (x <= 0 ? -Infinity : 2 * Math.log(x) - x),
      1,
      1,
      20000,
    );
    const xs = steps.map((s) => s.x);
    expect(mean(xs)).toBeCloseTo(3, 1);
    expect(variance(xs)).toBeCloseTo(3, 0);
  });

  it('effective sample size of an AR(1) chain is close to n (1 - rho) / (1 + rho)', () => {
    const r = new Random(9);
    const rho = 0.7;
    const xs = [0];
    for (let t = 1; t < 50000; t += 1)
      xs.push(rho * xs[t - 1]! + Math.sqrt(1 - rho * rho) * r.normal());
    expect(autocorrelation(xs, 1)[1]).toBeCloseTo(rho, 1);
    expect(effectiveSampleSize(xs) / ((50000 * (1 - rho)) / (1 + rho))).toBeCloseTo(1, 0);
  });

  it('split R-hat is near 1 for agreeing chains and large for separated ones', () => {
    const r = new Random(10);
    const a = Array.from({ length: 1000 }, () => r.normal());
    const b = Array.from({ length: 1000 }, () => r.normal());
    const c = Array.from({ length: 1000 }, () => r.normal(3));
    expect(splitRhat([a, b])).toBeLessThan(1.01);
    expect(splitRhat([a, c])).toBeGreaterThan(1.5);
  });
});

describe('approximations', () => {
  it('Laplace finds the mode and curvature of a gamma log density', () => {
    const l = laplace1d((x) => 4 * Math.log(x) - 2 * x, 1);
    expect(l.mode).toBeCloseTo(2, 6);
    expect(l.variance).toBeCloseTo(1, 4);
  });

  it('mean field recovers the means, underestimates the variances and raises the ELBO', () => {
    const steps = meanFieldGaussian([1, -1], [1, 2], 0.9, [3, 3], 150);
    const last = steps.at(-1)!;
    expect(last.m[0]).toBeCloseTo(1, 6);
    expect(last.m[1]).toBeCloseTo(-1, 6);
    expect(last.v[0]).toBeCloseTo(1 - 0.81, 10);
    for (let t = 1; t < steps.length; t += 1)
      expect(steps[t]!.elbo).toBeGreaterThanOrEqual(steps[t - 1]!.elbo - 1e-12);
    // The optimum ELBO equals log Z = 0 minus KL(q || p), so it stays below 0.
    expect(last.elbo).toBeLessThan(0);
  });

  it('KL between equal Gaussians is zero', () => {
    expect(klGaussian(1, 2, 1, 2)).toBeCloseTo(0, 12);
    expect(klGaussian(0, 1, 1, 1)).toBeCloseTo(0.5, 12);
  });

  it('stochastic VI fits a normal target', () => {
    const steps = stochasticVi(
      new Random(11),
      (z) => -((z - 2) ** 2) / (2 * 0.25),
      (z) => -(z - 2) / 0.25,
      { m: 0, logS: 0 },
      0.02,
      10,
      2000,
    );
    const last = steps.at(-1)!;
    expect(last.m).toBeCloseTo(2, 1);
    expect(Math.exp(last.logS)).toBeCloseTo(0.5, 1);
  });

  it('expectation propagation matches the grid posterior of a probit model', () => {
    const xs = [1, -0.5, 2, 0.3, -1.2, 0.8];
    const ys = [1, -1, 1, 1, -1, -1];
    const ep = expectationPropagationProbit(xs, ys, 4, 10).at(-1)!;
    const grid = linspace(-10, 10, 4001);
    const g = gridPosterior(
      grid,
      (t) => normal(0, 2).pdf(t),
      (t) => xs.reduce((p, x, i) => p * normal(0, 1).cdf(ys[i]! * x * t), 1),
    );
    const h = grid[1]! - grid[0]!;
    const m = grid.reduce((s, t, i) => s + t * g.posterior[i]!, 0) * h;
    expect(ep.mean).toBeCloseTo(m, 2);
  });

  it('ABC keeps draws whose simulated data look like the observed data', () => {
    const draws = abcRejection(
      new Random(12),
      (r) => r.uniform(),
      (r, p) => r.binomial(50, p) / 50,
      0.3,
      0.02,
      20000,
    );
    const kept = draws.filter((d) => d.accepted).map((d) => d.theta);
    expect(mean(kept)).toBeCloseTo(16 / 52, 1);
  });

  it('WAIC and PSIS-LOO agree with exact leave-one-out on a normal mean', () => {
    const r = new Random(13);
    const data = Array.from({ length: 20 }, () => r.normal(1, 1));
    const post = normalNormalPosterior({ mean: 0, variance: 100 }, data, 1);
    const draws = Array.from({ length: 4000 }, () => r.normal(post.mean, Math.sqrt(post.variance)));
    const logLik = draws.map((mu) =>
      data.map((y) => -0.5 * Math.log(2 * Math.PI) - 0.5 * (y - mu) ** 2),
    );
    const exact = data.reduce((s, y, i) => {
      const rest = data.filter((_, j) => j !== i);
      const p = normalNormalPosterior({ mean: 0, variance: 100 }, rest, 1);
      return s + Math.log(normalNormalPredictive(p, 1).pdf(y));
    }, 0);
    const w = waic(logLik);
    const loo = psisLoo(logLik);
    expect(-w.waic / 2).toBeCloseTo(exact, 0);
    expect(loo.elpd).toBeCloseTo(exact, 0);
    expect(Math.max(...loo.khat)).toBeLessThan(0.7);
  });
});

describe('hierarchical models', () => {
  const groups = [
    { y: 28, s: 15 },
    { y: 8, s: 10 },
    { y: -3, s: 16 },
    { y: 7, s: 11 },
    { y: -1, s: 9 },
    { y: 1, s: 11 },
    { y: 18, s: 10 },
    { y: 12, s: 18 },
  ];

  it('partial pooling lies between no pooling and complete pooling', () => {
    const pooled = completePooling(groups);
    const partial = partialPooling(groups, pooled.mean, 5);
    partial.forEach((p, j) => {
      const y = groups[j]!.y;
      expect(p.mean).toBeGreaterThanOrEqual(Math.min(y, pooled.mean) - 1e-12);
      expect(p.mean).toBeLessThanOrEqual(Math.max(y, pooled.mean) + 1e-12);
    });
    expect(partialPooling(groups, 3, 0)[0]!.mean).toBe(3);
  });

  it('the tau posterior integrates to one and empirical Bayes picks tau = 0 here', () => {
    const grid = linspace(0, 30, 301);
    const post = tauPosteriorGrid(groups, grid);
    expect(post.reduce((s, v) => s + v, 0) * 0.1).toBeCloseTo(1, 10);
    expect(empiricalBayesTau(groups, grid)).toBe(0);
  });
});

describe('Bayesian regression', () => {
  it('with a vague prior the linear posterior mean is the least squares fit', () => {
    const xs = [0, 1, 2, 3, 4];
    const ys = [1, 3, 5, 7, 9];
    const post = linearPosterior(xs, ys, 1, 1e8);
    expect(post.mean[0]).toBeCloseTo(1, 5);
    expect(post.mean[1]).toBeCloseTo(2, 5);
  });

  it('the logistic Laplace mode zeroes the gradient of the log posterior', () => {
    const xs = [-2, -1, 0, 1, 2, 3];
    const ys = [0, 0, 1, 0, 1, 1];
    const { mean: w } = logisticLaplace(xs, ys, 4);
    const g = [-w[0] / 4, -w[1] / 4];
    xs.forEach((x, i) => {
      const p = 1 / (1 + Math.exp(-(w[0] + w[1] * x)));
      g[0]! += ys[i]! - p;
      g[1]! += (ys[i]! - p) * x;
    });
    expect(Math.abs(g[0]!) + Math.abs(g[1]!)).toBeLessThan(1e-8);
  });
});

describe('Bayesian nonparametrics', () => {
  it('the Chinese restaurant seats everyone and matches the expected number of tables', () => {
    const tables = Array.from(
      { length: 400 },
      (_, s) => chineseRestaurant(new Random(s), 2, 50).at(-1)!.counts.length,
    );
    expect(mean(tables)).toBeCloseTo(expectedTables(2, 50), 0);
    const last = chineseRestaurant(new Random(1), 2, 50).at(-1)!;
    expect(last.counts.reduce((s, c) => s + c, 0)).toBe(50);
  });

  it('stick-breaking weights and the remaining stick add up to one', () => {
    const { weights, remaining } = stickBreaking(new Random(2), 3, 200);
    expect(weights.reduce((s, w) => s + w, 0) + remaining).toBeCloseTo(1, 12);
  });

  it('the Indian buffet has Poisson(alpha H_n) dishes on average', () => {
    const dishes = Array.from(
      { length: 400 },
      (_, s) => indianBuffet(new Random(s), 2, 10)[0]!.length,
    );
    const harmonic = Array.from({ length: 10 }, (_, i) => 1 / (i + 1)).reduce((a, b) => a + b, 0);
    expect(mean(dishes)).toBeCloseTo(2 * harmonic, 0);
  });

  it('a Dirichlet process mixture separates two distant groups', () => {
    const r = new Random(3);
    const data = [
      ...Array.from({ length: 20 }, () => r.normal(-5, 0.5)),
      ...Array.from({ length: 20 }, () => r.normal(5, 0.5)),
    ];
    const last = dpMixtureGibbs(r, data, 1, 0.25, { mean: 0, variance: 25 }, 30).at(-1)!;
    const left = new Set(last.labels.slice(0, 20));
    const right = new Set(last.labels.slice(20));
    expect([...left].some((label) => right.has(label))).toBe(false);
    const largest = (labels: Set<number>) =>
      [...labels].reduce((a, b) => ((last.counts[a] ?? 0) >= (last.counts[b] ?? 0) ? a : b));
    expect(last.means[largest(left)]).toBeCloseTo(-5, 0);
    expect(last.means[largest(right)]).toBeCloseTo(5, 0);
  });
});
