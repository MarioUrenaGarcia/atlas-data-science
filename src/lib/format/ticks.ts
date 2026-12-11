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
    if (values.length <= maxCount && values.length >= 2) return values;
  }
  // A narrow domain such as [3, 8] holds a single round value: keep it between the ends.
  const single = candidates([1, 2, 5], 1).filter((v) => v > lo && v < hi);
  return single.length === 1 && maxCount >= 3 ? [lo, single[0] as number, hi] : [lo, hi];
}

const SUPERSCRIPTS: Record<string, string> = {
  '-': '\u207b',
  '0': '\u2070',
  '1': '\u00b9',
  '2': '\u00b2',
  '3': '\u00b3',
  '4': '\u2074',
  '5': '\u2075',
  '6': '\u2076',
  '7': '\u2077',
  '8': '\u2078',
  '9': '\u2079',
};

/** 10 raised to an integer exponent, written with superscript digits (10⁻¹²). */
export function powerOfTen(exponent: number): string {
  return `10${[...String(Math.round(exponent))].map((c) => SUPERSCRIPTS[c] ?? c).join('')}`;
}

/**
 * Label for a tick on a logarithmic axis. Values with one significant digit,
 * the kind logTicks returns, are written without trailing zeros (0.01, 0.0005,
 * 200); very small or very large ones as 5 × 10 with a superscript exponent.
 * Any other value keeps three significant digits.
 */
export function formatLogTick(value: number): string {
  if (!(value > 0) || !Number.isFinite(value)) return String(value);
  const exponent = Math.floor(Math.log10(value));
  const mantissa = Number((value / 10 ** exponent).toPrecision(3));
  if (exponent < -4 || exponent > 5) {
    const power = powerOfTen(exponent);
    return mantissa === 1 ? power : `${mantissa} \u00d7 ${power}`;
  }
  return String(Number(value.toPrecision(3)));
}
