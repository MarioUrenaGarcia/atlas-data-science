import { Random } from '../../../lib/random/index.ts';

export interface ScoredData {
  scores: number[];
  labels: number[];
}

/**
 * Scores of a binary classifier: negatives follow N(0, 1) and positives
 * N(d, 1), with a fixed share of positives. The separation d is the
 * distance between the classes in standard deviations.
 */
export function scoredData(seed: number, n: number, separation: number, prevalence: number): ScoredData {
  const random = new Random(seed);
  const positives = Math.max(1, Math.min(n - 1, Math.round(n * prevalence)));
  const scores: number[] = [];
  const labels: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const positive = i < positives;
    labels.push(positive ? 1 : 0);
    scores.push(random.normal(positive ? separation : 0, 1));
  }
  return { scores, labels };
}

/** Histogram counts of the scores of one class on a fixed grid of bins. */
export function classHistogram(
  data: ScoredData,
  label: number,
  domain: [number, number],
  bins: number,
): { x0: number; x1: number; value: number }[] {
  const width = (domain[1] - domain[0]) / bins;
  const counts = new Array<number>(bins).fill(0);
  data.scores.forEach((s, i) => {
    if (data.labels[i] !== label) return;
    const bin = Math.floor((s - domain[0]) / width);
    if (bin >= 0 && bin < bins) counts[bin] = (counts[bin] ?? 0) + 1;
  });
  return counts.map((value, i) => ({ x0: domain[0] + i * width, x1: domain[0] + (i + 1) * width, value }));
}
