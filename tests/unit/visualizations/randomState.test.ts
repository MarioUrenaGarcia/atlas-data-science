import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  applyRandomUpdate,
  createRandomEntry,
} from '../../../src/visualizations/core/useSeededRandom.ts';

const draws = (random: Random, count: number) =>
  Array.from({ length: count }, (_, index) => (index % 2 ? random.normal() : random.next()));

describe('Random snapshot', () => {
  it('continues exactly where it was taken, including the cached normal', () => {
    const original = new Random(42);
    draws(original, 7);
    // An odd number of normals leaves the second value of the polar method cached.
    original.normal();
    const copy = Random.fromSnapshot(original.snapshot());
    expect(draws(copy, 25)).toEqual(draws(original, 25));
  });

  it('is plain data that does not share state with the generator', () => {
    const generator = new Random(7);
    const snapshot = generator.snapshot();
    draws(generator, 10);
    expect(Random.fromSnapshot(snapshot).next()).toBe(new Random(7).next());
  });
});

describe('applyRandomUpdate', () => {
  // A simulation step that draws a random number of samples, like the views do.
  const step = (previous: number[], random: Random) => {
    const count = 1 + random.int(0, 3);
    return [...previous, ...Array.from({ length: count }, () => random.normal())];
  };
  const start = () => createRandomEntry('k|5', 5, () => [] as number[]);

  it('is pure: the same previous entry gives the same result every time', () => {
    const entry = start();
    const once = applyRandomUpdate(entry, 'k|5', step);
    const twice = applyRandomUpdate(entry, 'k|5', step);
    expect(twice).toEqual(once);
  });

  it('gives the same sequence whether or not each update runs twice first', () => {
    let single = start();
    let doubled = start();
    for (let index = 0; index < 20; index += 1) {
      single = applyRandomUpdate(single, 'k|5', step);
      // React in development runs the updater twice and keeps the second result.
      applyRandomUpdate(doubled, 'k|5', step);
      doubled = applyRandomUpdate(doubled, 'k|5', step);
    }
    expect(doubled.value).toEqual(single.value);
  });

  it('chains queued updates so each one continues the sequence', () => {
    const entry = start();
    const first = applyRandomUpdate(entry, 'k|5', step);
    const second = applyRandomUpdate(first, 'k|5', step);
    expect(second.value.slice(0, first.value.length)).toEqual(first.value);
    expect(second.value.length).toBeGreaterThan(first.value.length);
  });

  it('ignores an update queued for a previous key', () => {
    const entry = start();
    expect(applyRandomUpdate(entry, 'otra|5', step)).toBe(entry);
  });
});
