import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { mean, variance } from '../../../src/lib/stats/index.ts';
import {
  cholesky,
  circulantEigenvalues,
  daviesHarte,
  fbmCovariance,
  fbmPath,
  fft,
  fgnAutocovariance,
} from '../../../src/lib/stochastic/fractional.ts';

describe('fractional Brownian motion covariance', () => {
  it('reduces to min(s, t) for H = 1/2', () => {
    expect(fbmCovariance(0.3, 0.8, 0.5)).toBeCloseTo(0.3, 12);
    expect(fgnAutocovariance(0, 0.7)).toBe(1);
    expect(fgnAutocovariance(3, 0.5)).toBeCloseTo(0, 12);
    expect(fgnAutocovariance(1, 0.8)).toBeGreaterThan(0);
    expect(fgnAutocovariance(1, 0.2)).toBeLessThan(0);
  });
});

describe('FFT', () => {
  it('transforms a small vector', () => {
    const re = Float64Array.from([1, 2, 3, 4]);
    const im = new Float64Array(4);
    fft(re, im);
    expect(Array.from(re).map((v) => Math.round(v * 1e9) / 1e9)).toEqual([10, -2, -2, -2]);
    expect(Array.from(im).map((v) => Math.round(v * 1e9) / 1e9)).toEqual([0, 2, 0, -2]);
  });
});

describe('Davies-Harte', () => {
  it('has non-negative circulant eigenvalues', () => {
    for (const h of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const lambda = circulantEigenvalues(64, h);
      expect(Math.min(...lambda)).toBeGreaterThan(-1e-9);
    }
  });

  it('generates noise with the fGn covariance', () => {
    const random = new Random(3);
    const hurst = 0.75;
    const eigen = circulantEigenvalues(32, hurst);
    const lag0: number[] = [];
    const lag1: number[] = [];
    const lag5: number[] = [];
    for (let r = 0; r < 8000; r += 1) {
      const noise = daviesHarte(32, hurst, random, eigen);
      lag0.push((noise[10] ?? 0) ** 2);
      lag1.push((noise[10] ?? 0) * (noise[11] ?? 0));
      lag5.push((noise[3] ?? 0) * (noise[8] ?? 0));
    }
    expect(mean(lag0)).toBeCloseTo(1, 1);
    expect(mean(lag1)).toBeCloseTo(fgnAutocovariance(1, hurst), 1);
    expect(mean(lag5)).toBeCloseTo(fgnAutocovariance(5, hurst), 1);
  });

  it('fBm paths satisfy Var(B_T) = T^{2H}', () => {
    const random = new Random(8);
    for (const hurst of [0.25, 0.8]) {
      const eigen = circulantEigenvalues(64, hurst);
      const ends = Array.from(
        { length: 6000 },
        () => fbmPath(64, hurst, 2, random, eigen)[64] ?? 0,
      );
      expect(variance(ends) / 2 ** (2 * hurst)).toBeCloseTo(1, 1);
    }
  });
});

describe('Cholesky', () => {
  it('factors a covariance matrix', () => {
    const times = [0.25, 0.5, 0.75, 1];
    const matrix = times.map((s) => times.map((t) => fbmCovariance(s, t, 0.7)));
    const l = cholesky(matrix);
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        let sum = 0;
        for (let k = 0; k < 4; k += 1) sum += (l[i]?.[k] ?? 0) * (l[j]?.[k] ?? 0);
        expect(sum).toBeCloseTo(matrix[i]?.[j] ?? 0, 10);
      }
    }
  });
});
