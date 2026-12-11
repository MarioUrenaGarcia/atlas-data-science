/**
 * Normal hierarchical model for group estimates y_j with known standard
 * errors s_j: y_j ~ N(theta_j, s_j^2), theta_j ~ N(mu, tau^2). Complete,
 * no and partial pooling; the marginal posterior of tau on a grid with flat
 * priors on mu and tau; and empirical Bayes, which plugs in the tau that
 * maximizes the marginal likelihood.
 */

export interface Group {
  y: number;
  s: number;
}

/** Precision-weighted mean of the groups when every theta_j equals mu (complete pooling). */
export function completePooling(groups: readonly Group[]): { mean: number; se: number } {
  const w = groups.map((g) => 1 / g.s ** 2);
  const total = w.reduce((a, b) => a + b, 0);
  return {
    mean: groups.reduce((s, g, j) => s + (w[j] ?? 0) * g.y, 0) / total,
    se: Math.sqrt(1 / total),
  };
}

/**
 * Partial pooling for fixed mu and tau: each theta_j is pulled from y_j
 * toward mu by the factor B_j = s_j^2 / (s_j^2 + tau^2).
 */
export function partialPooling(
  groups: readonly Group[],
  mu: number,
  tau: number,
): { mean: number; sd: number; shrinkage: number }[] {
  return groups.map((g) => {
    if (tau === 0) return { mean: mu, sd: 0, shrinkage: 1 };
    const precision = 1 / g.s ** 2 + 1 / tau ** 2;
    const shrinkage = g.s ** 2 / (g.s ** 2 + tau ** 2);
    return {
      mean: (g.y / g.s ** 2 + mu / tau ** 2) / precision,
      sd: Math.sqrt(1 / precision),
      shrinkage,
    };
  });
}

/** Posterior of mu given tau with a flat prior: normal with precision-weighted mean. */
export function muGivenTau(
  groups: readonly Group[],
  tau: number,
): { mean: number; variance: number } {
  const w = groups.map((g) => 1 / (g.s ** 2 + tau ** 2));
  const total = w.reduce((a, b) => a + b, 0);
  return {
    mean: groups.reduce((s, g, j) => s + (w[j] ?? 0) * g.y, 0) / total,
    variance: 1 / total,
  };
}

/**
 * Log marginal posterior of tau (flat priors on mu and tau, up to a
 * constant): mu and the theta_j are integrated out analytically.
 */
export function logTauPosterior(groups: readonly Group[], tau: number): number {
  const { mean, variance } = muGivenTau(groups, tau);
  return (
    0.5 * Math.log(variance) +
    groups.reduce((s, g) => {
      const v = g.s ** 2 + tau ** 2;
      return s - 0.5 * Math.log(v) - (g.y - mean) ** 2 / (2 * v);
    }, 0)
  );
}

/** Normalized posterior of tau on an equally spaced grid. */
export function tauPosteriorGrid(groups: readonly Group[], grid: readonly number[]): number[] {
  const logs = grid.map((t) => logTauPosterior(groups, t));
  const max = Math.max(...logs);
  const raw = logs.map((l) => Math.exp(l - max));
  const h = grid.length > 1 ? (grid[1] ?? 0) - (grid[0] ?? 0) : 1;
  const total = raw.reduce((s, v) => s + v, 0) * h;
  return raw.map((v) => v / total);
}

/**
 * Posterior means of theta_j averaging the partial pooling estimates over
 * the grid posterior of tau (and over mu given tau).
 */
export function hierarchicalMeans(groups: readonly Group[], grid: readonly number[]): number[] {
  const post = tauPosteriorGrid(groups, grid);
  const total = post.reduce((s, v) => s + v, 0);
  return groups.map((_, j) =>
    grid.reduce((s, tau, i) => {
      const { mean: mu } = muGivenTau(groups, tau);
      const theta = partialPooling(groups, mu, tau)[j]?.mean ?? 0;
      return s + ((post[i] ?? 0) / total) * theta;
    }, 0),
  );
}

/**
 * Empirical Bayes: tau is estimated by maximizing the marginal likelihood of
 * the y_j (mu profiled out) on the grid, and then treated as known.
 */
export function empiricalBayesTau(groups: readonly Group[], grid: readonly number[]): number {
  const loglik = (tau: number) => {
    const { mean } = muGivenTau(groups, tau);
    return groups.reduce((s, g) => {
      const v = g.s ** 2 + tau ** 2;
      return s - 0.5 * Math.log(v) - (g.y - mean) ** 2 / (2 * v);
    }, 0);
  };
  return grid.reduce((best, t) => (loglik(t) > loglik(best) ? t : best), grid[0] ?? 0);
}
