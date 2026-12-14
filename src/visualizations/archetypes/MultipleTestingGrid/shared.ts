import { normal } from '../../../lib/distributions/index.ts';
import {
  benjaminiHochberg,
  benjaminiYekutieli,
  bonferroni,
  hochberg,
  holm,
  sidak,
} from '../../../lib/inference/multiple.ts';
import type { Random } from '../../../lib/random/index.ts';
import type { PROCEDURES } from './schema.ts';

export type Procedure = (typeof PROCEDURES)[number];

const standard = normal(0, 1);

export const PROCEDURE_OPTIONS: { value: Procedure; label: string }[] = [
  { value: 'ninguno', label: 'Sin corrección' },
  { value: 'bonferroni', label: 'Bonferroni' },
  { value: 'sidak', label: 'Šidák' },
  { value: 'holm', label: 'Holm' },
  { value: 'hochberg', label: 'Hochberg' },
  { value: 'benjamini-hochberg', label: 'Benjamini-Hochberg' },
  { value: 'benjamini-yekutieli', label: 'Benjamini-Yekutieli' },
];

export const PROCEDURE_NAMES: Record<Procedure, string> = Object.fromEntries(
  PROCEDURE_OPTIONS.map((o) => [o.value, o.label]),
) as Record<Procedure, string>;

/** True for the procedures that control the false discovery rate rather than the familywise error. */
export function controlsFdr(procedure: Procedure): boolean {
  return procedure === 'benjamini-hochberg' || procedure === 'benjamini-yekutieli';
}

/** Adjusted p-values for the chosen procedure; without correction they are the raw p-values. */
export function adjust(p: readonly number[], procedure: Procedure): number[] {
  switch (procedure) {
    case 'ninguno':
      return [...p];
    case 'bonferroni':
      return bonferroni(p);
    case 'sidak':
      return sidak(p);
    case 'holm':
      return holm(p);
    case 'hochberg':
      return hochberg(p);
    case 'benjamini-hochberg':
      return benjaminiHochberg(p);
    case 'benjamini-yekutieli':
      return benjaminiYekutieli(p);
  }
}

export interface Family {
  /** True when the null hypothesis of the test is false (there is a real effect). */
  real: boolean[];
  z: number[];
  p: number[];
}

/**
 * One family of m two-sided z tests: the first round(m (1 - pi0)) have a real
 * effect `effect` (in standard errors), the rest are true nulls. The order is
 * shuffled so real effects are spread over the grid.
 */
export function simulateFamily(g: Random, m: number, pi0: number, effect: number): Family {
  const realCount = Math.round(m * (1 - pi0));
  const real = g.shuffle(Array.from({ length: m }, (_, i) => i < realCount));
  const z = real.map((r) => g.normal(r ? effect : 0, 1));
  const p = z.map((v) => 2 * (1 - standard.cdf(Math.abs(v))));
  return { real, z, p };
}

export interface FamilyOutcome {
  rejections: number;
  falsePositives: number;
  truePositives: number;
  realCount: number;
}

export function outcome(family: Family, decisions: readonly boolean[]): FamilyOutcome {
  let rejections = 0;
  let falsePositives = 0;
  let truePositives = 0;
  decisions.forEach((d, i) => {
    if (!d) return;
    rejections += 1;
    if (family.real[i]) truePositives += 1;
    else falsePositives += 1;
  });
  return {
    rejections,
    falsePositives,
    truePositives,
    realCount: family.real.filter(Boolean).length,
  };
}
