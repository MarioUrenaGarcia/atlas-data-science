import { Random } from '../random/index.ts';

const mean = (values: readonly number[]) =>
  values.length === 0 ? Number.NaN : values.reduce((a, b) => a + b, 0) / values.length;

function variance(values: readonly number[]): number {
  const m = mean(values);
  return values.length < 2 ? 0 : values.reduce((a, v) => a + (v - m) ** 2, 0) / (values.length - 1);
}

const logistic = (x: number) => 1 / (1 + Math.exp(-x));

/* Observational study against a randomized experiment. */

export interface ConfoundedSpec {
  n: number;
  effect: number;
  /** Effect of the confounder on the outcome per standard deviation. */
  confounderOnOutcome: number;
  /** Log-odds of treatment per standard deviation of the confounder when units choose. */
  confounderOnTreatment: number;
  noise: number;
  base: number;
}

export interface Person {
  z: number;
  treated: boolean;
  y: number;
}

/** People with a confounder z; treatment is chosen through z (observational) or by coin flip (randomized). */
export function confoundedStudy(
  spec: ConfoundedSpec,
  randomized: boolean,
  random: Random,
): Person[] {
  return Array.from({ length: spec.n }, () => {
    const z = random.normal();
    const treated = randomized
      ? random.next() < 0.5
      : random.next() < logistic(spec.confounderOnTreatment * z);
    const y =
      spec.base +
      spec.effect * (treated ? 1 : 0) +
      spec.confounderOnOutcome * z +
      spec.noise * random.normal();
    return { z, treated, y };
  });
}

export function differenceInMeans(people: readonly Person[]): number {
  return (
    mean(people.filter((p) => p.treated).map((p) => p.y)) -
    mean(people.filter((p) => !p.treated).map((p) => p.y))
  );
}

/* Blinding and placebo. */

export type Blinding = 'abierto' | 'simple' | 'doble';
export type ControlKind = 'placebo' | 'ninguno';

export interface BlindingSpec {
  perArm: number;
  effect: number;
  /** Improvement any patient feels from receiving something (pill or procedure). */
  placeboResponse: number;
  /** Extra improvement reported by a patient who knows the treatment is active. */
  expectation: number;
  /** Extra improvement recorded by an assessor who knows the patient got the treatment. */
  assessorBias: number;
  noise: number;
}

export interface ArmOutcome {
  values: number[];
  /** Average contribution of each component to the arm. */
  parts: { efecto: number; placebo: number; expectativa: number; evaluador: number };
}

/** Outcomes of a two-arm trial under a blinding scheme and a control type. */
export function blindedTrial(
  spec: BlindingSpec,
  blinding: Blinding,
  control: ControlKind,
  random: Random,
): { treated: ArmOutcome; control: ArmOutcome } {
  const patientKnows = blinding === 'abierto' || control === 'ninguno';
  const assessorKnows = blinding !== 'doble' || control === 'ninguno';
  const arm = (active: boolean): ArmOutcome => {
    const placebo = active || control === 'placebo' ? spec.placeboResponse : 0;
    const expectation = active && patientKnows ? spec.expectation : 0;
    const assessor = active && assessorKnows ? spec.assessorBias : 0;
    const effect = active ? spec.effect : 0;
    const values = Array.from(
      { length: spec.perArm },
      () => effect + placebo + expectation + assessor + spec.noise * random.normal(),
    );
    return {
      values,
      parts: { efecto: effect, placebo, expectativa: expectation, evaluador: assessor },
    };
  };
  return { treated: arm(true), control: arm(false) };
}

/* Repeated measures and crossover. */

export interface RepeatedSpec {
  subjects: number;
  conditions: number;
  /** Mean of each condition. */
  means: readonly number[];
  /** Standard deviation between subjects (each subject's own level). */
  between: number;
  /** Standard deviation within a subject from one measurement to the next. */
  within: number;
}

/** Each row is a subject measured under every condition; rows share the subject's own level. */
export function repeatedMeasures(spec: RepeatedSpec, random: Random): number[][] {
  return Array.from({ length: spec.subjects }, () => {
    const level = spec.between * random.normal();
    return Array.from(
      { length: spec.conditions },
      (_, c) => (spec.means[c] ?? 0) + level + spec.within * random.normal(),
    );
  });
}

/** Independent groups with the same total number of measurements: every value comes from a new subject. */
export function independentGroups(spec: RepeatedSpec, random: Random): number[][] {
  return Array.from({ length: spec.subjects }, () =>
    Array.from(
      { length: spec.conditions },
      (_, c) =>
        (spec.means[c] ?? 0) + spec.between * random.normal() + spec.within * random.normal(),
    ),
  );
}

/** Difference between the last and the first condition, averaged over subjects. */
export function conditionContrast(rows: readonly (readonly number[])[]): number {
  const last = (rows[0]?.length ?? 1) - 1;
  return mean(rows.map((r) => (r[last] ?? 0) - (r[0] ?? 0)));
}

export interface CrossoverSpec {
  perSequence: number;
  effect: number;
  periodEffect: number;
  carryover: number;
  between: number;
  within: number;
  base: number;
}

export interface CrossoverSubject {
  sequence: 'AB' | 'BA';
  period1: number;
  period2: number;
}

/**
 * Two-period crossover: sequence AB receives the control A then the treatment
 * B; sequence BA the reverse. Carryover adds the treatment's lingering effect
 * to the second period of sequence BA.
 */
export function crossoverTrial(spec: CrossoverSpec, random: Random): CrossoverSubject[] {
  const subjects: CrossoverSubject[] = [];
  for (const sequence of ['AB', 'BA'] as const) {
    for (let i = 0; i < spec.perSequence; i += 1) {
      const level = spec.base + spec.between * random.normal();
      const firstTreated = sequence === 'BA';
      const period1 = level + (firstTreated ? spec.effect : 0) + spec.within * random.normal();
      const period2 =
        level +
        spec.periodEffect +
        (firstTreated ? spec.carryover : spec.effect) +
        spec.within * random.normal();
      subjects.push({ sequence, period1, period2 });
    }
  }
  return subjects;
}

/** Standard crossover estimate: half the difference between the sequences' mean period differences. */
export function crossoverEstimate(subjects: readonly CrossoverSubject[]): number {
  const diff = (s: CrossoverSubject) => s.period2 - s.period1;
  const ab = mean(subjects.filter((s) => s.sequence === 'AB').map(diff));
  const ba = mean(subjects.filter((s) => s.sequence === 'BA').map(diff));
  return (ab - ba) / 2;
}

/* Experimental units, observational units and nesting. */

export interface ClusteredSpec {
  unitsPerArm: number;
  observationsPerUnit: number;
  effect: number;
  /** Standard deviation between experimental units (tanks, classrooms). */
  unitSd: number;
  /** Standard deviation between observations within a unit (fish, students). */
  observationSd: number;
  base: number;
}

export interface ClusteredData {
  /** Observations of each unit; the first half of the units are treated. */
  units: number[][];
  treated: boolean[];
}

export function clusteredExperiment(spec: ClusteredSpec, random: Random): ClusteredData {
  const units: number[][] = [];
  const treated: boolean[] = [];
  for (let u = 0; u < 2 * spec.unitsPerArm; u += 1) {
    const isTreated = u < spec.unitsPerArm;
    const level = spec.base + (isTreated ? spec.effect : 0) + spec.unitSd * random.normal();
    units.push(
      Array.from(
        { length: spec.observationsPerUnit },
        () => level + spec.observationSd * random.normal(),
      ),
    );
    treated.push(isTreated);
  }
  return { units, treated };
}

/**
 * Two analyses of the same data: the correct one compares unit means (one
 * value per experimental unit) and the pseudoreplicated one treats every
 * observation as independent. Returns the estimate and both standard errors.
 */
export function clusteredAnalysis(data: ClusteredData): {
  estimate: number;
  seUnits: number;
  seNaive: number;
} {
  const unitMeans = data.units.map(mean);
  const a = unitMeans.filter((_, i) => data.treated[i]);
  const b = unitMeans.filter((_, i) => !data.treated[i]);
  const estimate = mean(a) - mean(b);
  const seUnits = Math.sqrt(variance(a) / a.length + variance(b) / b.length);
  const obsA = data.units.filter((_, i) => data.treated[i]).flat();
  const obsB = data.units.filter((_, i) => !data.treated[i]).flat();
  const seNaive = Math.sqrt(variance(obsA) / obsA.length + variance(obsB) / obsB.length);
  return { estimate, seUnits, seNaive };
}

export interface NestedSpec {
  groups: number;
  subgroupsPerGroup: number;
  replicates: number;
  groupSd: number;
  subgroupSd: number;
  errorSd: number;
  base: number;
}

/** A three-level nested layout: values[group][subgroup][replicate]. */
export function nestedData(spec: NestedSpec, random: Random): number[][][] {
  return Array.from({ length: spec.groups }, () => {
    const g = spec.base + spec.groupSd * random.normal();
    return Array.from({ length: spec.subgroupsPerGroup }, () => {
      const s = g + spec.subgroupSd * random.normal();
      return Array.from({ length: spec.replicates }, () => s + spec.errorSd * random.normal());
    });
  });
}

/**
 * Variance components of a balanced nested design by the method of moments
 * (expected mean squares). Negative estimates are truncated at zero.
 */
export function nestedComponents(values: readonly (readonly (readonly number[])[])[]): {
  group: number;
  subgroup: number;
  error: number;
} {
  const a = values.length;
  const b = values[0]?.length ?? 1;
  const n = values[0]?.[0]?.length ?? 1;
  const grand = mean(values.flat(2));
  const groupMeans = values.map((g) => mean(g.flat()));
  const subMeans = values.map((g) => g.map(mean));
  let ssA = 0;
  let ssB = 0;
  let ssE = 0;
  values.forEach((g, i) => {
    ssA += b * n * ((groupMeans[i] ?? 0) - grand) ** 2;
    g.forEach((s, j) => {
      ssB += n * ((subMeans[i]?.[j] ?? 0) - (groupMeans[i] ?? 0)) ** 2;
      s.forEach((y) => (ssE += (y - (subMeans[i]?.[j] ?? 0)) ** 2));
    });
  });
  const msA = ssA / Math.max(1, a - 1);
  const msB = ssB / Math.max(1, a * (b - 1));
  const msE = ssE / Math.max(1, a * b * (n - 1));
  return {
    error: msE,
    subgroup: Math.max(0, (msB - msE) / n),
    group: Math.max(0, (msA - msB) / (b * n)),
  };
}

/* Treatment against control over time. */

export interface ControlSpec {
  perArm: number;
  effect: number;
  /** Change that happens to everybody between the two measurements (season, maturation). */
  trend: number;
  noise: number;
  base: number;
}

/** Before and after values for a treated group and a control group. */
export function beforeAfter(
  spec: ControlSpec,
  random: Random,
): { treated: [number, number][]; control: [number, number][] } {
  const person = (active: boolean): [number, number] => {
    const level = spec.base + spec.noise * random.normal();
    return [
      level + 0.4 * spec.noise * random.normal(),
      level + spec.trend + (active ? spec.effect : 0) + 0.4 * spec.noise * random.normal(),
    ];
  };
  return {
    treated: Array.from({ length: spec.perArm }, () => person(true)),
    control: Array.from({ length: spec.perArm }, () => person(false)),
  };
}

export { mean as average, variance as sampleVariance };
