import { Random } from '../../../lib/random/index.ts';
import type { XY } from '../../core/svg/CurvePath.tsx';

export const MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

/** Points of a series indexed from t = 1, with NaN left as gaps. */
export function toPoints(values: readonly number[], start = 1): XY[] {
  return values.map((y, i) => ({ x: i + start, y }));
}

export function range(values: readonly number[], pad = 0.08): [number, number] {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return [0, 1];
  let lo = Math.min(...finite);
  let hi = Math.max(...finite);
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const margin = (hi - lo) * pad;
  return [lo - margin, hi + margin];
}

export function mean(values: readonly number[]): number {
  const finite = values.filter((v) => Number.isFinite(v));
  return finite.reduce((a, b) => a + b, 0) / Math.max(1, finite.length);
}

export function sd(values: readonly number[]): number {
  const finite = values.filter((v) => Number.isFinite(v));
  const m = mean(finite);
  return Math.sqrt(finite.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, finite.length - 1));
}

/** Correlation between each value and the previous one (lag-1 Pearson correlation). */
export function lagOneCorrelation(values: readonly number[]): number {
  const a = values.slice(1);
  const b = values.slice(0, -1);
  const ma = mean(a);
  const mb = mean(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = (a[i] ?? 0) - ma;
    const y = (b[i] ?? 0) - mb;
    num += x * y;
    da += x * x;
    db += y * y;
  }
  return num / Math.sqrt(da * db);
}

/**
 * Daily sales of a store in thousands of pesos: slow growth, a weekly pattern
 * with busy weekends and persistent noise, so consecutive days resemble each
 * other.
 */
export function dailySales(n: number, seed: number): number[] {
  const random = new Random(seed);
  const weekly = [-2, -1.5, -1, -0.5, 1, 3, 1];
  let noise = 0;
  return Array.from({ length: n }, (_, t) => {
    noise = 0.6 * noise + random.normal(0, 0.8);
    return 20 + 0.08 * t + (weekly[t % 7] ?? 0) + noise;
  });
}

/** Seasonal shape of a monthly series that peaks in summer, centered at zero. */
export const SUMMER_SHAPE = [-0.6, -0.55, -0.35, -0.1, 0.2, 0.55, 1, 0.9, 0.3, -0.25, -0.5, -0.6];

export interface ComponentsSettings {
  trend: boolean;
  seasonal: boolean;
  cycle: boolean;
  noise: boolean;
  slope: number;
  amplitude: number;
  cycleMonths: number;
  noiseSd: number;
}

export interface Components {
  trend: number[];
  seasonal: number[];
  cycle: number[];
  noise: number[];
  total: number[];
}

/** Monthly tourists (thousands) built as the sum of the enabled components. */
export function buildComponents(n: number, s: ComponentsSettings, seed: number): Components {
  const random = new Random(seed);
  const trend = Array.from({ length: n }, (_, t) => (s.trend ? 100 + s.slope * t : 100));
  const seasonal = Array.from({ length: n }, (_, t) =>
    s.seasonal ? s.amplitude * (SUMMER_SHAPE[t % 12] ?? 0) : 0,
  );
  // The cycle speeds up and slows down, so its length varies around cycleMonths
  // and its peaks do not repeat on a fixed calendar.
  let phase = 0;
  const cycle = Array.from({ length: n }, (_, t) => {
    const value = s.cycle ? 6 * Math.sin(phase) : 0;
    const stretch = 1 + 0.35 * Math.sin((2 * Math.PI * t) / (2.7 * s.cycleMonths));
    phase += (2 * Math.PI) / (s.cycleMonths * stretch);
    return value;
  });
  const noise = Array.from({ length: n }, () => (s.noise ? random.normal(0, s.noiseSd) : 0));
  const total = trend.map((v, t) => v + (seasonal[t] ?? 0) + (cycle[t] ?? 0) + (noise[t] ?? 0));
  return { trend, seasonal, cycle, noise, total };
}

/**
 * Monthly series with trend and summer peak. With growing amplitude the peak
 * is proportional to the level (multiplicative); otherwise it is fixed.
 */
export function monthlySeasonal(years: number, growing: boolean, seed: number): number[] {
  const random = new Random(seed);
  return Array.from({ length: years * 12 }, (_, t) => {
    const level = 100 + 2.5 * t;
    const shape = SUMMER_SHAPE[t % 12] ?? 0;
    const seasonal = growing ? level * 0.35 * shape : 45 * shape;
    return level + seasonal + random.normal(0, growing ? 0.02 * level : 4);
  });
}

/**
 * Monthly series with level 100 and a July effect of 50 that grows 5 a year
 * or jumps to 90 halfway, plus optional small noise; used to show how STL
 * follows a changing seasonal pattern.
 */
export function growingJuly(
  years: number,
  seed: number,
  outlier: boolean,
  noise = true,
  pattern: 'lineal' | 'salto' = 'lineal',
): number[] {
  const random = new Random(seed);
  return Array.from({ length: years * 12 }, (_, t) => {
    const year = Math.floor(t / 12);
    const month = t % 12;
    const effect = pattern === 'lineal' ? 50 + 5 * year : year < years / 2 ? 50 : 90;
    const july = month === 6 ? effect : 0;
    const spike = outlier && t === years * 6 + 2 ? 80 : 0;
    const e = random.normal(0, 2);
    return 100 + july + spike + (noise ? e : 0);
  });
}

/** Month (0 = January) in which Easter Sunday falls for each year (anonymous Gregorian algorithm). */
export function easterMonth(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return Math.floor((h + l - 7 * m + 114) / 31) - 1;
}

export const X13_FIRST_YEAR = 2014;

/**
 * Monthly sales with a multiplicative seasonal pattern, an Easter effect of 8 %
 * in the month where Easter falls (March or April) and an additive outlier.
 */
export function easterSales(years: number, seed: number): { values: number[]; easter: number[] } {
  const random = new Random(seed);
  const easter: number[] = [];
  const values = Array.from({ length: years * 12 }, (_, t) => {
    const year = X13_FIRST_YEAR + Math.floor(t / 12);
    const month = t % 12;
    const isEaster = easterMonth(year) === month ? 1 : 0;
    easter.push(isEaster);
    const level = 100 * 1.004 ** t;
    const seasonal = 1 + 0.12 * (SUMMER_SHAPE[month] ?? 0);
    const outlier = t === years * 12 - 20 ? 1.25 : 1;
    return level * seasonal * (1 + 0.08 * isEaster) * outlier * Math.exp(random.normal(0, 0.01));
  });
  return { values, easter };
}

/**
 * Monthly series whose seasonal pattern drifts: each month's effect follows
 * its own random walk from year to year, so a seasonal difference leaves
 * white noise plus the yearly growth.
 */
export function driftingSeasonal(years: number, seed: number): number[] {
  const random = new Random(seed);
  const effects = SUMMER_SHAPE.map((s) => 45 * s);
  return Array.from({ length: years * 12 }, (_, t) => {
    const month = t % 12;
    if (t >= 12) effects[month] = (effects[month] ?? 0) + random.normal(0, 4);
    return 100 + 2.5 * t + (effects[month] ?? 0);
  });
}

/** Monthly passengers whose seasonal swing grows with the level, for variance transformations. */
export function growingPassengers(years: number, seed: number): number[] {
  const random = new Random(seed);
  return Array.from({ length: years * 12 }, (_, t) => {
    const level = 100 * Math.exp(0.025 * t);
    return level * Math.exp(0.25 * (SUMMER_SHAPE[t % 12] ?? 0) + random.normal(0, 0.03));
  });
}

/** Monthly rainfall (mm) with a rainy season from June to September and variable years. */
export function monthlyRain(years: number, seed: number): number[] {
  const random = new Random(seed);
  const base = [10, 8, 12, 25, 60, 150, 185, 170, 140, 60, 18, 10];
  return Array.from({ length: years * 12 }, (_, t) => {
    const month = t % 12;
    const b = base[month] ?? 0;
    return Math.max(0, b * (1 + random.normal(0, month >= 5 && month <= 8 ? 0.15 : 0.3)));
  });
}

export type SimpleProcess =
  'ruido' | 'ar1' | 'caminata' | 'tendencia' | 'estacional' | 'diferencia';

/** One path of a simple process, used by the correlogram and stationarity views. */
export function simpleProcess(kind: SimpleProcess, n: number, seed: number, phi = 0.6): number[] {
  const random = new Random(seed);
  const e = Array.from({ length: n + 1 }, () => random.normal(0, 1));
  switch (kind) {
    case 'ruido':
      return e.slice(1);
    case 'ar1': {
      let y = (e[0] ?? 0) / Math.sqrt(1 - phi * phi);
      return e.slice(1).map((v) => (y = phi * y + v));
    }
    case 'caminata': {
      let y = 0;
      return e.slice(1).map((v) => (y += v));
    }
    case 'diferencia': {
      let y = 0;
      const walk = e.map((v) => (y += v));
      return walk.slice(1).map((v, t) => v - (walk[t] ?? 0));
    }
    case 'tendencia':
      return e.slice(1).map((v, t) => 0.08 * t + v);
    case 'estacional':
      return e.slice(1).map((v, t) => 3 * Math.cos((2 * Math.PI * (t - 6)) / 12) + 0.8 * v);
  }
}
