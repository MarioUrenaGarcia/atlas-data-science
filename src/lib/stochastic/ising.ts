import type { Random } from '../random/index.ts';

/** Critical temperature of the square-lattice Ising model with J = 1 and k_B = 1: 2 / log(1 + sqrt 2). */
export const ISING_CRITICAL_TEMPERATURE = 2 / Math.log(1 + Math.SQRT2);

export type IsingDynamics = 'metropolis' | 'gibbs';

/** Spins +1 or -1 on a size x size periodic lattice, stored row by row. */
export function isingLattice(
  size: number,
  initial: 'aleatorio' | 'arriba',
  random: Random,
): Int8Array {
  const spins = new Int8Array(size * size);
  for (let i = 0; i < spins.length; i += 1)
    spins[i] = initial === 'arriba' ? 1 : random.bernoulli(0.5) ? 1 : -1;
  return spins;
}

/** Sum of the four nearest neighbors of site (row, column) with periodic boundaries. */
export function neighborSum(spins: Int8Array, size: number, row: number, column: number): number {
  const up = ((row - 1 + size) % size) * size + column;
  const down = ((row + 1) % size) * size + column;
  const left = row * size + ((column - 1 + size) % size);
  const right = row * size + ((column + 1) % size);
  return (spins[up] ?? 0) + (spins[down] ?? 0) + (spins[left] ?? 0) + (spins[right] ?? 0);
}

/**
 * Probability that a Gibbs (heat bath) update sets the spin to +1 given the
 * sum h of its neighbors: 1 / (1 + exp(-2 beta (h + field))).
 */
export function gibbsUpProbability(neighbors: number, beta: number, field = 0): number {
  return 1 / (1 + Math.exp(-2 * beta * (neighbors + field)));
}

/**
 * One sweep (size^2 single-site updates at random sites) of Metropolis or
 * Gibbs dynamics for the energy H = -sum_<ij> s_i s_j - field sum_i s_i at
 * inverse temperature beta. Both leave the Boltzmann distribution invariant.
 * Returns the number of flipped spins.
 */
export function isingSweep(
  spins: Int8Array,
  size: number,
  beta: number,
  dynamics: IsingDynamics,
  random: Random,
  field = 0,
): number {
  let flips = 0;
  const n = size * size;
  for (let k = 0; k < n; k += 1) {
    const index = random.int(0, n - 1);
    const row = Math.floor(index / size);
    const column = index % size;
    const h = neighborSum(spins, size, row, column) + field;
    const spin = spins[index] ?? 1;
    if (dynamics === 'metropolis') {
      const delta = 2 * spin * h;
      if (delta <= 0 || random.next() < Math.exp(-beta * delta)) {
        spins[index] = -spin;
        flips += 1;
      }
    } else {
      const next = random.next() < 1 / (1 + Math.exp(-2 * beta * h)) ? 1 : -1;
      if (next !== spin) flips += 1;
      spins[index] = next;
    }
  }
  return flips;
}

/** Mean spin m = (1/N) sum s_i. */
export function magnetization(spins: Int8Array): number {
  let total = 0;
  for (const spin of spins) total += spin;
  return total / spins.length;
}

/** Energy per spin -(1/N) sum over nearest-neighbor pairs of s_i s_j (each pair once). */
export function energyPerSpin(spins: Int8Array, size: number): number {
  let total = 0;
  for (let row = 0; row < size; row += 1)
    for (let column = 0; column < size; column += 1) {
      const spin = spins[row * size + column] ?? 0;
      const right = spins[row * size + ((column + 1) % size)] ?? 0;
      const down = spins[((row + 1) % size) * size + column] ?? 0;
      total += spin * (right + down);
    }
  return -total / (size * size);
}

/**
 * Spontaneous magnetization of the infinite lattice (Onsager and Yang):
 * (1 - sinh(2/T)^-4)^(1/8) below the critical temperature and 0 above it.
 */
export function onsagerMagnetization(temperature: number): number {
  if (temperature >= ISING_CRITICAL_TEMPERATURE) return 0;
  const s = Math.sinh(2 / temperature);
  return (1 - s ** -4) ** 0.125;
}
