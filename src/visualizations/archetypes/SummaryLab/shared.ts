import { beta, gamma } from '../../../lib/distributions/index.ts';
import type { ContinuousDistribution } from '../../../lib/distributions/types.ts';
import type { SummaryLabConfig } from './schema.ts';

/** Probability left outside the plotted range on the right. */
const UPPER_TAIL = 0.001;
const PAD = 1.05;

export function posteriorOf(config: SummaryLabConfig): ContinuousDistribution {
  return config.familia === 'beta' ? beta(config.a, config.b) : gamma(config.a, config.b);
}

export function familyText(config: SummaryLabConfig): string {
  return config.familia === 'beta'
    ? `Beta(${config.a}, ${config.b})`
    : `Gamma(${config.a}, ${config.b})`;
}

export function familyTex(config: SummaryLabConfig): string {
  return config.familia === 'beta'
    ? `\\operatorname{Beta}(${config.a},\\ ${config.b})`
    : `\\operatorname{Gamma}(${config.a},\\ ${config.b})`;
}

/** Plotted range: from 0 to a high quantile, capped at 1 for a beta. */
export function plotRange(config: SummaryLabConfig, d: ContinuousDistribution): [number, number] {
  const hi = d.quantile(1 - UPPER_TAIL) * PAD;
  return [0, config.familia === 'beta' ? Math.min(1, hi) : hi];
}

/** Mode of Beta(a, b) or Gamma(a, b) in closed form, or the boundary when it diverges there. */
export function closedMode(config: SummaryLabConfig): number {
  if (config.familia === 'gamma') return config.a >= 1 ? (config.a - 1) / config.b : 0;
  if (config.a > 1 && config.b > 1) return (config.a - 1) / (config.a + config.b - 2);
  return config.a <= 1 ? 0 : 1;
}
