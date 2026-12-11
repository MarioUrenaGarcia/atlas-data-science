import { chiSquare, fisherF, studentT } from '../distributions/continuous.ts';
import { determinant, eigenSymmetric, inverse, multiply, type Matrix } from '../linalg/index.ts';
import { designMatrix, ols, partialF } from './linear.ts';

export interface AnovaRow {
  source: string;
  sumOfSquares: number;
  df: number;
  meanSquare: number;
  f: number | null;
  pValue: number | null;
}

const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);
const average = (values: readonly number[]) => (values.length === 0 ? 0 : sum(values) / values.length);

export interface OneWayResult {
  groupMeans: number[];
  grandMean: number;
  between: number;
  within: number;
  total: number;
  dfBetween: number;
  dfWithin: number;
  f: number;
  pValue: number;
  etaSquared: number;
  omegaSquared: number;
  table: AnovaRow[];
}

/**
 * One way analysis of variance. The total sum of squares splits exactly
 * into the spread of the group means around the grand mean (between) and
 * the spread of the observations around their own group mean (within).
 */
export function oneWayAnova(groups: readonly (readonly number[])[]): OneWayResult {
  const all = groups.flat();
  const n = all.length;
  const k = groups.length;
  const grandMean = average(all);
  const groupMeans = groups.map(average);
  const between = groups.reduce((s, g, i) => s + g.length * ((groupMeans[i] ?? 0) - grandMean) ** 2, 0);
  const within = groups.reduce((s, g, i) => s + g.reduce((t, v) => t + (v - (groupMeans[i] ?? 0)) ** 2, 0), 0);
  const total = all.reduce((s, v) => s + (v - grandMean) ** 2, 0);
  const dfBetween = k - 1;
  const dfWithin = n - k;
  const msWithin = within / dfWithin;
  const f = between / dfBetween / msWithin;
  const pValue = 1 - fisherF(dfBetween, dfWithin).cdf(f);
  return {
    groupMeans,
    grandMean,
    between,
    within,
    total,
    dfBetween,
    dfWithin,
    f,
    pValue,
    etaSquared: total > 0 ? between / total : 0,
    omegaSquared: (between - dfBetween * msWithin) / (total + msWithin),
    table: [
      { source: 'Entre grupos', sumOfSquares: between, df: dfBetween, meanSquare: between / dfBetween, f, pValue },
      { source: 'Dentro de grupos', sumOfSquares: within, df: dfWithin, meanSquare: msWithin, f: null, pValue: null },
      { source: 'Total', sumOfSquares: total, df: n - 1, meanSquare: total / (n - 1), f: null, pValue: null },
    ],
  };
}

export interface TwoWayResult {
  table: AnovaRow[];
  /** Cell means [level of A][level of B], the data of an interaction plot. */
  cellMeans: number[][];
  partialEtaSquared: { a: number; b: number; interaction: number };
}

/**
 * Two way analysis of variance for a balanced design, cells[a][b] holding
 * the replicates of each combination. With equal cell sizes the main
 * effects and the interaction are orthogonal, so their sums of squares
 * add up to the total.
 */
export function twoWayAnova(cells: readonly (readonly (readonly number[])[])[]): TwoWayResult {
  const a = cells.length;
  const b = cells[0]?.length ?? 0;
  const r = cells[0]?.[0]?.length ?? 0;
  const cellMeans = cells.map((row) => row.map(average));
  const all = cells.flat(2);
  const grand = average(all);
  const rowMeans = cells.map((row) => average(row.flat()));
  const columnMeans = Array.from({ length: b }, (_, j) => average(cells.map((row) => row[j] ?? []).flat()));
  const ssA = b * r * rowMeans.reduce((s, m) => s + (m - grand) ** 2, 0);
  const ssB = a * r * columnMeans.reduce((s, m) => s + (m - grand) ** 2, 0);
  let ssAB = 0;
  let ssE = 0;
  cells.forEach((row, i) =>
    row.forEach((cell, j) => {
      const m = cellMeans[i]?.[j] ?? 0;
      ssAB += r * (m - (rowMeans[i] ?? 0) - (columnMeans[j] ?? 0) + grand) ** 2;
      ssE += cell.reduce((s, v) => s + (v - m) ** 2, 0);
    }),
  );
  const dfA = a - 1;
  const dfB = b - 1;
  const dfAB = dfA * dfB;
  const dfE = a * b * (r - 1);
  const msE = ssE / dfE;
  const row = (source: string, ss: number, df: number): AnovaRow => {
    const f = ss / df / msE;
    return { source, sumOfSquares: ss, df, meanSquare: ss / df, f, pValue: 1 - fisherF(df, dfE).cdf(f) };
  };
  return {
    table: [
      row('Factor A', ssA, dfA),
      row('Factor B', ssB, dfB),
      row('Interacción A por B', ssAB, dfAB),
      { source: 'Error', sumOfSquares: ssE, df: dfE, meanSquare: msE, f: null, pValue: null },
      { source: 'Total', sumOfSquares: ssA + ssB + ssAB + ssE, df: a * b * r - 1, meanSquare: (ssA + ssB + ssAB + ssE) / (a * b * r - 1), f: null, pValue: null },
    ],
    cellMeans,
    partialEtaSquared: { a: ssA / (ssA + ssE), b: ssB / (ssB + ssE), interaction: ssAB / (ssAB + ssE) },
  };
}

/**
 * Analysis of covariance with one factor and one covariate: the group
 * effect is tested after adjusting for the covariate, as the partial F of
 * the group indicators in the model y ~ covariate + groups with a common
 * slope. Adjusted means are the group lines evaluated at the mean of the
 * covariate.
 */
export function ancova(
  groups: readonly { x: readonly number[]; y: readonly number[] }[],
): { slope: number; adjustedMeans: number[]; rawMeans: number[]; f: number; pValue: number } {
  const k = groups.length;
  const xs = groups.flatMap((g) => [...g.x]);
  const ys = groups.flatMap((g) => [...g.y]);
  const labels = groups.flatMap((g, i) => g.x.map(() => i));
  const indicators = Array.from({ length: k - 1 }, (_, j) => labels.map((l) => (l === j + 1 ? 1 : 0)));
  const full = ols(designMatrix([xs, ...indicators]), ys);
  const reduced = ols(designMatrix([xs]), ys);
  if (!full || !reduced) return { slope: NaN, adjustedMeans: [], rawMeans: [], f: NaN, pValue: NaN };
  const slope = full.coefficients[1] ?? 0;
  const xBar = average(xs);
  const intercepts = groups.map((_, i) => (full.coefficients[0] ?? 0) + (i === 0 ? 0 : full.coefficients[i + 1] ?? 0));
  const test = partialF(full, reduced);
  return {
    slope,
    adjustedMeans: intercepts.map((b0) => b0 + slope * xBar),
    rawMeans: groups.map((g) => average(g.y)),
    f: test.f,
    pValue: test.pValue,
  };
}

/** Sum of squares and cross products matrix of rows around their mean. */
function sscp(rows: readonly (readonly number[])[], center: readonly number[]): Matrix {
  const p = center.length;
  const m: Matrix = Array.from({ length: p }, () => Array.from({ length: p }, () => 0));
  for (const row of rows) {
    for (let a = 0; a < p; a += 1) {
      for (let b = 0; b < p; b += 1) (m[a] as number[])[b] = (m[a]?.[b] ?? 0) + ((row[a] ?? 0) - (center[a] ?? 0)) * ((row[b] ?? 0) - (center[b] ?? 0));
    }
  }
  return m;
}

/**
 * One way MANOVA with Wilks' lambda det(W) / det(W + B), where W and B are
 * the within and between SSCP matrices, and Bartlett's chi squared
 * approximation for its p value.
 */
export function manova(groups: readonly (readonly (readonly number[])[])[]): { wilks: number; chiSquare: number; df: number; pValue: number; pillai: number } {
  const all = groups.flat();
  const n = all.length;
  const p = all[0]?.length ?? 0;
  const k = groups.length;
  const grand = Array.from({ length: p }, (_, j) => average(all.map((r) => r[j] ?? 0)));
  const within = groups.map((g) => sscp(g, Array.from({ length: p }, (_, j) => average(g.map((r) => r[j] ?? 0))))).reduce((acc, m) => acc.map((row, a) => row.map((v, b) => v + (m[a]?.[b] ?? 0))));
  const total = sscp(all, grand);
  const between = total.map((row, a) => row.map((v, b) => v - (within[a]?.[b] ?? 0)));
  const wilks = determinant(within) / determinant(total);
  const statistic = -(n - 1 - (p + k) / 2) * Math.log(wilks);
  const df = p * (k - 1);
  const totalInverse = inverse(total);
  const pillai = totalInverse ? multiply(between, totalInverse).reduce((s, row, i) => s + (row[i] ?? 0), 0) : NaN;
  return { wilks, chiSquare: statistic, df, pValue: 1 - chiSquare(df).cdf(statistic), pillai };
}

export interface RepeatedMeasuresResult {
  table: AnovaRow[];
  /** Greenhouse-Geisser epsilon, 1 under sphericity and 1 / (k - 1) at worst. */
  epsilon: number;
  correctedPValue: number;
}

/**
 * One way repeated measures ANOVA, data[subject][condition]. Removing the
 * subject sums of squares from the error is what gains power over the
 * between subjects design. The Greenhouse-Geisser epsilon corrects the
 * degrees of freedom when sphericity fails.
 */
export function repeatedMeasuresAnova(data: readonly (readonly number[])[]): RepeatedMeasuresResult {
  const n = data.length;
  const k = data[0]?.length ?? 0;
  const grand = average(data.flat());
  const conditionMeans = Array.from({ length: k }, (_, j) => average(data.map((r) => r[j] ?? 0)));
  const subjectMeans = data.map(average);
  const ssCondition = n * conditionMeans.reduce((s, m) => s + (m - grand) ** 2, 0);
  const ssSubjects = k * subjectMeans.reduce((s, m) => s + (m - grand) ** 2, 0);
  const ssTotal = data.flat().reduce((s, v) => s + (v - grand) ** 2, 0);
  const ssError = ssTotal - ssCondition - ssSubjects;
  const dfCondition = k - 1;
  const dfError = (n - 1) * (k - 1);
  const f = ssCondition / dfCondition / (ssError / dfError);
  const epsilon = greenhouseGeisser(data);
  return {
    table: [
      { source: 'Condición', sumOfSquares: ssCondition, df: dfCondition, meanSquare: ssCondition / dfCondition, f, pValue: 1 - fisherF(dfCondition, dfError).cdf(f) },
      { source: 'Sujetos', sumOfSquares: ssSubjects, df: n - 1, meanSquare: ssSubjects / (n - 1), f: null, pValue: null },
      { source: 'Error', sumOfSquares: ssError, df: dfError, meanSquare: ssError / dfError, f: null, pValue: null },
    ],
    epsilon,
    correctedPValue: 1 - fisherF(dfCondition * epsilon, dfError * epsilon).cdf(f),
  };
}

/** Sample covariance matrix of the conditions, double centered for the sphericity computations. */
function doubleCenteredCovariance(data: readonly (readonly number[])[]): Matrix {
  const k = data[0]?.length ?? 0;
  const means = Array.from({ length: k }, (_, j) => average(data.map((r) => r[j] ?? 0)));
  const s = sscp(data, means).map((row) => row.map((v) => v / (data.length - 1)));
  const rowMean = s.map(average);
  const all = average(rowMean);
  return s.map((row, a) => row.map((v, b) => v - (rowMean[a] ?? 0) - (rowMean[b] ?? 0) + all));
}

export function greenhouseGeisser(data: readonly (readonly number[])[]): number {
  const k = data[0]?.length ?? 0;
  const c = doubleCenteredCovariance(data);
  const trace = c.reduce((s, row, i) => s + (row[i] ?? 0), 0);
  const traceSquare = c.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0);
  return Math.min(1, Math.max(1 / (k - 1), (trace * trace) / ((k - 1) * traceSquare)));
}

/**
 * Mauchly's test of sphericity on k - 1 orthonormal contrasts:
 * W = det(S_c) / (tr(S_c) / (k - 1))^(k - 1), 1 under sphericity, with the
 * usual chi squared approximation.
 */
export function mauchly(data: readonly (readonly number[])[]): { w: number; chiSquare: number; df: number; pValue: number } {
  const n = data.length;
  const k = data[0]?.length ?? 0;
  const c = doubleCenteredCovariance(data);
  // The nonzero eigenvalues of the double centered matrix are those of the contrast covariance.
  const values = eigenSymmetric(c).values.sort((a, b) => b - a).slice(0, k - 1);
  const p = k - 1;
  const meanValue = average(values);
  const w = values.reduce((s, v) => s * (v / meanValue), 1);
  const d = 1 - (2 * p * p + p + 2) / (6 * p * (n - 1));
  const statistic = -(n - 1) * d * Math.log(w);
  const df = (p * (p + 1)) / 2 - 1;
  return { w, chiSquare: statistic, df, pValue: 1 - chiSquare(df).cdf(statistic) };
}

/**
 * Planned contrast sum c_i ybar_i with sum c_i = 0, tested with the
 * pooled within group variance: t = L / sqrt(MSW sum c_i^2 / n_i).
 */
export function plannedContrast(groups: readonly (readonly number[])[], weights: readonly number[]): { estimate: number; standardError: number; t: number; df: number; pValue: number } {
  const anova = oneWayAnova(groups);
  const msw = anova.within / anova.dfWithin;
  const estimate = weights.reduce((s, c, i) => s + c * (anova.groupMeans[i] ?? 0), 0);
  const standardError = Math.sqrt(msw * weights.reduce((s, c, i) => s + (c * c) / (groups[i]?.length ?? 1), 0));
  const t = estimate / standardError;
  return { estimate, standardError, t, df: anova.dfWithin, pValue: 2 * (1 - studentT(anova.dfWithin).cdf(Math.abs(t))) };
}
