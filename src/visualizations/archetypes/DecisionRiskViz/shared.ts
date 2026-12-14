import {
  betaBayes,
  constantRule,
  minimaxRule,
  mle,
  risk,
  type LossKind,
  type Rule,
} from '../../../lib/inference/decision.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import type { LOSSES } from './schema.ts';

export type Loss = (typeof LOSSES)[number];

export const LOSS_OPTIONS: { value: Loss; label: string }[] = [
  { value: 'cuadratica', label: 'Cuadrática (d - θ)²' },
  { value: 'absoluta', label: 'Absoluta |d - θ|' },
  { value: 'cero-uno', label: '0-1: error mayor que 0.05' },
];

export const LOSS_NAMES: Record<Loss, string> = {
  cuadratica: 'cuadrática',
  absoluta: 'absoluta',
  'cero-uno': '0-1',
};

export interface Estimator {
  id: string;
  label: string;
  tex: string;
  color: string;
  risk: (theta: number) => number;
}

/**
 * Estimators of the share of customers who renew, from X renewals among n.
 * "Half" uses only the first n/2 customers; it is dominated by the MLE.
 */
export function estimators(n: number, a: number, b: number, kind: LossKind): Estimator[] {
  const make = (id: string, label: string, tex: string, color: string, rule: Rule): Estimator => ({
    id,
    label,
    tex,
    color,
    risk: (t) => risk(rule, n, t, kind),
  });
  const half = Math.max(1, Math.floor(n / 2));
  return [
    make('emv', 'Proporción observada X/n', '\\delta_1 = X/n', DATA_COLORS.primary, mle),
    make(
      'laplace',
      'Laplace (X + 1)/(n + 2)',
      '\\delta_2 = \\frac{X+1}{n+2}',
      DATA_COLORS.olive,
      betaBayes(1, 1),
    ),
    make(
      'minimax',
      'Minimax (X + √n/2)/(n + √n)',
      '\\delta_3 = \\frac{X + \\sqrt{n}/2}{n + \\sqrt{n}}',
      DATA_COLORS.tertiary,
      minimaxRule,
    ),
    make(
      'previa',
      `Bayes con Beta(${a}, ${b})`,
      `\\delta_4 = \\frac{X + ${a}}{n + ${a + b}}`,
      DATA_COLORS.quaternary,
      betaBayes(a, b),
    ),
    make('constante', 'Constante 1/2', '\\delta_5 = 1/2', DATA_COLORS.neutral, constantRule(0.5)),
    {
      id: 'mitad',
      label: `Proporción con la mitad (${half} ${half === 1 ? 'cliente' : 'clientes'})`,
      tex: `\\delta_6 = X_{${half}}/${half}`,
      color: DATA_COLORS.negative,
      risk: (t) => risk(mle, half, t, kind),
    },
  ];
}

export const THETA_STEPS = 50;
