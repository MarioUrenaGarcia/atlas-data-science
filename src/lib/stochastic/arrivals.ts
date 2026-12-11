import type { Random } from '../random/index.ts';

/**
 * First `count` arrival times of a Poisson process with the given rate: the
 * gaps between arrivals are independent exponential variables with mean
 * 1 / rate, and each arrival time is the running sum of the gaps.
 */
export function poissonArrivalTimes(random: Random, rate: number, count: number): number[] {
  const times: number[] = [];
  let t = 0;
  for (let k = 0; k < count; k += 1) {
    t += random.exponential(rate);
    times.push(t);
  }
  return times;
}

/** Number of arrival times less than or equal to t, by binary search on the sorted times. */
export function countUpTo(times: readonly number[], t: number): number {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((times[mid] ?? Infinity) <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Gaps between consecutive arrivals, counting the first one from time zero. */
export function interArrivalTimes(times: readonly number[]): number[] {
  return times.map((time, index) => time - (index === 0 ? 0 : (times[index - 1] ?? 0)));
}
