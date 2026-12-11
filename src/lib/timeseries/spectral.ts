export interface ComplexSeries {
  re: number[];
  im: number[];
}

/** Discrete Fourier transform X_k = sum_t x_t e^{-2 pi i k t / n}, computed directly in O(n^2). */
export function dft(x: readonly number[]): ComplexSeries {
  const n = x.length;
  const re: number[] = [];
  const im: number[] = [];
  for (let k = 0; k < n; k += 1) {
    let a = 0;
    let b = 0;
    for (let t = 0; t < n; t += 1) {
      const angle = (-2 * Math.PI * k * t) / n;
      a += (x[t] ?? 0) * Math.cos(angle);
      b += (x[t] ?? 0) * Math.sin(angle);
    }
    re.push(a);
    im.push(b);
  }
  return { re, im };
}

/**
 * Radix-2 Cooley-Tukey fast Fourier transform. The length must be a power of
 * two; the result equals the direct DFT.
 */
export function fft(re: readonly number[], im: readonly number[] = re.map(() => 0)): ComplexSeries {
  const n = re.length;
  if (n === 1) return { re: [re[0] ?? 0], im: [im[0] ?? 0] };
  if (n % 2 !== 0) throw new Error('La longitud de la FFT debe ser potencia de dos.');
  const even = fft(
    re.filter((_, i) => i % 2 === 0),
    im.filter((_, i) => i % 2 === 0),
  );
  const odd = fft(
    re.filter((_, i) => i % 2 === 1),
    im.filter((_, i) => i % 2 === 1),
  );
  const outRe = Array.from({ length: n }, () => 0);
  const outIm = Array.from({ length: n }, () => 0);
  for (let k = 0; k < n / 2; k += 1) {
    const angle = (-2 * Math.PI * k) / n;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const tr = c * (odd.re[k] ?? 0) - s * (odd.im[k] ?? 0);
    const ti = c * (odd.im[k] ?? 0) + s * (odd.re[k] ?? 0);
    outRe[k] = (even.re[k] ?? 0) + tr;
    outIm[k] = (even.im[k] ?? 0) + ti;
    outRe[k + n / 2] = (even.re[k] ?? 0) - tr;
    outIm[k + n / 2] = (even.im[k] ?? 0) - ti;
  }
  return { re: outRe, im: outIm };
}

/** Inverse DFT x_t = (1/n) sum_k X_k e^{2 pi i k t / n}, real part. */
export function inverseDft(spectrum: ComplexSeries): number[] {
  const n = spectrum.re.length;
  return Array.from({ length: n }, (_, t) => {
    let a = 0;
    for (let k = 0; k < n; k += 1) {
      const angle = (2 * Math.PI * k * t) / n;
      a += (spectrum.re[k] ?? 0) * Math.cos(angle) - (spectrum.im[k] ?? 0) * Math.sin(angle);
    }
    return a / n;
  });
}

/** Window shapes for spectral estimation. */
export type WindowName = 'rectangular' | 'hann' | 'hamming';

export function windowWeights(name: WindowName, n: number): number[] {
  return Array.from({ length: n }, (_, t) => {
    if (name === 'rectangular' || n === 1) return 1;
    const x = (2 * Math.PI * t) / (n - 1);
    return name === 'hann' ? 0.5 - 0.5 * Math.cos(x) : 0.54 - 0.46 * Math.cos(x);
  });
}

export interface Periodogram {
  /** Frequencies k / n in cycles per observation, k = 0..floor(n/2). */
  frequency: number[];
  power: number[];
}

/**
 * Periodogram I(f_k) = |sum_t w_t (x_t - mean) e^{-2 pi i f_k t}|^2 / sum w_t^2
 * at the Fourier frequencies, with an optional taper window.
 */
export function periodogram(x: readonly number[], window: WindowName = 'rectangular'): Periodogram {
  const n = x.length;
  const m = x.reduce((a, v) => a + v, 0) / n;
  const w = windowWeights(window, n);
  const tapered = x.map((v, t) => (v - m) * (w[t] ?? 1));
  const spec = dft(tapered);
  const norm = w.reduce((a, v) => a + v * v, 0);
  const half = Math.floor(n / 2);
  const frequency: number[] = [];
  const power: number[] = [];
  for (let k = 0; k <= half; k += 1) {
    frequency.push(k / n);
    power.push(((spec.re[k] ?? 0) ** 2 + (spec.im[k] ?? 0) ** 2) / norm);
  }
  return { frequency, power };
}

/**
 * Spectral density of an ARMA process at frequency f (cycles per step):
 * sigma^2 |theta(e^{-2 pi i f})|^2 / |phi(e^{-2 pi i f})|^2.
 */
export function armaSpectralDensity(
  ar: readonly number[],
  ma: readonly number[],
  sigma2: number,
  f: number,
): number {
  const poly = (coefs: readonly number[], sign: number) => {
    let re = 1;
    let im = 0;
    coefs.forEach((c, j) => {
      const angle = -2 * Math.PI * f * (j + 1);
      re += sign * c * Math.cos(angle);
      im += sign * c * Math.sin(angle);
    });
    return re * re + im * im;
  };
  return (sigma2 * poly(ma, 1)) / poly(ar, -1);
}

/** Frequency seen after sampling a pure tone of frequency f with sampling rate fs: folded into [0, fs/2]. */
export function aliasFrequency(f: number, fs: number): number {
  const r = ((f % fs) + fs) % fs;
  return r > fs / 2 ? fs - r : r;
}

/** Nyquist frequency fs / 2: the highest frequency a sampling rate fs can represent. */
export function nyquistFrequency(fs: number): number {
  return fs / 2;
}

export type FilterKind = 'pasa-bajas' | 'pasa-altas' | 'pasa-banda';

/**
 * Ideal frequency-domain filter: zeroes the Fourier coefficients outside the
 * pass band (cycles per observation) and transforms back.
 */
export function idealFilter(
  x: readonly number[],
  kind: FilterKind,
  low: number,
  high = 0.5,
): number[] {
  const n = x.length;
  const spec = dft(x);
  const keep = (k: number) => {
    const f = Math.min(k, n - k) / n;
    if (kind === 'pasa-bajas') return f <= low;
    if (kind === 'pasa-altas') return f >= low;
    return f >= low && f <= high;
  };
  return inverseDft({
    re: spec.re.map((v, k) => (keep(k) ? v : 0)),
    im: spec.im.map((v, k) => (keep(k) ? v : 0)),
  });
}

export interface Spectrogram {
  /** Center index of each segment. */
  times: number[];
  frequency: number[];
  /** power[s][k]: periodogram of segment s at frequency k. */
  power: number[][];
}

/** Short-time periodograms of Hann-windowed segments of length `segment`, advancing by `step`. */
export function spectrogram(x: readonly number[], segment: number, step: number): Spectrogram {
  const times: number[] = [];
  const power: number[][] = [];
  let frequency: number[] = [];
  for (let start = 0; start + segment <= x.length; start += step) {
    const p = periodogram(x.slice(start, start + segment), 'hann');
    frequency = p.frequency;
    power.push(p.power);
    times.push(start + segment / 2);
  }
  return { times, frequency, power };
}

/** Real Morlet wavelet with central frequency omega0, scaled by s and centered at u. */
export function morlet(t: number, s: number, u: number, omega0 = 6): { re: number; im: number } {
  const x = (t - u) / s;
  const env = Math.exp(-0.5 * x * x) / Math.sqrt(s) / Math.PI ** 0.25;
  return { re: env * Math.cos(omega0 * x), im: env * Math.sin(omega0 * x) };
}

/**
 * Continuous wavelet transform with the Morlet wavelet: modulus of
 * W(s, u) = sum_t x_t conj(psi_{s,u}(t)) at the requested scales.
 */
export function continuousWaveletTransform(
  x: readonly number[],
  scales: readonly number[],
  omega0 = 6,
): number[][] {
  return scales.map((s) =>
    x.map((_, u) => {
      let re = 0;
      let im = 0;
      const reach = Math.ceil(4 * s);
      for (let t = Math.max(0, u - reach); t <= Math.min(x.length - 1, u + reach); t += 1) {
        const w = morlet(t, s, u, omega0);
        re += (x[t] ?? 0) * w.re;
        im -= (x[t] ?? 0) * w.im;
      }
      return Math.hypot(re, im);
    }),
  );
}

/**
 * One level of the Haar discrete wavelet transform: approximation (pairwise
 * scaled sums) and detail (pairwise scaled differences) coefficients.
 */
export function haarStep(x: readonly number[]): { approximation: number[]; detail: number[] } {
  const approximation: number[] = [];
  const detail: number[] = [];
  for (let i = 0; i + 1 < x.length; i += 2) {
    approximation.push(((x[i] ?? 0) + (x[i + 1] ?? 0)) / Math.SQRT2);
    detail.push(((x[i] ?? 0) - (x[i + 1] ?? 0)) / Math.SQRT2);
  }
  return { approximation, detail };
}
