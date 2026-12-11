import { Random } from '../random/index.ts';

/**
 * Field experiments on a grid of plots. Each plot has an underlying fertility
 * (a smooth gradient plus noise) that the experimenter does not control; the
 * design decides which treatment each plot receives.
 */

export type FieldDesign =
  'dca' | 'bloques' | 'cuadrado-latino' | 'sistematico' | 'parcelas-divididas';

export interface FieldSpec {
  rows: number;
  columns: number;
  /** Change of fertility from the first to the last row and column. */
  rowGradient: number;
  columnGradient: number;
  /** Standard deviation of the plot-to-plot noise. */
  noise: number;
}

/** Fertility of each plot in row-major order. */
export function fieldFertility(spec: FieldSpec, random: Random): number[] {
  const values: number[] = [];
  for (let r = 0; r < spec.rows; r += 1) {
    for (let c = 0; c < spec.columns; c += 1) {
      const rowPart = spec.rows > 1 ? spec.rowGradient * (r / (spec.rows - 1) - 0.5) : 0;
      const columnPart =
        spec.columns > 1 ? spec.columnGradient * (c / (spec.columns - 1) - 0.5) : 0;
      values.push(rowPart + columnPart + random.normal(0, spec.noise));
    }
  }
  return values;
}

/** Completely randomized design: the multiset of treatments is shuffled over all plots. */
export function completelyRandomized(plots: number, treatments: number, random: Random): number[] {
  const labels = Array.from({ length: plots }, (_, i) => i % treatments);
  return random.shuffle(labels);
}

/**
 * Randomized complete blocks: each row is a block and receives every treatment
 * the same number of times (columns / treatments), in random order.
 */
export function randomizedBlocks(
  rows: number,
  treatments: number,
  random: Random,
  columns = treatments,
): number[] {
  const result: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    const labels = Array.from({ length: columns }, (_, c) => c % treatments);
    result.push(...random.shuffle(labels));
  }
  return result;
}

/**
 * A random Latin square of order t: start from the cyclic square and permute
 * rows, columns and symbols at random. Every treatment appears once in each
 * row and once in each column.
 */
export function randomLatinSquare(t: number, random: Random): number[] {
  const rows = random.shuffle(Array.from({ length: t }, (_, i) => i));
  const columns = random.shuffle(Array.from({ length: t }, (_, i) => i));
  const symbols = random.shuffle(Array.from({ length: t }, (_, i) => i));
  const result: number[] = [];
  for (let r = 0; r < t; r += 1) {
    for (let c = 0; c < t; c += 1) {
      result.push(symbols[((rows[r] ?? 0) + (columns[c] ?? 0)) % t] ?? 0);
    }
  }
  return result;
}

/** Systematic, non-random assignment: treatment t occupies the t-th band of columns. */
export function systematicAssignment(rows: number, columns: number, treatments: number): number[] {
  const result: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      result.push(Math.min(treatments - 1, Math.floor((c * treatments) / columns)));
    }
  }
  return result;
}

/**
 * Split-plot assignment. Each row is a block split into whole plots (groups of
 * columns) that receive the whole-plot factor at random; inside each whole plot
 * the subplot factor is randomized over its columns. Returns both labels.
 */
export function splitPlot(
  rows: number,
  wholeLevels: number,
  subLevels: number,
  random: Random,
): { whole: number[]; sub: number[] } {
  const whole: number[] = [];
  const sub: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    const order = random.shuffle(Array.from({ length: wholeLevels }, (_, i) => i));
    for (const w of order) {
      const subOrder = random.shuffle(Array.from({ length: subLevels }, (_, i) => i));
      for (const s of subOrder) {
        whole.push(w);
        sub.push(s);
      }
    }
  }
  return { whole, sub };
}

/** Mean response of each treatment. */
export function treatmentMeans(
  responses: readonly number[],
  labels: readonly number[],
  treatments: number,
): number[] {
  const sums = new Array<number>(treatments).fill(0);
  const counts = new Array<number>(treatments).fill(0);
  labels.forEach((t, i) => {
    sums[t] = (sums[t] ?? 0) + (responses[i] ?? 0);
    counts[t] = (counts[t] ?? 0) + 1;
  });
  return sums.map((s, t) => ((counts[t] ?? 0) === 0 ? Number.NaN : s / (counts[t] ?? 1)));
}

export interface AnovaRow {
  source: string;
  df: number;
  ss: number;
  ms: number;
}

/**
 * Sums of squares of a one-way layout with optional row and column blocking
 * (balanced designs). The residual mean square estimates the error variance
 * that remains after removing the blocking factors.
 */
export function blockedAnova(
  responses: readonly number[],
  labels: readonly number[],
  treatments: number,
  options: { rows?: number; columns?: number } = {},
): AnovaRow[] {
  const n = responses.length;
  const grand = responses.reduce((a, b) => a + b, 0) / n;
  const total = responses.reduce((a, y) => a + (y - grand) ** 2, 0);
  const means = treatmentMeans(responses, labels, treatments);
  const perTreatment = n / treatments;
  const ssT = means.reduce((a, m) => a + perTreatment * ((m ?? grand) - grand) ** 2, 0);
  const rows: AnovaRow[] = [
    { source: 'Tratamientos', df: treatments - 1, ss: ssT, ms: ssT / Math.max(1, treatments - 1) },
  ];
  let used = ssT;
  let dfUsed = treatments - 1;
  const blockSs = (key: (i: number) => number, count: number, name: string) => {
    const sums = new Array<number>(count).fill(0);
    const counts = new Array<number>(count).fill(0);
    responses.forEach((y, i) => {
      const k = key(i);
      sums[k] = (sums[k] ?? 0) + y;
      counts[k] = (counts[k] ?? 0) + 1;
    });
    const ss = sums.reduce(
      (a, s, k) => a + (counts[k] ?? 0) * (s / (counts[k] || 1) - grand) ** 2,
      0,
    );
    rows.push({ source: name, df: count - 1, ss, ms: ss / Math.max(1, count - 1) });
    used += ss;
    dfUsed += count - 1;
  };
  const columnsCount = options.columns ?? 0;
  if (options.rows) {
    const width = n / options.rows;
    blockSs((i) => Math.floor(i / width), options.rows, 'Bloques (filas)');
  }
  if (columnsCount) blockSs((i) => i % columnsCount, columnsCount, 'Columnas');
  const dfError = n - 1 - dfUsed;
  const ssError = Math.max(0, total - used);
  rows.push({
    source: 'Error',
    df: dfError,
    ss: ssError,
    ms: dfError > 0 ? ssError / dfError : Number.NaN,
  });
  rows.push({ source: 'Total', df: n - 1, ss: total, ms: Number.NaN });
  return rows;
}
