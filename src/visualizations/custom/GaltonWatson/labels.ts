import type { OffspringId } from '../../../lib/stochastic/branching.ts';

export const OFFSPRING_LABELS: Record<OffspringId, string> = {
  poisson: 'Poisson',
  binomial: 'Binomial con tres intentos',
  geometrica: 'Geométrica',
  'cero-o-dos': 'Cero o dos (fisión binaria)',
};

export const OFFSPRING_OPTIONS = (Object.keys(OFFSPRING_LABELS) as OffspringId[]).map((value) => ({
  value,
  label: OFFSPRING_LABELS[value],
}));
