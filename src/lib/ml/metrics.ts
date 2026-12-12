export interface Confusion {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

/** Counts of a binary classifier that predicts 1 when the score is at least the threshold. */
export function confusionAt(
  scores: readonly number[],
  labels: readonly number[],
  threshold: number,
): Confusion {
  const c: Confusion = { tp: 0, fp: 0, tn: 0, fn: 0 };
  scores.forEach((s, i) => {
    const positive = s >= threshold;
    if (labels[i] === 1) {
      if (positive) c.tp += 1;
      else c.fn += 1;
    } else if (positive) c.fp += 1;
    else c.tn += 1;
  });
  return c;
}

const ratio = (a: number, b: number) => (b === 0 ? 0 : a / b);

export function accuracy(c: Confusion): number {
  return ratio(c.tp + c.tn, c.tp + c.tn + c.fp + c.fn);
}
export function precision(c: Confusion): number {
  return ratio(c.tp, c.tp + c.fp);
}
export function recall(c: Confusion): number {
  return ratio(c.tp, c.tp + c.fn);
}
export function specificity(c: Confusion): number {
  return ratio(c.tn, c.tn + c.fp);
}

/** F-beta score; beta > 1 weighs recall more and beta < 1 weighs precision more. */
export function fBeta(c: Confusion, beta = 1): number {
  const b2 = beta * beta;
  return ratio((1 + b2) * c.tp, (1 + b2) * c.tp + b2 * c.fn + c.fp);
}

/** Matthews correlation coefficient, the Pearson correlation between predicted and true labels. */
export function matthews(c: Confusion): number {
  const den = Math.sqrt((c.tp + c.fp) * (c.tp + c.fn) * (c.tn + c.fp) * (c.tn + c.fn));
  return den === 0 ? 0 : (c.tp * c.tn - c.fp * c.fn) / den;
}

/** Cohen's kappa: agreement beyond what the marginal frequencies give by chance. */
export function cohenKappa(c: Confusion): number {
  const n = c.tp + c.tn + c.fp + c.fn;
  if (n === 0) return 0;
  const observed = (c.tp + c.tn) / n;
  const expected = ((c.tp + c.fp) * (c.tp + c.fn) + (c.tn + c.fn) * (c.tn + c.fp)) / (n * n);
  return expected === 1 ? 0 : (observed - expected) / (1 - expected);
}

export interface CurvePoint {
  threshold: number;
  x: number;
  y: number;
}

/** Distinct thresholds from high to low, starting above the largest score. */
function thresholdsOf(scores: readonly number[]): number[] {
  const distinct = [...new Set(scores)].sort((a, b) => b - a);
  return [Infinity, ...distinct];
}

/** ROC curve: false positive rate against true positive rate for every threshold. */
export function rocCurve(scores: readonly number[], labels: readonly number[]): CurvePoint[] {
  return thresholdsOf(scores).map((t) => {
    const c = confusionAt(scores, labels, t);
    return { threshold: t, x: 1 - specificity(c), y: recall(c) };
  });
}

/** Area under a piecewise linear curve given by points sorted by x. */
export function trapezoidArea(points: readonly { x: number; y: number }[]): number {
  let area = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) area += ((b.x - a.x) * (a.y + b.y)) / 2;
  }
  return area;
}

/**
 * AUC as the probability that a random positive scores above a random
 * negative, counting ties as one half; it equals the trapezoidal area
 * under the ROC curve.
 */
export function auc(scores: readonly number[], labels: readonly number[]): number {
  const pos = scores.filter((_, i) => labels[i] === 1);
  const neg = scores.filter((_, i) => labels[i] !== 1);
  if (pos.length === 0 || neg.length === 0) return 0;
  let wins = 0;
  for (const p of pos) for (const q of neg) wins += p > q ? 1 : p === q ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

/** Precision-recall curve: recall against precision for every threshold that predicts some positive. */
export function prCurve(scores: readonly number[], labels: readonly number[]): CurvePoint[] {
  return thresholdsOf(scores)
    .slice(1)
    .map((t) => {
      const c = confusionAt(scores, labels, t);
      return { threshold: t, x: recall(c), y: precision(c) };
    });
}

/** Average precision: the sum of precision at each threshold weighted by the increase in recall. */
export function averagePrecision(scores: readonly number[], labels: readonly number[]): number {
  let previousRecall = 0;
  let total = 0;
  for (const point of prCurve(scores, labels)) {
    total += (point.x - previousRecall) * point.y;
    previousRecall = point.x;
  }
  return total;
}

/** Average negative log likelihood of labels 0 and 1 under predicted probabilities. */
export function logLoss(probs: readonly number[], labels: readonly number[]): number {
  if (probs.length === 0) return 0;
  return (
    probs.reduce((s, p, i) => {
      const q = Math.min(1 - 1e-15, Math.max(1e-15, p));
      return s - (labels[i] === 1 ? Math.log(q) : Math.log(1 - q));
    }, 0) / probs.length
  );
}

/** Mean squared difference between predicted probabilities and outcomes. */
export function brierScore(probs: readonly number[], labels: readonly number[]): number {
  if (probs.length === 0) return 0;
  return probs.reduce((s, p, i) => s + (p - (labels[i] === 1 ? 1 : 0)) ** 2, 0) / probs.length;
}

export interface ReliabilityBin {
  lower: number;
  upper: number;
  meanPredicted: number;
  observed: number;
  count: number;
}

/** Equal width bins of predicted probability with the observed frequency of positives in each. */
export function reliabilityBins(
  probs: readonly number[],
  labels: readonly number[],
  bins: number,
): ReliabilityBin[] {
  const result: ReliabilityBin[] = Array.from({ length: bins }, (_, b) => ({
    lower: b / bins,
    upper: (b + 1) / bins,
    meanPredicted: 0,
    observed: 0,
    count: 0,
  }));
  probs.forEach((p, i) => {
    const bin = result[Math.min(bins - 1, Math.max(0, Math.floor(p * bins)))];
    if (!bin) return;
    bin.meanPredicted += p;
    bin.observed += labels[i] === 1 ? 1 : 0;
    bin.count += 1;
  });
  for (const bin of result) {
    if (bin.count > 0) {
      bin.meanPredicted /= bin.count;
      bin.observed /= bin.count;
    }
  }
  return result;
}

/** Expected calibration error: the count weighted gap between confidence and frequency. */
export function expectedCalibrationError(bins: readonly ReliabilityBin[]): number {
  const n = bins.reduce((s, b) => s + b.count, 0);
  return n === 0 ? 0 : bins.reduce((s, b) => s + (b.count * Math.abs(b.meanPredicted - b.observed)) / n, 0);
}

/**
 * Platt scaling: fits P(y = 1 | s) = 1 / (1 + exp(a s + b)) by Newton's
 * method on the log loss, mapping raw scores to calibrated probabilities.
 */
export function plattScaling(
  scores: readonly number[],
  labels: readonly number[],
  iterations = 50,
): { a: number; b: number; map: (s: number) => number } {
  let a = 0;
  let b = 0;
  for (let it = 0; it < iterations; it += 1) {
    let ga = 0;
    let gb = 0;
    let haa = 1e-9;
    let hab = 0;
    let hbb = 1e-9;
    scores.forEach((s, i) => {
      const p = 1 / (1 + Math.exp(a * s + b));
      const y = labels[i] === 1 ? 1 : 0;
      const d = y - p;
      ga += d * s;
      gb += d;
      const w = p * (1 - p);
      haa += w * s * s;
      hab += w * s;
      hbb += w;
    });
    const det = haa * hbb - hab * hab;
    if (Math.abs(det) < 1e-15) break;
    const da = (hbb * ga - hab * gb) / det;
    const db = (haa * gb - hab * ga) / det;
    a -= da;
    b -= db;
    if (Math.abs(da) + Math.abs(db) < 1e-10) break;
  }
  return { a, b, map: (s) => 1 / (1 + Math.exp(a * s + b)) };
}

/**
 * Isotonic regression by pool adjacent violators: the nondecreasing step
 * function of the score closest in squared error to the outcomes.
 */
export function isotonicRegression(
  scores: readonly number[],
  labels: readonly number[],
): { steps: { upTo: number; value: number }[]; map: (s: number) => number } {
  const order = scores.map((s, i) => ({ s, y: labels[i] === 1 ? 1 : 0 })).sort((p, q) => p.s - q.s);
  const blocks: { sum: number; count: number; upTo: number }[] = [];
  for (const item of order) {
    blocks.push({ sum: item.y, count: 1, upTo: item.s });
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1];
      const prev = blocks[blocks.length - 2];
      if (!last || !prev || prev.sum / prev.count <= last.sum / last.count) break;
      prev.sum += last.sum;
      prev.count += last.count;
      prev.upTo = last.upTo;
      blocks.pop();
    }
  }
  const steps = blocks.map((b) => ({ upTo: b.upTo, value: b.sum / b.count }));
  return {
    steps,
    map: (s) => {
      for (const step of steps) if (s <= step.upTo) return step.value;
      return steps[steps.length - 1]?.value ?? 0;
    },
  };
}

export interface RegressionMetrics {
  mae: number;
  mse: number;
  rmse: number;
  r2: number;
  mape: number;
}

export function regressionMetrics(y: readonly number[], yHat: readonly number[]): RegressionMetrics {
  const n = Math.max(1, y.length);
  const mean = y.reduce((s, v) => s + v, 0) / n;
  let abs = 0;
  let sq = 0;
  let tot = 0;
  let pct = 0;
  y.forEach((v, i) => {
    const r = v - (yHat[i] ?? 0);
    abs += Math.abs(r);
    sq += r * r;
    tot += (v - mean) ** 2;
    pct += v === 0 ? 0 : Math.abs(r / v);
  });
  return { mae: abs / n, mse: sq / n, rmse: Math.sqrt(sq / n), r2: tot === 0 ? 0 : 1 - sq / tot, mape: (100 * pct) / n };
}

/** Discounted cumulative gain of graded relevances in ranked order, cut at k. */
export function dcg(relevances: readonly number[], k = relevances.length): number {
  return relevances.slice(0, k).reduce((s, rel, i) => s + (2 ** rel - 1) / Math.log2(i + 2), 0);
}

/** DCG divided by the DCG of the ideal order. */
export function ndcg(relevances: readonly number[], k = relevances.length): number {
  const ideal = dcg([...relevances].sort((a, b) => b - a), k);
  return ideal === 0 ? 0 : dcg(relevances, k) / ideal;
}

/** Average precision of a ranked list of binary relevances (relevant items found at their ranks). */
export function rankedAveragePrecision(relevant: readonly number[]): number {
  let hits = 0;
  let total = 0;
  relevant.forEach((r, i) => {
    if (r > 0) {
      hits += 1;
      total += hits / (i + 1);
    }
  });
  return hits === 0 ? 0 : total / hits;
}

/** Reciprocal rank of the first relevant item, 0 if none. */
export function reciprocalRank(relevant: readonly number[]): number {
  const index = relevant.findIndex((r) => r > 0);
  return index < 0 ? 0 : 1 / (index + 1);
}

/** Cumulative gain: fraction of positives captured when targeting the top fraction by score. */
export function gainCurve(scores: readonly number[], labels: readonly number[]): { x: number; y: number }[] {
  const order = scores.map((s, i) => ({ s, y: labels[i] === 1 ? 1 : 0 })).sort((a, b) => b.s - a.s);
  const positives = order.reduce((s, o) => s + o.y, 0);
  const points = [{ x: 0, y: 0 }];
  let captured = 0;
  order.forEach((o, i) => {
    captured += o.y;
    points.push({ x: (i + 1) / order.length, y: positives === 0 ? 0 : captured / positives });
  });
  return points;
}

/** Expected cost per case of a confusion matrix under a cost matrix with zero cost for correct answers. */
export function expectedCost(c: Confusion, costFalsePositive: number, costFalseNegative: number): number {
  const n = c.tp + c.fp + c.tn + c.fn;
  return n === 0 ? 0 : (c.fp * costFalsePositive + c.fn * costFalseNegative) / n;
}

/** Bayes optimal threshold on a calibrated probability for the given error costs. */
export function costThreshold(costFalsePositive: number, costFalseNegative: number): number {
  return costFalsePositive / (costFalsePositive + costFalseNegative);
}

/** Per class precision and recall and their macro, micro and weighted averages from a K x K matrix (rows true). */
export function multiclassAverages(matrix: readonly (readonly number[])[]): {
  precision: number[];
  recall: number[];
  f1: number[];
  macroF1: number;
  microF1: number;
  weightedF1: number;
} {
  const k = matrix.length;
  const rowSum = matrix.map((row) => row.reduce((s, v) => s + v, 0));
  const colSum = Array.from({ length: k }, (_, j) => matrix.reduce((s, row) => s + (row[j] ?? 0), 0));
  const diag = Array.from({ length: k }, (_, i) => matrix[i]?.[i] ?? 0);
  const prec = diag.map((d, i) => ratio(d, colSum[i] ?? 0));
  const rec = diag.map((d, i) => ratio(d, rowSum[i] ?? 0));
  const f1 = prec.map((p, i) => ratio(2 * p * (rec[i] ?? 0), p + (rec[i] ?? 0)));
  const total = rowSum.reduce((s, v) => s + v, 0);
  return {
    precision: prec,
    recall: rec,
    f1,
    macroF1: f1.reduce((s, v) => s + v, 0) / Math.max(1, k),
    microF1: ratio(diag.reduce((s, v) => s + v, 0), total),
    weightedF1: f1.reduce((s, v, i) => s + v * (rowSum[i] ?? 0), 0) / Math.max(1, total),
  };
}
