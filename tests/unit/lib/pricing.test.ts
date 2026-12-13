import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { mean } from '../../../src/lib/stats/index.ts';
import {
  blackScholesCall,
  blackScholesCallDelta,
  blackScholesD,
  blackScholesPut,
  feynmanKacSolution,
  girsanovDensity,
  riskNeutralTerminal,
  terminalValue,
} from '../../../src/lib/stochastic/pricing.ts';

const inputs = { spot: 100, strike: 100, rate: 0.05, volatility: 0.2, maturity: 1 };

describe('Black-Scholes', () => {
  it('matches the textbook values', () => {
    expect(blackScholesCall(inputs)).toBeCloseTo(10.4506, 3);
    expect(blackScholesPut(inputs)).toBeCloseTo(5.5735, 3);
    expect(blackScholesCallDelta(inputs)).toBeCloseTo(0.6368, 3);
    const { d1, d2 } = blackScholesD(inputs);
    expect(d1).toBeCloseTo(0.35, 10);
    expect(d2).toBeCloseTo(0.15, 10);
  });

  it('satisfies put-call parity', () => {
    const other = { spot: 42, strike: 40, rate: 0.1, volatility: 0.2, maturity: 0.5 };
    expect(blackScholesCall(other)).toBeCloseTo(4.7594, 3);
    expect(blackScholesCall(other) - blackScholesPut(other)).toBeCloseTo(
      42 - 40 * Math.exp(-0.05),
      10,
    );
  });

  it('Monte Carlo under the risk-neutral measure converges to the formula', () => {
    const random = new Random(5);
    const payoffs = Array.from(
      { length: 100000 },
      () =>
        Math.max(0, riskNeutralTerminal(inputs, random.normal()) - inputs.strike) * Math.exp(-0.05),
    );
    expect(Math.abs(mean(payoffs) - 10.4506)).toBeLessThan(0.15);
  });
});

describe('Girsanov', () => {
  it('the density has mean one and tilts the mean of W_T', () => {
    const random = new Random(9);
    const theta = 0.7;
    const t = 2;
    const w = Array.from({ length: 100000 }, () => Math.sqrt(t) * random.normal());
    const z = w.map((value) => girsanovDensity(theta, value, t));
    expect(mean(z)).toBeCloseTo(1, 1);
    expect(mean(w.map((value, i) => value * (z[i] ?? 0)))).toBeCloseTo(theta * t, 1);
  });
});

describe('Feynman-Kac examples', () => {
  it('reduce to the terminal condition at tau = 0', () => {
    expect(feynmanKacSolution('rampa', 2, 0, 0.1, 1, 0.05, 1)).toBe(1);
    expect(terminalValue('indicadora', 0.5, 1)).toBe(0);
  });

  it('match a Monte Carlo expectation', () => {
    const random = new Random(12);
    const mu = 0.3;
    const sigma = 0.8;
    const r = 0.1;
    const tau = 1.5;
    for (const kind of ['indicadora', 'cuadratica', 'rampa'] as const) {
      const values = Array.from(
        { length: 60000 },
        () =>
          Math.exp(-r * tau) *
          terminalValue(kind, 0.2 + mu * tau + sigma * Math.sqrt(tau) * random.normal(), 0.5),
      );
      const exact = feynmanKacSolution(kind, 0.2, tau, mu, sigma, r, 0.5);
      expect(Math.abs(mean(values) - exact)).toBeLessThan(0.02 * Math.max(1, exact));
    }
  });

  it('solve the backward PDE (finite differences)', () => {
    const mu = 0.2;
    const sigma = 0.9;
    const r = 0.05;
    const x = 0.3;
    const tau = 0.8;
    const h = 1e-3;
    const u = (xx: number, tt: number) => feynmanKacSolution('rampa', xx, tt, mu, sigma, r, 0.5);
    const ut = (u(x, tau + h) - u(x, tau - h)) / (2 * h);
    const ux = (u(x + h, tau) - u(x - h, tau)) / (2 * h);
    const uxx = (u(x + h, tau) - 2 * u(x, tau) + u(x - h, tau)) / (h * h);
    // With tau = T - t the PDE reads u_tau = mu u_x + (sigma^2 / 2) u_xx - r u.
    expect(ut).toBeCloseTo(mu * ux + 0.5 * sigma * sigma * uxx - r * u(x, tau), 4);
  });
});
