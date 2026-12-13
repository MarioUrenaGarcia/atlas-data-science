export const ITO_FUNCTION_IDS = ['cuadrado', 'cubo', 'exponencial', 'seno', 'geometrico'] as const;
export type ItoFunctionId = (typeof ITO_FUNCTION_IDS)[number];

/** Function f(t, x) with the partial derivatives used by Itô's formula. */
export interface ItoFunction {
  f: (t: number, x: number) => number;
  /** df/dt */
  ft: (t: number, x: number) => number;
  /** df/dx */
  fx: (t: number, x: number) => number;
  /** d^2f/dx^2 */
  fxx: (t: number, x: number) => number;
}

export interface GeometricParameters {
  s0: number;
  mu: number;
  sigma: number;
}

/**
 * Functions of Brownian motion used to compare Itô's formula with the
 * ordinary chain rule. The geometric case is f(t, x) = s0 exp((mu - sigma^2/2) t + sigma x),
 * whose value at x = W_t is geometric Brownian motion.
 */
export function itoFunction(id: ItoFunctionId, g: GeometricParameters): ItoFunction {
  switch (id) {
    case 'cuadrado':
      return { f: (_, x) => x * x, ft: () => 0, fx: (_, x) => 2 * x, fxx: () => 2 };
    case 'cubo':
      return { f: (_, x) => x ** 3, ft: () => 0, fx: (_, x) => 3 * x * x, fxx: (_, x) => 6 * x };
    case 'exponencial':
      return {
        f: (_, x) => Math.exp(x),
        ft: () => 0,
        fx: (_, x) => Math.exp(x),
        fxx: (_, x) => Math.exp(x),
      };
    case 'seno':
      return {
        f: (_, x) => Math.sin(x),
        ft: () => 0,
        fx: (_, x) => Math.cos(x),
        fxx: (_, x) => -Math.sin(x),
      };
    case 'geometrico': {
      const a = g.mu - (g.sigma * g.sigma) / 2;
      const value = (t: number, x: number) => g.s0 * Math.exp(a * t + g.sigma * x);
      return {
        f: value,
        ft: (t, x) => a * value(t, x),
        fx: (t, x) => g.sigma * value(t, x),
        fxx: (t, x) => g.sigma * g.sigma * value(t, x),
      };
    }
  }
}

export interface ItoComparison {
  /** f(t_k, W_k): the true value along the path. */
  exact: Float64Array;
  /** f(0, 0) plus the sums of f_t dt and f_x dW: the ordinary chain rule. */
  ordinary: Float64Array;
  /** The ordinary sums plus (1/2) f_xx dt: Itô's formula. */
  ito: Float64Array;
  /** Accumulated (1/2) f_xx dt, the Itô correction. */
  correction: Float64Array;
}

/**
 * Builds f(W_t) step by step on the grid of a Brownian path in two ways. The
 * gap between the true value and the ordinary chain rule approaches the
 * integral of (1/2) f_xx dt, and Itô's formula closes it as dt shrinks.
 */
export function itoComparison(path: Float64Array, dt: number, fn: ItoFunction): ItoComparison {
  const n = path.length;
  const exact = new Float64Array(n);
  const ordinary = new Float64Array(n);
  const ito = new Float64Array(n);
  const correction = new Float64Array(n);
  const start = fn.f(0, path[0] ?? 0);
  exact[0] = start;
  ordinary[0] = start;
  ito[0] = start;
  for (let k = 0; k < n - 1; k += 1) {
    const t = k * dt;
    const w = path[k] ?? 0;
    const dW = (path[k + 1] ?? 0) - w;
    const first = fn.ft(t, w) * dt + fn.fx(t, w) * dW;
    const second = 0.5 * fn.fxx(t, w) * dt;
    exact[k + 1] = fn.f(t + dt, path[k + 1] ?? 0);
    ordinary[k + 1] = (ordinary[k] ?? 0) + first;
    correction[k + 1] = (correction[k] ?? 0) + second;
    ito[k + 1] = (ito[k] ?? 0) + first + second;
  }
  return { exact, ordinary, ito, correction };
}
