import { describe, expect, it } from 'vitest';
import { submoduleSortKey } from '../../../scripts/content/compile.ts';
import { submoduleKeySchema } from '../../../src/content/schema.ts';
import {
  adaBoost,
  boostingScore,
  bootstrapCounts,
  drawFeatures,
  errorRate,
  forestDataset,
  forestPredict,
  growForest,
  growTree,
  impurity,
  impurityImportance,
  leafOf,
  outOfBag,
  permutationImportance,
  splitsOf,
  treeVote,
} from '../../../src/lib/ml/forest.ts';
import { Random } from '../../../src/lib/random/index.ts';

const ones = (n: number) => Array.from({ length: n }, () => 1);

describe('impurity', () => {
  it('matches the Gini and entropy formulas', () => {
    expect(impurity(0.5)).toBeCloseTo(0.5, 12);
    expect(impurity(0.6)).toBeCloseTo(0.48, 12);
    expect(impurity(0)).toBe(0);
    expect(impurity(0.5, 'entropia')).toBeCloseTo(1, 12);
    expect(impurity(0.25, 'entropia')).toBeCloseTo(0.811278, 6);
  });
});

describe('drawFeatures', () => {
  it('returns distinct variables and all of them when m >= p', () => {
    const drawn = drawFeatures(6, 3, new Random(1));
    expect(new Set(drawn).size).toBe(3);
    expect(drawn.every((j) => j >= 0 && j < 6)).toBe(true);
    expect(drawFeatures(4, 4, new Random(1))).toEqual([0, 1, 2, 3]);
  });
});

describe('growTree', () => {
  // Class 1 exactly when x1 > 2.5: one cut separates the classes.
  const X = [
    [1, 5],
    [2, 1],
    [3, 4],
    [4, 2],
    [0, 3],
    [5, 0],
  ];
  const y = [0, 0, 1, 1, 0, 1];

  it('finds the separating cut with its weighted Gini decrease', () => {
    const tree = growTree(X, y, ones(6), { maxDepth: 5, minLeaf: 1, mtry: 2 }, new Random(0));
    const [root] = splitsOf(tree);
    expect(root?.feature).toBe(0);
    expect(root?.threshold).toBeCloseTo(2.5, 12);
    // 6 x 0.5 - 0 - 0
    expect(root?.decrease).toBeCloseTo(3, 12);
    expect(splitsOf(tree)).toHaveLength(1);
    expect(treeVote(tree, [4.5, 0])).toBe(1);
    expect(treeVote(tree, [0.5, 0])).toBe(0);
  });

  it('counts bootstrap multiplicities as weights', () => {
    const tree = growTree(
      X,
      y,
      [3, 0, 1, 0, 0, 2],
      { maxDepth: 0, minLeaf: 1, mtry: 2 },
      new Random(0),
    );
    expect(tree.kind).toBe('hoja');
    expect(tree.weight).toBe(6);
    expect(tree.p1).toBeCloseTo(0.5, 12);
  });

  it('respects the maximum depth and the minimum leaf size', () => {
    const random = new Random(3);
    const data = forestDataset('lunas', 120, 0.3, [], random);
    const shallow = growTree(
      data.X,
      data.y,
      ones(120),
      { maxDepth: 2, minLeaf: 1, mtry: 2 },
      random,
    );
    expect(splitsOf(shallow).every((s) => s.depth < 2)).toBe(true);
    const coarse = growTree(
      data.X,
      data.y,
      ones(120),
      { maxDepth: 20, minLeaf: 15, mtry: 2 },
      random,
    );
    for (const split of splitsOf(coarse)) {
      expect(split.left.weight).toBeGreaterThanOrEqual(15);
      expect(split.right.weight).toBeGreaterThanOrEqual(15);
    }
    expect(leafOf(coarse, [0, 0]).weight).toBeGreaterThanOrEqual(15);
  });
});

describe('bootstrap and out of bag', () => {
  it('draws n samples with replacement leaving about 36.8 % out', () => {
    const random = new Random(11);
    let left = 0;
    const trials = 200;
    const n = 500;
    for (let t = 0; t < trials; t += 1) {
      const counts = bootstrapCounts(n, random);
      expect(counts.reduce((a, b) => a + b, 0)).toBe(n);
      left += counts.filter((c) => c === 0).length;
    }
    expect(left / (trials * n)).toBeCloseTo((1 - 1 / n) ** n, 2);
  });

  it('uses only the trees that left each sample out', () => {
    const data = forestDataset('lunas', 100, 0.3, [], new Random(5));
    const forest = growForest(data.X, data.y, { trees: 30, maxDepth: 20, minLeaf: 1, mtry: 1 }, 5);
    const oob = outOfBag(forest, data.X, data.y);
    data.y.forEach((_, i) => {
      const outside = forest.inBag.filter((counts) => counts[i] === 0).length;
      expect(oob.votes[i]).toBe(outside);
    });
    expect(oob.covered[29]).toBe(100);
  });
});

describe('random forest', () => {
  it('nests: the first trees do not depend on the total', () => {
    const data = forestDataset('circulo', 80, 0.15, [], new Random(2));
    const small = growForest(data.X, data.y, { trees: 3, maxDepth: 20, minLeaf: 1, mtry: 1 }, 9);
    const large = growForest(data.X, data.y, { trees: 10, maxDepth: 20, minLeaf: 1, mtry: 1 }, 9);
    expect(large.inBag.slice(0, 3)).toEqual(small.inBag);
    expect(splitsOf(large.trees[2]!).map((s) => s.threshold)).toEqual(
      splitsOf(small.trees[2]!).map((s) => s.threshold),
    );
  });

  it('beats the average single tree on noisy data', () => {
    const train = forestDataset('lunas', 200, 0.3, [], new Random(4));
    const test = forestDataset('lunas', 600, 0.3, [], new Random(4 + 1_000_003));
    const forest = growForest(
      train.X,
      train.y,
      { trees: 60, maxDepth: 20, minLeaf: 1, mtry: 1 },
      4,
    );
    const single =
      forest.trees.reduce(
        (sum, tree) => sum + errorRate(test.X, test.y, (x) => treeVote(tree, x)),
        0,
      ) / forest.trees.length;
    const voted = errorRate(test.X, test.y, (x) => forestPredict(forest.trees, x));
    expect(voted).toBeLessThan(single - 0.03);
  });

  it('gives no permutation importance to pure noise and normalizes impurity importance', () => {
    const train = forestDataset('lunas', 200, 0.3, ['ruido'], new Random(4));
    const test = forestDataset('lunas', 600, 0.3, ['ruido'], new Random(4 + 1_000_003));
    const forest = growForest(
      train.X,
      train.y,
      { trees: 60, maxDepth: 20, minLeaf: 1, mtry: 1 },
      4,
    );
    const mdi = impurityImportance(forest.trees, 3);
    expect(mdi.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const { increase } = permutationImportance(forest.trees, test.X, test.y, 3, 1);
    expect(Math.abs(increase[2] ?? 1)).toBeLessThan(0.02);
    expect(increase[1] ?? 0).toBeGreaterThan(0.1);
  });
});

describe('adaBoost', () => {
  it('separates a checkerboard with depth-2 trees and fails with stumps', () => {
    const train = forestDataset('tablero', 200, 0.05, [], new Random(1));
    const deep = adaBoost(train.X, train.y, 50, 2);
    const stumps = adaBoost(train.X, train.y, 50, 1);
    const error = (model: ReturnType<typeof adaBoost>) =>
      errorRate(train.X, train.y, (x) => (boostingScore(model, x) >= 0 ? 1 : 0));
    expect(error(deep)).toBeLessThan(0.1);
    expect(error(stumps)).toBeGreaterThan(0.3);
  });
});

describe('nested submodule keys', () => {
  it('accepts N.M.K and sorts it between its parent and the next submodule', () => {
    expect(submoduleKeySchema.safeParse('13.7.1').success).toBe(true);
    expect(submoduleKeySchema.safeParse('13.7.1.2').success).toBe(false);
    const keys = ['13.8', '13.7.1', '13.10', '13.7'];
    const sorted = [...keys].sort((a, b) => {
      const [a1, a2, a3] = submoduleSortKey(a);
      const [b1, b2, b3] = submoduleSortKey(b);
      return a1 - b1 || a2 - b2 || a3 - b3;
    });
    expect(sorted).toEqual(['13.7', '13.7.1', '13.8', '13.10']);
  });
});
