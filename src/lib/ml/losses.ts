export type RegressionLossId = 'cuadratica' | 'absoluta' | 'huber';
export type ClassificationLossId = 'cero-uno' | 'bisagra' | 'logistica' | 'exponencial';

/** Losses of the residual r = y - prediction. */
export function regressionLoss(id: RegressionLossId, r: number, delta = 1): number {
  switch (id) {
    case 'cuadratica':
      return r * r;
    case 'absoluta':
      return Math.abs(r);
    case 'huber':
      return Math.abs(r) <= delta ? 0.5 * r * r : delta * (Math.abs(r) - 0.5 * delta);
  }
}

/**
 * Losses of the margin m = y f(x) with labels y in {-1, 1}. The logistic
 * loss is taken in base 2 so that, like the others, it equals 1 at m = 0
 * and upper bounds the 0-1 loss.
 */
export function classificationLoss(id: ClassificationLossId, m: number): number {
  switch (id) {
    case 'cero-uno':
      return m <= 0 ? 1 : 0;
    case 'bisagra':
      return Math.max(0, 1 - m);
    case 'logistica':
      return Math.log2(1 + Math.exp(-m));
    case 'exponencial':
      return Math.exp(-m);
  }
}

/** Average loss of the constant prediction c on the responses y. */
export function empiricalRiskConstant(
  id: RegressionLossId,
  y: readonly number[],
  c: number,
  delta = 1,
): number {
  if (y.length === 0) return 0;
  return y.reduce((s, value) => s + regressionLoss(id, value - c, delta), 0) / y.length;
}

/**
 * Constant that minimizes the empirical risk: the mean for the squared
 * loss, a median for the absolute loss and, for Huber, the root of the
 * clipped residual sum found by bisection.
 */
export function constantMinimizer(id: RegressionLossId, y: readonly number[], delta = 1): number {
  if (y.length === 0) return 0;
  const sortedY = [...y].sort((a, b) => a - b);
  if (id === 'cuadratica') return y.reduce((s, v) => s + v, 0) / y.length;
  if (id === 'absoluta') {
    const middle = Math.floor(sortedY.length / 2);
    return sortedY.length % 2 === 1
      ? (sortedY[middle] ?? 0)
      : ((sortedY[middle - 1] ?? 0) + (sortedY[middle] ?? 0)) / 2;
  }
  const clipped = (c: number) =>
    y.reduce((s, v) => s + Math.max(-delta, Math.min(delta, v - c)), 0);
  let lo = sortedY[0] ?? 0;
  let hi = sortedY[sortedY.length - 1] ?? 0;
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2;
    if (clipped(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
