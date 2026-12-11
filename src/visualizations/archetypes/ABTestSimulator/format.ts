/** Percentage with a fixed number of decimals, for conversion rates and differences. */
export const pct = (v: number, digits = 2) => `${(v * 100).toFixed(digits)} %`;
