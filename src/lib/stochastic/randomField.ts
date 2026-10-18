import type { Random } from '../random/index.ts';

/**
 * Weights of a periodic Gaussian smoothing kernel with standard deviation
 * `sd` grid cells, truncated at four standard deviations and normalized so
 * the sum of squares is one (white noise convolved with it keeps unit variance).
 */
export function kernelWeights(sd: number): number[] {
  const radius = Math.max(1, Math.ceil(4 * sd));
  const raw = Array.from({ length: 2 * radius + 1 }, (_, i) => {
    const d = i - radius;
    return Math.exp(-(d * d) / (2 * sd * sd));
  });
  const norm = Math.sqrt(raw.reduce((total, w) => total + w * w, 0));
  return raw.map((w) => w / norm);
}

/** Kernel standard deviation that gives correlation exp(-h^2 / (2 l^2)) after convolution. */
export function kernelSdFor(lengthScale: number): number {
  return lengthScale / Math.SQRT2;
}

function convolveRows(
  values: Float64Array,
  size: number,
  weights: readonly number[],
): Float64Array {
  const out = new Float64Array(size * size);
  const radius = (weights.length - 1) / 2;
  for (let row = 0; row < size; row += 1)
    for (let column = 0; column < size; column += 1) {
      let total = 0;
      for (let k = 0; k < weights.length; k += 1) {
        const c = (((column + k - radius) % size) + size) % size;
        total += (weights[k] ?? 0) * (values[row * size + c] ?? 0);
      }
      out[row * size + column] = total;
    }
  return out;
}

function transposeSquare(values: Float64Array, size: number): Float64Array {
  const out = new Float64Array(size * size);
  for (let row = 0; row < size; row += 1)
    for (let column = 0; column < size; column += 1)
      out[column * size + row] = values[row * size + column] ?? 0;
  return out;
}

/**
 * Stationary Gaussian random field with mean 0 and variance 1 on a periodic
 * size x size grid. White noise is smoothed with a separable Gaussian kernel,
 * which gives the squared exponential correlation exp(-h^2 / (2 l^2)) with
 * l = lengthScale in grid cells. A fraction `nugget` of the variance is left
 * as independent noise, so the correlation drops to 1 - nugget at any h > 0.
 */
export function gaussianField(
  size: number,
  lengthScale: number,
  random: Random,
  nugget = 0,
): Float64Array {
  const noise = new Float64Array(size * size);
  for (let i = 0; i < noise.length; i += 1) noise[i] = random.normal();
  const weights = kernelWeights(kernelSdFor(Math.max(0.3, lengthScale)));
  const smooth = transposeSquare(
    convolveRows(transposeSquare(convolveRows(noise, size, weights), size), size, weights),
    size,
  );
  const a = Math.sqrt(1 - nugget);
  const b = Math.sqrt(nugget);
  const field = new Float64Array(size * size);
  for (let i = 0; i < field.length; i += 1)
    field[i] = a * (smooth[i] ?? 0) + (b > 0 ? b * random.normal() : 0);
  return field;
}

/** Correlation of the continuous squared exponential model at distance h. */
export function squaredExponentialCorrelation(h: number, lengthScale: number): number {
  return Math.exp(-(h * h) / (2 * lengthScale * lengthScale));
}

/** Theoretical semivariogram sigma^2 (1 - rho(h)) including the nugget jump at h > 0. */
export function theoreticalVariogram(
  h: number,
  lengthScale: number,
  variance = 1,
  nugget = 0,
): number {
  if (h === 0) return 0;
  return variance * (1 - (1 - nugget) * squaredExponentialCorrelation(h, lengthScale));
}

/**
 * Empirical semivariogram along the grid axes: gamma(h) = half the mean of
 * (Z(x + h) - Z(x))^2 over all cells and both directions, for h = 0..maxLag.
 */
export function empiricalVariogram(field: Float64Array, size: number, maxLag: number): number[] {
  const result: number[] = [0];
  for (let h = 1; h <= maxLag; h += 1) {
    let total = 0;
    for (let row = 0; row < size; row += 1)
      for (let column = 0; column < size; column += 1) {
        const value = field[row * size + column] ?? 0;
        const right = field[row * size + ((column + h) % size)] ?? 0;
        const down = field[((row + h) % size) * size + column] ?? 0;
        total += (value - right) ** 2 + (value - down) ** 2;
      }
    result.push(total / (4 * size * size));
  }
  return result;
}

/** Mean and variance of the values of a field. */
export function fieldMoments(field: Float64Array): { mean: number; variance: number } {
  const n = field.length;
  let sum = 0;
  for (const value of field) sum += value;
  const mean = sum / n;
  let squares = 0;
  for (const value of field) squares += (value - mean) ** 2;
  return { mean, variance: squares / n };
}

/** Combination cos(theta) a + sin(theta) b, which has the same law as a and b when they are independent. */
export function rotateFields(a: Float64Array, b: Float64Array, theta: number): Float64Array {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i += 1) out[i] = c * (a[i] ?? 0) + s * (b[i] ?? 0);
  return out;
}
