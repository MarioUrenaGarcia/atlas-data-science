import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  aliasFrequency,
  armaSpectralDensity,
  benchmarkForecast,
  bottomUp,
  combineForecasts,
  continuousWaveletTransform,
  crossCorrelation,
  crpsEnsemble,
  crpsNormal,
  croston,
  dft,
  dtw,
  engleGranger,
  fft,
  fitVar,
  forecastMetrics,
  grangerTest,
  haarStep,
  idealFilter,
  impulseResponse,
  interpolateMissing,
  inverseDft,
  johansenTest,
  lagFeatures,
  locf,
  mase,
  periodogram,
  pinballLoss,
  predictionInterval,
  reconcileOls,
  rollingMeanFeature,
  rollingOrigin,
  simulateCointegrated,
  simulateVar,
  spectrogram,
  varianceDecomposition,
} from '../../../src/lib/timeseries/index.ts';

describe('Fourier analysis', () => {
  it('FFT equals the direct DFT and the inverse recovers the signal', () => {
    const x = [1, 2, 0, -1, 3, 0.5, -2, 1];
    const a = dft(x);
    const b = fft(x);
    a.re.forEach((v, k) => {
      expect(b.re[k]).toBeCloseTo(v, 10);
      expect(b.im[k]).toBeCloseTo(a.im[k] ?? 0, 10);
    });
    inverseDft(a).forEach((v, t) => expect(v).toBeCloseTo(x[t] ?? 0, 10));
  });

  it('periodogram of a pure cosine peaks at its frequency and satisfies Parseval', () => {
    const n = 64;
    const x = Array.from({ length: n }, (_, t) => Math.cos((2 * Math.PI * 8 * t) / n));
    const p = periodogram(x);
    const peak = p.power.indexOf(Math.max(...p.power));
    expect(p.frequency[peak]).toBeCloseTo(8 / 64, 12);
    // Sum of squares equals (1/n) sum over all k of |X_k|^2.
    const spec = dft(x);
    const energy = spec.re.reduce((acc, v, k) => acc + v * v + (spec.im[k] ?? 0) ** 2, 0) / n;
    expect(energy).toBeCloseTo(
      x.reduce((acc, v) => acc + v * v, 0),
      8,
    );
  });

  it('white noise has a flat ARMA spectrum and AR(1) with phi > 0 favors low frequencies', () => {
    expect(armaSpectralDensity([], [], 2, 0.1)).toBeCloseTo(2, 12);
    expect(armaSpectralDensity([0.7], [], 1, 0)).toBeCloseTo(1 / 0.09, 10);
    expect(armaSpectralDensity([0.7], [], 1, 0.5)).toBeCloseTo(1 / 2.89, 10);
  });

  it('aliasing folds frequencies above Nyquist', () => {
    expect(aliasFrequency(9, 10)).toBe(1);
    expect(aliasFrequency(6, 10)).toBe(4);
    expect(aliasFrequency(3, 10)).toBe(3);
  });

  it('an ideal low-pass filter removes a fast component', () => {
    const n = 64;
    const slow = Array.from({ length: n }, (_, t) => Math.sin((2 * Math.PI * 2 * t) / n));
    const x = slow.map((v, t) => v + 0.5 * Math.sin((2 * Math.PI * 20 * t) / n));
    idealFilter(x, 'pasa-bajas', 0.1).forEach((v, t) => expect(v).toBeCloseTo(slow[t] ?? 0, 8));
  });

  it('spectrogram, wavelet and Haar shapes', () => {
    const x = Array.from({ length: 64 }, (_, t) => Math.sin(t / 3));
    const s = spectrogram(x, 16, 8);
    expect(s.times).toHaveLength(7);
    expect(s.power[0]).toHaveLength(9);
    expect(continuousWaveletTransform(x, [2, 4])).toHaveLength(2);
    const h = haarStep([4, 2, 6, 6]);
    expect(h.approximation[0]).toBeCloseTo(6 / Math.SQRT2, 12);
    expect(h.detail[1]).toBe(0);
  });
});

describe('forecasting and evaluation', () => {
  it('benchmark forecasts', () => {
    const y = [10, 12, 11, 13, 15, 14];
    expect(benchmarkForecast(y, 'ingenuo', 2)).toEqual([14, 14]);
    expect(benchmarkForecast(y, 'media', 1)[0]).toBeCloseTo(12.5, 12);
    expect(benchmarkForecast(y, 'deriva', 2)).toEqual([14.8, 15.6]);
    expect(benchmarkForecast(y, 'ingenuo-estacional', 4, 3)).toEqual([13, 15, 14, 13]);
  });

  it('metrics and MASE by hand', () => {
    const m = forecastMetrics([100, 200], [110, 180]);
    expect(m.mae).toBe(15);
    expect(m.rmse).toBeCloseTo(Math.sqrt(250), 12);
    expect(m.mape).toBeCloseTo(10, 12);
    expect(m.smape).toBeCloseTo(50 * (20 / 210 + 40 / 380), 10);
    expect(mase([5, 7], [6, 6], [1, 3, 2, 4])).toBeCloseTo(1 / (5 / 3), 12);
  });

  it('pinball loss, CRPS and intervals', () => {
    expect(pinballLoss(10, 8, 0.9)).toBeCloseTo(1.8, 12);
    expect(pinballLoss(6, 8, 0.9)).toBeCloseTo(0.2, 12);
    expect(crpsNormal(0, 0, 1)).toBeCloseTo(2 * 0.3989423 - 1 / Math.sqrt(Math.PI), 6);
    expect(crpsEnsemble(1, [1])).toBe(0);
    const random = new Random(3);
    const ens = Array.from({ length: 1500 }, () => random.normal());
    expect(crpsEnsemble(0.5, ens)).toBeCloseTo(crpsNormal(0.5, 0, 1), 1);
    const [lo, hi] = predictionInterval(10, 2, 0.95);
    expect(lo).toBeCloseTo(10 - 1.96 * 2, 2);
    expect(hi).toBeCloseTo(10 + 1.96 * 2, 2);
  });

  it('rolling origin folds never train on the future', () => {
    const folds = rollingOrigin(10, 6, 2, 1, 4);
    expect(folds).toHaveLength(3);
    for (const f of folds) expect(Math.min(...f.test)).toBe(f.trainEnd);
    expect(folds[0]?.trainStart).toBe(2);
  });

  it('Croston, combination, reconciliation and features', () => {
    const c = croston([0, 0, 6, 0, 0, 0, 6], 1);
    expect(c.size).toBe(6);
    expect(c.interval).toBe(4);
    expect(c.forecast).toBe(1.5);
    expect(
      combineForecasts([
        [1, 2],
        [3, 6],
      ]),
    ).toEqual([2, 4]);
    expect(
      bottomUp([
        [1, 2],
        [3, 4],
      ]),
    ).toEqual([4, 6]);
    const r = reconcileOls(10, [3, 4]);
    expect(r.total).toBeCloseTo(
      r.children.reduce((a, b) => a + b, 0),
      12,
    );
    expect(r.total).toBeCloseTo(9, 12);
    expect(lagFeatures([1, 2, 3, 4], 2)).toEqual({
      x: [
        [2, 1],
        [3, 2],
      ],
      y: [3, 4],
    });
    expect(rollingMeanFeature([2, 4, 6, 8], 2)).toEqual([NaN, NaN, 3, 5]);
  });

  it('DTW aligns a shifted copy at zero cost', () => {
    const r = dtw([0, 1, 2, 1, 0], [0, 0, 1, 2, 1, 0]);
    expect(r.distance).toBe(0);
    expect(r.path[0]).toEqual([0, 0]);
    expect(r.path[r.path.length - 1]).toEqual([4, 5]);
  });

  it('imputation by interpolation and last observation', () => {
    expect(interpolateMissing([1, NaN, NaN, 4, NaN])).toEqual([1, 2, 3, 4, 4]);
    expect(locf([NaN, 2, NaN, 5])).toEqual([NaN, 2, 2, 5]);
  });
});

describe('multivariate series', () => {
  const spec = {
    coefficients: [
      [
        [0.5, 0],
        [0.4, 0.3],
      ],
    ],
    constant: [0, 0],
    sigma: [
      [1, 0],
      [0, 1],
    ],
  };

  it('recovers VAR(1) coefficients and detects one-way Granger causality', () => {
    const y = simulateVar(spec, 3000, new Random(13));
    const fit = fitVar(y, 1);
    expect(fit?.coefficients[0]?.[0]?.[0]).toBeCloseTo(0.5, 1);
    expect(fit?.coefficients[0]?.[1]?.[0]).toBeCloseTo(0.4, 1);
    const x1 = y.map((v) => v[0] ?? 0);
    const x2 = y.map((v) => v[1] ?? 0);
    expect(grangerTest(x2, x1, 1).pValue).toBeLessThan(1e-6);
    expect(grangerTest(x1, x2, 1).pValue).toBeGreaterThan(0.01);
  });

  it('impulse responses and variance shares', () => {
    const irf = impulseResponse(spec, 2);
    expect(irf[1]?.[1]?.[0]).toBeCloseTo(0.4, 12);
    expect(irf[2]?.[1]?.[0]).toBeCloseTo(0.4 * 0.5 + 0.3 * 0.4, 12);
    const fevd = varianceDecomposition(spec, 3);
    expect(fevd[0]?.[0]?.[0]).toBeCloseTo(1, 12);
    fevd[2]?.forEach((row) => expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12));
  });

  it('cross-correlation peaks at the lag of a delayed copy', () => {
    const random = new Random(2);
    const y = Array.from({ length: 300 }, () => random.normal());
    const x = y.map((_, t) => (t >= 3 ? (y[t - 3] ?? 0) : 0));
    const cc = crossCorrelation(x, y, 5);
    const best = cc.reduce((a, b) => (b.value > a.value ? b : a));
    expect(best.lag).toBe(3);
  });

  it('Engle-Granger and Johansen find cointegration in a cointegrated pair', () => {
    const s = simulateCointegrated(2, 0.5, 400, new Random(17));
    const x = s.map((v) => v[0] ?? 0);
    const y = s.map((v) => v[1] ?? 0);
    const eg = engleGranger(y, x);
    expect(eg.slope).toBeCloseTo(2, 1);
    expect(eg.statistic).toBeLessThan(eg.criticalValues['5%']);
    const j = johansenTest(s);
    expect(j.trace[0]).toBeGreaterThan(j.critical5[0] ?? Infinity);
    expect(j.trace[1]).toBeLessThan(j.critical5[1] ?? 0);
  });
});
