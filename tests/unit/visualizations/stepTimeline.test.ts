import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '../../../src/visualizations/archetypes/AlgorithmStepper/algorithms/index.ts';
import {
  MAX_TRACE_STEPS,
  traceStates,
} from '../../../src/visualizations/archetypes/AlgorithmStepper/traceStates.ts';
import { initialValues } from '../../../src/visualizations/core/parameters.ts';
import { clampStep } from '../../../src/visualizations/core/useStepTimeline.ts';

describe('clampStep', () => {
  it('keeps the index between the first and the final state', () => {
    expect(clampStep(-3, 10)).toBe(0);
    expect(clampStep(4, 10)).toBe(4);
    expect(clampStep(12, 10)).toBe(10);
  });

  it('rounds fractional indices and survives invalid input', () => {
    expect(clampStep(2.6, 10)).toBe(3);
    expect(clampStep(Number.NaN, 10)).toBe(0);
    expect(clampStep(3, -1)).toBe(0);
  });
});

describe('traceStates', () => {
  for (const [id, algorithm] of Object.entries(ALGORITHMS)) {
    it(`${id}: ends in a final state and replays the same states`, () => {
      const values = initialValues(algorithm.parameters, {}) as Record<string, unknown>;
      const states = traceStates(algorithm as never, values);
      expect(states.length).toBeGreaterThan(1);
      expect(algorithm.done(states.at(-1) as never)).toBe(true);
      // The trace is deterministic: computing it again gives the same steps,
      // which is what makes going back to any step exact.
      expect(traceStates(algorithm as never, values)).toEqual(states);
    });
  }

  it('stops at the bound when an algorithm never finishes', () => {
    const states = traceStates(
      { init: () => 0, step: (n: number) => n + 1, done: () => false },
      {},
      20,
    );
    expect(states).toHaveLength(21);
    expect(MAX_TRACE_STEPS).toBeGreaterThan(20);
  });
});
