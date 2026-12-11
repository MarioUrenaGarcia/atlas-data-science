import type { AlgorithmDefinition } from './types.ts';

/** Bound for algorithms that never report done, such as a diverging iteration. */
export const MAX_TRACE_STEPS = 500;

/** Every state from the initial one to the final one, in order. */
export function traceStates<S>(
  algorithm: Pick<AlgorithmDefinition<S>, 'init' | 'step' | 'done'>,
  values: Record<string, unknown>,
  maxSteps = MAX_TRACE_STEPS,
): S[] {
  const states = [algorithm.init(values)];
  let current = states[0] as S;
  while (!algorithm.done(current) && states.length <= maxSteps) {
    current = algorithm.step(current);
    states.push(current);
  }
  return states;
}
