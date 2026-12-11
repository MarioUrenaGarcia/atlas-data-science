import { describe, expect, it } from 'vitest';
import { Random } from '../../../src/lib/random/index.ts';
import {
  energyPerSpin,
  gibbsUpProbability,
  ISING_CRITICAL_TEMPERATURE,
  isingLattice,
  isingSweep,
  magnetization,
  neighborSum,
  onsagerMagnetization,
} from '../../../src/lib/stochastic/ising.ts';

describe('Ising model', () => {
  it('has the known critical temperature', () => {
    expect(ISING_CRITICAL_TEMPERATURE).toBeCloseTo(2.269185, 6);
  });

  it('computes energy and magnetization of the ordered state', () => {
    const spins = isingLattice(8, 'arriba', new Random(1));
    expect(magnetization(spins)).toBe(1);
    expect(energyPerSpin(spins, 8)).toBe(-2);
    expect(neighborSum(spins, 8, 0, 0)).toBe(4);
  });

  it('computes the checkerboard energy', () => {
    const size = 6;
    const spins = new Int8Array(size * size);
    for (let r = 0; r < size; r += 1)
      for (let c = 0; c < size; c += 1) spins[r * size + c] = (r + c) % 2 === 0 ? 1 : -1;
    expect(energyPerSpin(spins, size)).toBe(2);
    expect(magnetization(spins)).toBe(0);
  });

  it('uses the heat bath probability', () => {
    expect(gibbsUpProbability(0, 0.4)).toBe(0.5);
    expect(gibbsUpProbability(4, 0.5)).toBeCloseTo(1 / (1 + Math.exp(-4)), 12);
  });

  it('gives the Onsager magnetization', () => {
    expect(onsagerMagnetization(2)).toBeCloseTo(0.911319, 5);
    expect(onsagerMagnetization(3)).toBe(0);
  });

  it('stays ordered at low temperature and matches Onsager', () => {
    for (const dynamics of ['metropolis', 'gibbs'] as const) {
      const random = new Random(5);
      const spins = isingLattice(24, 'arriba', random);
      let total = 0;
      for (let sweep = 0; sweep < 400; sweep += 1) {
        isingSweep(spins, 24, 1 / 1.8, dynamics, random);
        if (sweep >= 100) total += Math.abs(magnetization(spins));
      }
      expect(Math.abs(total / 300 - onsagerMagnetization(1.8))).toBeLessThan(0.03);
    }
  });

  it('disorders at high temperature', () => {
    const random = new Random(6);
    const spins = isingLattice(32, 'arriba', random);
    let total = 0;
    for (let sweep = 0; sweep < 300; sweep += 1) {
      isingSweep(spins, 32, 1 / 5, 'metropolis', random);
      if (sweep >= 100) total += Math.abs(magnetization(spins));
    }
    expect(total / 200).toBeLessThan(0.1);
  });
});
