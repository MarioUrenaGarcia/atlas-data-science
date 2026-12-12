import { describe, expect, it } from 'vitest';
import {
  type Circle,
  containmentChain,
  regionOf,
  vennLayout,
} from '../../../src/visualizations/archetypes/VennSets/geometry.ts';

/** Membership mask of each element of the universe: bit i is set when it belongs to set i. */
function masksOf(universe: number[], sets: number[][]): number[] {
  return universe.map((element) =>
    sets.reduce((mask, set, index) => (set.includes(element) ? mask | (1 << index) : mask), 0),
  );
}

describe('Venn layout', () => {
  const universe = Array.from({ length: 10 }, (_, index) => index + 1);

  it('finds a chain of three nested sets in any order', () => {
    const masks = masksOf(universe, [
      [1, 2, 3, 4],
      [1, 2],
      [1, 2, 3, 4, 5, 6, 7],
    ]);
    expect(containmentChain(masks, 3)).toEqual([1, 0, 2]);
  });

  it('keeps the usual picture when one set leaves another', () => {
    expect(
      containmentChain(
        masksOf(universe, [
          [1, 2],
          [2, 3],
          [1, 2, 3, 4],
        ]),
        3,
      ),
    ).toBeNull();
    expect(
      containmentChain(
        masksOf(universe, [
          [1, 2],
          [3, 4],
        ]),
        2,
      ),
    ).toBeNull();
    expect(
      containmentChain(
        masksOf(universe, [
          [1, 2],
          [1, 2],
        ]),
        2,
      ),
    ).toBeNull();
    expect(containmentChain(masksOf(universe, [[], [1, 2]]), 2)).toBeNull();
  });

  it('draws each nested circle inside the next one', () => {
    const layout = vennLayout(600, 400, 3, [1, 0, 2]);
    const [a, b, c] = layout.circles;
    if (!a || !b || !c) throw new Error('three circles expected');
    const contains = (outer: Circle, inner: Circle) =>
      Math.hypot(outer.cx - inner.cx, outer.cy - inner.cy) + inner.r < outer.r;
    expect(contains(a, b)).toBe(true);
    expect(contains(c, a)).toBe(true);
    // The center of the innermost circle belongs to the three sets.
    expect(regionOf(layout, b.cx, b.cy)).toBe(7);
  });
});
