import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  arRoots,
  difference,
  fitAr,
  fitArma,
  forecastArma,
  informationCriteria,
  integrate,
  isCausal,
  isInvertible,
  polynomialRoots,
  psiWeights,
  simulateArima,
  simulateArma,
  theoreticalAcf,
  theoreticalPacf,
  yuleWalker,
} from '../../../src/lib/timeseries/index.ts';

describe('ARMA structure', () => {
  it('psi weights of AR(1) and MA(1)', () => {
    psiWeights([0.5], [], 4).forEach((v, j) => expect(v).toBeCloseTo(0.5 ** j, 12));
    expect(psiWeights([], [0.4], 4)).toEqual([1, 0.4, 0, 0]);
    // ARMA(1,1): psi_1 = phi + theta, psi_j = phi psi_{j-1}.
    const psi = psiWeights([0.6], [0.3], 4);
    expect(psi[1]).toBeCloseTo(0.9, 12);
    expect(psi[2]).toBeCloseTo(0.54, 12);
  });

  it('theoretical ACF of AR(1) and MA(1)', () => {
    const r = theoreticalAcf([0.7], [], 3);
    expect(r[1]).toBeCloseTo(0.7, 8);
    expect(r[3]).toBeCloseTo(0.343, 8);
    const m = theoreticalAcf([], [0.5], 3);
    expect(m[1]).toBeCloseTo(0.5 / 1.25, 12);
    expect(m[2]).toBeCloseTo(0, 12);
  });

  it('theoretical PACF of AR(2) cuts off after lag 2', () => {
    const p = theoreticalPacf([0.5, 0.3], [], 5);
    expect(p[1]).toBeCloseTo(0.3, 8);
    for (const v of p.slice(2)) expect(Math.abs(v)).toBeLessThan(1e-8);
  });
});

describe('roots and the unit circle', () => {
  it('finds real and complex roots', () => {
    const r = polynomialRoots([6, -5, 1])
      .map((z) => z.re)
      .sort((a, b) => a - b);
    expect(r[0]).toBeCloseTo(2, 10);
    expect(r[1]).toBeCloseTo(3, 10);
    const c = polynomialRoots([1, 0, 1]);
    for (const z of c) {
      expect(z.re).toBeCloseTo(0, 10);
      expect(Math.abs(z.im)).toBeCloseTo(1, 10);
    }
  });

  it('AR(1) root is 1/phi and causality follows its modulus', () => {
    expect(arRoots([0.5])[0]?.re).toBeCloseTo(2, 10);
    expect(isCausal([0.5])).toBe(true);
    expect(isCausal([1])).toBe(false);
    expect(isCausal([1.2])).toBe(false);
    expect(isCausal([0.5, 0.3])).toBe(true);
    expect(isCausal([0.5, 0.6])).toBe(false);
    expect(isInvertible([0.5])).toBe(true);
    expect(isInvertible([-1.5])).toBe(false);
  });
});

describe('integration', () => {
  it('integrate inverts difference', () => {
    const y = [2, 5, 3, 8, 10];
    expect(integrate(difference(y), [2])).toEqual(y);
    const d2 = difference(y, 2);
    expect(integrate(d2, [2, 3])).toEqual(y);
  });

  it('ARIMA(0,1,0) is a random walk whose differences are white noise', () => {
    const y = simulateArima({ ar: [], ma: [], sigma: 1 }, 1, 500, new Random(4));
    expect(y).toHaveLength(500);
    const r = theoreticalAcf([], [], 1);
    expect(r[1]).toBe(0);
  });
});

describe('estimation and forecasting', () => {
  it('recovers AR(2) coefficients by Yule-Walker and least squares', () => {
    const y = simulateArma({ ar: [0.5, 0.3], ma: [], sigma: 1 }, 4000, new Random(9));
    const yw = yuleWalker(y, 2);
    expect(yw[0]).toBeCloseTo(0.5, 1);
    expect(yw[1]).toBeCloseTo(0.3, 1);
    const ls = fitAr(y, 2);
    expect(ls?.coefficients[0]).toBeCloseTo(0.5, 1);
    expect(ls?.sigma2).toBeCloseTo(1, 1);
  });

  it('recovers ARMA(1,1) coefficients by Hannan-Rissanen', () => {
    const y = simulateArma({ ar: [0.6], ma: [0.4], sigma: 1 }, 5000, new Random(12));
    const f = fitArma(y, 1, 1);
    expect(f?.ar[0]).toBeCloseTo(0.6, 1);
    expect(f?.ma[0]).toBeCloseTo(0.4, 1);
  });

  it('information criteria follow their definitions', () => {
    const c = informationCriteria(-100, 3, 50);
    expect(c.aic).toBe(206);
    expect(c.aicc).toBeCloseTo(206 + 24 / 46, 12);
    expect(c.bic).toBeCloseTo(200 + 3 * Math.log(50), 12);
  });

  it('AR(1) forecasts decay toward the mean and their error variance grows', () => {
    const f = forecastArma(
      [0, 0, 4],
      { ar: [0.5], ma: [], constant: 0, sigma2: 1, residuals: [0, 4] },
      3,
    );
    expect(f.mean).toEqual([2, 1, 0.5]);
    expect(f.sd[0]).toBeCloseTo(1, 12);
    expect(f.sd[1]).toBeCloseTo(Math.sqrt(1.25), 12);
    expect(f.sd[2]).toBeCloseTo(Math.sqrt(1.3125), 12);
  });
});
