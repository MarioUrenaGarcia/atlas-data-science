/**
 * Tick values for a logarithmic axis on [lo, hi]. A log scale's default ticks
 * mark every integer multiple within each decade, which crowds the labels on
 * narrow screens; this keeps 1, 2 and 5 times each power of ten, and falls back
 * to powers of ten alone (or every other one) until at most `maxCount` remain.
 */
export function logTicks(lo: number, hi: number, maxCount = 6): number[] {
  if (!(lo > 0) || !(hi > lo)) return [];
  const first = Math.floor(Math.log10(lo));
  const last = Math.ceil(Math.log10(hi));
  const candidates = (mantissas: number[], every: number): number[] => {
    const values: number[] = [];
    for (let k = first; k <= last; k += 1) {
      if ((k - first) % every !== 0) continue;
      for (const m of mantissas) {
        // Rounding keeps values such as 0.3 from turning into 0.30000000000000004.
        const v = Number((m * 10 ** k).toPrecision(12));
        if (v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9)) values.push(v);
      }
    }
    return values;
  };
  const options = [candidates([1, 2, 5], 1), candidates([1], 1)];
  for (const values of options) if (values.length <= maxCount && values.length >= 2) return values;
  for (let every = 2; every <= last - first + 1; every += 1) {
    const values = candidates([1], every);
    if (values.length <= maxCount) return values.length >= 2 ? values : [lo, hi];
  }
  return [lo, hi];
}
