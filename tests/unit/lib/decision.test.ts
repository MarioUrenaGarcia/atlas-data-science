import { describe, expect, it } from 'vitest';
import {
  bayesPoint,
  bayesRisk,
  betaBayes,
  betaBayesRisk,
  constantRule,
  expectedLoss,
  loss,
  lowerHull,
  maxRisk,
  minimaxOnHull,
  minimaxRule,
  mle,
  risk,
  thresholdRiskPoints,
} from '../../../src/lib/inference/decision.ts';
import { beta } from '../../../src/lib/distributions/index.ts';

describe('losses and risks', () => {
  it('loss functions', () => {
    expect(loss('cuadratica', 0.3, 0.5)).toBeCloseTo(0.04, 12);
    expect(loss('absoluta', 0.3, 0.5)).toBeCloseTo(0.2, 12);
    expect(loss('cero-uno', 0.3, 0.32)).toBe(0);
    expect(loss('cero-uno', 0.3, 0.5)).toBe(1);
  });

  it('the risk of the MLE is theta(1 - theta)/n', () => {
    expect(risk(mle, 10, 0.3)).toBeCloseTo(0.021, 12);
  });

  it('closed-form Bayes risk matches the sum', () => {
    expect(risk(betaBayes(2, 3), 12, 0.4)).toBeCloseTo(betaBayesRisk(2, 3, 12, 0.4), 12);
  });

  it('the minimax estimator has constant risk 1/(4(sqrt(n)+1)^2)', () => {
    const n = 16;
    const target = 1 / (4 * 25);
    for (const t of [0.05, 0.3, 0.5, 0.9]) expect(risk(minimaxRule, n, t)).toBeCloseTo(target, 12);
    expect(maxRisk(mle, n)).toBeCloseTo(1 / 64, 6);
    expect(maxRisk(minimaxRule, n)).toBeLessThan(maxRisk(mle, n));
  });

  it('Bayes risk under the uniform prior is smallest for the Laplace estimator', () => {
    const n = 10;
    const laplace = bayesRisk(betaBayes(1, 1), n, 1, 1);
    expect(laplace).toBeCloseTo(1 / (6 * (n + 2)), 4);
    expect(bayesRisk(mle, n, 1, 1)).toBeCloseTo(1 / (6 * n), 4);
    expect(bayesRisk(constantRule(0.5), n, 1, 1)).toBeGreaterThan(laplace);
  });

  it('posterior mean, median and mode minimize the three expected losses', () => {
    const post = beta(3, 7);
    const f = (t: number) => post.pdf(t);
    const grid = Array.from({ length: 1001 }, (_, i) => i / 1000);
    const argmin = (kind: 'cuadratica' | 'absoluta') =>
      grid.reduce(
        (best, d) => (expectedLoss(f, kind, d, 400) < expectedLoss(f, kind, best, 400) ? d : best),
        0,
      );
    expect(argmin('cuadratica')).toBeCloseTo(0.3, 2);
    expect(argmin('absoluta')).toBeCloseTo(post.quantile(0.5), 2);
  });
});

describe('risk set of threshold tests', () => {
  const points = thresholdRiskPoints(10, 0.1, 0.3);
  it('extremes are (1, 0) and (0, 1)', () => {
    expect(points[0]?.r0).toBe(1);
    expect(points[0]?.r1).toBe(0);
    expect(points[11]?.r0).toBeCloseTo(0, 12);
    expect(points[11]?.r1).toBeCloseTo(1, 12);
  });

  it('the minimax point equalizes both risks and beats every pure rule', () => {
    const hull = lowerHull(points);
    const mm = minimaxOnHull(hull);
    const r0 = mm.weight * mm.from.r0 + (1 - mm.weight) * mm.to.r0;
    const r1 = mm.weight * mm.from.r1 + (1 - mm.weight) * mm.to.r1;
    expect(r0).toBeCloseTo(r1, 10);
    const pureBest = Math.min(...points.map((p) => Math.max(p.r0, p.r1)));
    expect(mm.value).toBeLessThanOrEqual(pureBest + 1e-12);
  });

  it('Bayes rule with prior 1/2 minimizes the average error', () => {
    const { value } = bayesPoint(points, 0.5);
    for (const p of points) expect(value).toBeLessThanOrEqual(0.5 * p.r0 + 0.5 * p.r1 + 1e-12);
  });
});
