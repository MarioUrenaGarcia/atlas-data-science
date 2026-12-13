import { describe, expect, it } from 'vitest';
import { normalizeNumber } from '../../../src/visualizations/core/parameters.ts';
import { fitStep } from '../../../src/visualizations/archetypes/DistributionExplorer/fitStep.ts';

describe('fitStep', () => {
  it('keeps the preferred step when every value already sits on its grid', () => {
    expect(fitStep(0, 0.05, [0.5, 1.35, 2])).toBe(0.05);
  });

  it('refines an integer step until n = 500 survives a minimum of 1', () => {
    const step = fitStep(1, 5, [500, 20, 1000], true);
    expect(step).toBe(1);
    const control = { type: 'number' as const, key: 'n', label: 'n', min: 1, max: 1000, step };
    expect(normalizeNumber({ ...control, default: 500 }, 500)).toBe(500);
  });

  it('refines a decimal step so critical values keep their three decimals', () => {
    const step = fitStep(-6, 0.03, [-2.571, 2.571]);
    expect(step).toBeLessThanOrEqual(0.03);
    const control = { type: 'number' as const, key: 'a', label: 'a', min: -6, max: 6, step };
    expect(normalizeNumber({ ...control, default: 0 }, 2.571)).toBe(2.571);
    expect(normalizeNumber({ ...control, default: 0 }, -2.571)).toBe(-2.571);
  });

  it('fits probabilities with a minimum that is not a multiple of the step', () => {
    const step = fitStep(0.0005, 0.001, [0.004, 0.1, 0.005]);
    expect(step).toBe(0.0005);
  });

  it('ignores missing values', () => {
    expect(fitStep(0, 0.1, [undefined, 0.3])).toBe(0.1);
  });
});
