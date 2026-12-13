import { logisticPredict, logisticRegression } from '../../../lib/dataprep/logistic.ts';
import {
  binaryMetrics,
  type BinaryMetrics,
  type LabeledPoint,
} from '../../../lib/dataprep/shift.ts';

export interface PlaneClassifier {
  coefficients: number[];
  /** y coordinate of the decision boundary (probability 0.5) at a given x. */
  boundaryAt: (x: number) => number;
  predict: (p: { x: number; y: number }) => 0 | 1;
}

/** Logistic regression on the two coordinates, optionally with case weights. */
export function fitPlane(
  points: readonly LabeledPoint[],
  weights?: readonly number[],
): PlaneClassifier {
  const fit = logisticRegression(
    points.map((p) => [1, p.x, p.y]),
    points.map((p) => p.label),
    { ridge: 1e-3, ...(weights ? { weights } : {}) },
  );
  const [b0 = 0, b1 = 0, b2 = 1] = fit.coefficients;
  return {
    coefficients: fit.coefficients,
    boundaryAt: (x) => -(b0 + b1 * x) / (Math.abs(b2) < 1e-9 ? 1e-9 : b2),
    predict: (p) => (logisticPredict(fit.coefficients, [1, p.x, p.y]) >= 0.5 ? 1 : 0),
  };
}

export function evaluate(model: PlaneClassifier, points: readonly LabeledPoint[]): BinaryMetrics {
  return binaryMetrics(
    points.map((p) => p.label),
    points.map((p) => model.predict(p)),
  );
}
