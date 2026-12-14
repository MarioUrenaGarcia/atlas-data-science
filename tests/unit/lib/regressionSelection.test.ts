import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import { allSubsets, bestBySize, bestModel, maskMembers, stepwisePath } from '../../../src/lib/regression/selection.ts';

function data(seed: number, n: number) {
  const random = new Random(seed);
  const columns = Array.from({ length: 4 }, () => Array.from({ length: n }, () => random.normal(0, 1)));
  const y = columns[0]!.map((v, i) => 3 * v + 1.5 * columns[1]![i]! + random.normal(0, 1));
  return { columns, y };
}

describe('subset selection', () => {
  it('fits all 2^p models and gives Cp = p + 1 for the full model', () => {
    const { columns, y } = data(1, 80);
    const models = allSubsets(columns, y);
    expect(models).toHaveLength(16);
    const full = models.find((m) => m.mask === 15)!;
    expect(full.cp).toBeCloseTo(5, 10);
  });

  it('finds the true predictors with BIC and lowers RSS monotonically along the best models by size', () => {
    const { columns, y } = data(2, 200);
    const models = allSubsets(columns, y);
    expect(maskMembers(bestModel(models, 'bic')!.mask, 4)).toEqual([0, 1]);
    const best = bestBySize(models);
    for (let k = 1; k < best.length; k += 1) expect(best[k]!.rss).toBeLessThanOrEqual(best[k - 1]!.rss);
  });

  it('runs forward selection that adds the strongest predictor first and stops at the true model', () => {
    const { columns, y } = data(3, 200);
    const models = allSubsets(columns, y);
    const path = stepwisePath(models, 4, 'adelante', 'bic');
    expect(path[1]!.changed).toBe(0);
    expect(maskMembers(path[path.length - 1]!.mask, 4)).toEqual([0, 1]);
    const back = stepwisePath(models, 4, 'atras', 'bic');
    expect(maskMembers(back[back.length - 1]!.mask, 4)).toEqual([0, 1]);
  });
});
