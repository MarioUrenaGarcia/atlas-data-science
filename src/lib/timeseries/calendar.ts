import { centeredMovingAverage } from './decomposition.ts';
import { ols } from './unitRoot.ts';

/** Passes of trend estimation and regression; three are enough for the estimates to settle. */
const PASSES = 3;

export interface CalendarAdjustment {
  /** Seasonal factor of each month (multiplicative, geometric mean one). */
  factors: number[];
  /** Estimated Easter factor, or one when not modeled. */
  easterFactor: number;
  /** Estimated outlier factor, or one when not modeled. */
  outlierFactor: number;
  /** Seasonally and calendar adjusted series. */
  adjusted: number[];
}

/**
 * Seasonal adjustment in the spirit of X-13ARIMA-SEATS, reduced to its core:
 * the log series minus its centered moving average is regressed on month
 * dummies and, optionally, an Easter indicator and an outlier indicator, so
 * calendar effects and the outlier do not contaminate the monthly factors.
 * The trend is re-estimated after removing those effects a few times.
 * The adjusted series divides by the seasonal and Easter factors and keeps
 * the outlier, as official adjusted series do.
 */
export function adjustCalendar(
  values: readonly number[],
  easter: readonly number[],
  outlierAt: number | null,
  modelEaster: boolean,
  modelOutlier: boolean,
): CalendarAdjustment {
  const m = 12;
  const logs = values.map((v) => Math.log(v));
  const hasOutlier = modelOutlier && outlierAt !== null;
  let beta = 0;
  let gamma = 0;
  let coefficients: number[] = [];
  // The moving average would spread the calendar and outlier effects over its
  // window, so the trend is recomputed after removing the current estimates.
  for (let pass = 0; pass < PASSES; pass += 1) {
    const cleaned = logs.map(
      (l, t) => l - beta * (easter[t] ?? 0) - (hasOutlier && t === outlierAt ? gamma : 0),
    );
    const trend = centeredMovingAverage(cleaned, m);
    const rows: number[][] = [];
    const target: number[] = [];
    logs.forEach((l, t) => {
      const tr = trend[t] ?? Number.NaN;
      if (!Number.isFinite(tr)) return;
      const row: number[] = Array.from({ length: m }, (_, j) => (t % m === j ? 1 : 0));
      if (modelEaster) row.push(easter[t] ?? 0);
      if (hasOutlier) row.push(t === outlierAt ? 1 : 0);
      rows.push(row);
      target.push(l - tr);
    });
    coefficients = ols(rows, target)?.coefficients ?? [];
    beta = modelEaster ? (coefficients[m] ?? 0) : 0;
    gamma = hasOutlier ? (coefficients[m + (modelEaster ? 1 : 0)] ?? 0) : 0;
  }
  const monthly = coefficients.slice(0, m);
  const center = monthly.reduce((a, b) => a + b, 0) / m;
  const seasonalLog = monthly.map((c) => c - center);
  const adjusted = logs.map((l, t) =>
    Math.exp(l - (seasonalLog[t % m] ?? 0) - beta * (easter[t] ?? 0)),
  );
  return {
    factors: seasonalLog.map((s) => Math.exp(s)),
    easterFactor: Math.exp(beta),
    outlierFactor: Math.exp(gamma),
    adjusted,
  };
}
