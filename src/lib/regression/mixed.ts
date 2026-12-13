import { designMatrix, ols } from './linear.ts';

export interface GroupedData {
  x: number[];
  y: number[];
  /** Group index of each observation, 0 to groups - 1. */
  group: number[];
}

export interface RandomInterceptFit {
  /** Fixed intercept and slope. */
  intercept: number;
  slope: number;
  /** Variance of the random intercepts (tau^2) and of the residual errors (sigma^2). */
  tau2: number;
  sigma2: number;
  /** Predicted random effect of each group, shrunk toward 0. */
  groupEffects: number[];
  /** Shrinkage factor of each group, tau^2 / (tau^2 + sigma^2 / n_j). */
  shrinkage: number[];
  icc: number;
  logLikelihood: number;
  iterations: number;
  method: 'ML' | 'REML';
}

const square = (v: number) => v * v;

/**
 * Random intercept model y_ij = b0 + b1 x_ij + u_j + e_ij with
 * u_j ~ N(0, tau^2) and e_ij ~ N(0, sigma^2), fitted by EM. The E step
 * gives each group's effect its conditional mean and variance; the M step
 * updates the fixed effects by least squares on y - u and the variances
 * from the expected sums of squares. REML adds to sigma^2 the information
 * lost in estimating the fixed effects, which removes the downward bias of
 * maximum likelihood in small samples.
 */
export function fitRandomIntercept(data: GroupedData, method: 'ML' | 'REML' = 'REML', maxIterations = 2000): RandomInterceptFit {
  const groups = Math.max(...data.group) + 1;
  const n = data.y.length;
  const counts = Array.from({ length: groups }, (_, j) => data.group.filter((g) => g === j).length);
  const start = ols(designMatrix([data.x]), data.y);
  let b0 = start?.coefficients[0] ?? 0;
  let b1 = start?.coefficients[1] ?? 0;
  let sigma2 = (start?.rss ?? 1) / n / 2;
  let tau2 = sigma2;
  let effects = Array.from({ length: groups }, () => 0);
  let conditionalVariance = Array.from({ length: groups }, () => 0);
  let iterations = 0;
  for (; iterations < maxIterations; iterations += 1) {
    // E step: conditional distribution of each u_j given the data.
    const residualSums = Array.from({ length: groups }, () => 0);
    data.y.forEach((v, i) => {
      const g = data.group[i] ?? 0;
      residualSums[g] = (residualSums[g] ?? 0) + v - b0 - b1 * (data.x[i] ?? 0);
    });
    conditionalVariance = counts.map((m) => 1 / (m / sigma2 + 1 / tau2));
    effects = residualSums.map((r, j) => (conditionalVariance[j] ?? 0) * (r / sigma2));
    // M step.
    const adjusted = data.y.map((v, i) => v - (effects[data.group[i] ?? 0] ?? 0));
    const fit = ols(designMatrix([data.x]), adjusted);
    const nextB0 = fit?.coefficients[0] ?? b0;
    const nextB1 = fit?.coefficients[1] ?? b1;
    const nextTau2 = effects.reduce((s, u, j) => s + u * u + (conditionalVariance[j] ?? 0), 0) / groups;
    let sse = 0;
    data.y.forEach((v, i) => {
      const g = data.group[i] ?? 0;
      sse += square(v - nextB0 - nextB1 * (data.x[i] ?? 0) - (effects[g] ?? 0)) + (conditionalVariance[g] ?? 0);
    });
    const nextSigma2 = sse / (method === 'REML' ? n - 2 : n);
    const change = Math.abs(nextB0 - b0) + Math.abs(nextB1 - b1) + Math.abs(nextTau2 - tau2) + Math.abs(nextSigma2 - sigma2);
    b0 = nextB0;
    b1 = nextB1;
    tau2 = Math.max(1e-10, nextTau2);
    sigma2 = Math.max(1e-10, nextSigma2);
    if (change < 1e-12) {
      iterations += 1;
      break;
    }
  }
  const shrinkage = counts.map((m) => tau2 / (tau2 + sigma2 / m));
  return {
    intercept: b0,
    slope: b1,
    tau2,
    sigma2,
    groupEffects: effects,
    shrinkage,
    icc: tau2 / (tau2 + sigma2),
    logLikelihood: randomInterceptLogLikelihood(data, b0, b1, tau2, sigma2),
    iterations,
    method,
  };
}

/**
 * Marginal log likelihood of the random intercept model. Within a group of
 * size m the covariance sigma^2 I + tau^2 J has determinant
 * sigma^(2(m-1)) (sigma^2 + m tau^2) and a closed form inverse.
 */
export function randomInterceptLogLikelihood(data: GroupedData, b0: number, b1: number, tau2: number, sigma2: number): number {
  const groups = Math.max(...data.group) + 1;
  let total = 0;
  for (let j = 0; j < groups; j += 1) {
    const residuals = data.y.flatMap((v, i) => (data.group[i] === j ? [v - b0 - b1 * (data.x[i] ?? 0)] : []));
    const m = residuals.length;
    if (m === 0) continue;
    const s = residuals.reduce((a, r) => a + r, 0);
    const ss = residuals.reduce((a, r) => a + r * r, 0);
    const quadratic = (ss - (tau2 * s * s) / (sigma2 + m * tau2)) / sigma2;
    const logDet = (m - 1) * Math.log(sigma2) + Math.log(sigma2 + m * tau2);
    total += -0.5 * (m * Math.log(2 * Math.PI) + logDet + quadratic);
  }
  return total;
}

/**
 * Fixed effects with one intercept per group versus complete pooling and
 * the random intercept compromise: each group's line under the three
 * strategies, the data of the partial pooling visualization.
 */
export function poolingComparison(data: GroupedData): { noPooling: number[]; completePooling: number; partialPooling: number[]; slope: number } {
  const groups = Math.max(...data.group) + 1;
  const indicators = Array.from({ length: groups }, (_, j) => data.group.map((g) => (g === j ? 1 : 0)));
  const separate = ols(designMatrix([data.x, ...indicators], false), data.y);
  const pooled = ols(designMatrix([data.x]), data.y);
  const mixed = fitRandomIntercept(data);
  return {
    noPooling: indicators.map((_, j) => separate?.coefficients[j + 1] ?? NaN),
    completePooling: pooled?.coefficients[0] ?? NaN,
    partialPooling: mixed.groupEffects.map((u) => mixed.intercept + u),
    slope: mixed.slope,
  };
}

/**
 * Intraclass correlation from a one way layout by the ANOVA estimator
 * (MSB - MSW) / (MSB + (m - 1) MSW), for groups of equal size m.
 */
export function iccAnova(groups: readonly (readonly number[])[]): number {
  const k = groups.length;
  const m = groups[0]?.length ?? 0;
  const all = groups.flat();
  const grand = all.reduce((s, v) => s + v, 0) / all.length;
  const means = groups.map((g) => g.reduce((s, v) => s + v, 0) / g.length);
  const msb = (m * means.reduce((s, v) => s + (v - grand) ** 2, 0)) / (k - 1);
  const msw = groups.reduce((s, g, j) => s + g.reduce((t, v) => t + (v - (means[j] ?? 0)) ** 2, 0), 0) / (k * (m - 1));
  return (msb - msw) / (msb + (m - 1) * msw);
}

export interface RandomSlopeFit {
  intercept: number;
  slope: number;
  /** Variances of the random intercepts and slopes and their covariance. */
  tauIntercept: number;
  tauSlope: number;
  covariance: number;
  sigma2: number;
  /** Each group's own intercept and slope after shrinkage. */
  groupLines: { intercept: number; slope: number }[];
}

/**
 * Random intercepts and slopes by EM with a 2 by 2 covariance G of the
 * group effects. Each group's line is a precision weighted compromise
 * between its own least squares line and the population line.
 */
export function fitRandomSlope(data: GroupedData, maxIterations = 3000): RandomSlopeFit {
  const groups = Math.max(...data.group) + 1;
  const pooled = ols(designMatrix([data.x]), data.y);
  let beta = [pooled?.coefficients[0] ?? 0, pooled?.coefficients[1] ?? 0];
  let sigma2 = (pooled?.rss ?? 1) / data.y.length / 2;
  let g = [
    [sigma2, 0],
    [0, sigma2 / 4],
  ];
  let effects: number[][] = Array.from({ length: groups }, () => [0, 0]);
  let posteriorCovariances: number[][][] = [];
  const members = Array.from({ length: groups }, (_, j) => data.group.flatMap((gr, i) => (gr === j ? [i] : [])));
  for (let iteration = 0; iteration < maxIterations; iteration += 1) {
    const detG = (g[0]?.[0] ?? 0) * (g[1]?.[1] ?? 0) - (g[0]?.[1] ?? 0) ** 2;
    const gInverse = [
      [(g[1]?.[1] ?? 0) / detG, -(g[0]?.[1] ?? 0) / detG],
      [-(g[0]?.[1] ?? 0) / detG, (g[0]?.[0] ?? 0) / detG],
    ];
    posteriorCovariances = [];
    effects = members.map((idx) => {
      let a = 0;
      let b = 0;
      let c = 0;
      let r0 = 0;
      let r1 = 0;
      for (const i of idx) {
        const x = data.x[i] ?? 0;
        const r = (data.y[i] ?? 0) - (beta[0] ?? 0) - (beta[1] ?? 0) * x;
        a += 1;
        b += x;
        c += x * x;
        r0 += r;
        r1 += r * x;
      }
      const p00 = a / sigma2 + (gInverse[0]?.[0] ?? 0);
      const p01 = b / sigma2 + (gInverse[0]?.[1] ?? 0);
      const p11 = c / sigma2 + (gInverse[1]?.[1] ?? 0);
      const det = p00 * p11 - p01 * p01;
      const v = [
        [p11 / det, -p01 / det],
        [-p01 / det, p00 / det],
      ];
      posteriorCovariances.push(v);
      return [((v[0]?.[0] ?? 0) * r0 + (v[0]?.[1] ?? 0) * r1) / sigma2, ((v[1]?.[0] ?? 0) * r0 + (v[1]?.[1] ?? 0) * r1) / sigma2];
    });
    const adjusted = data.y.map((v, i) => {
      const u = effects[data.group[i] ?? 0] ?? [0, 0];
      return v - (u[0] ?? 0) - (u[1] ?? 0) * (data.x[i] ?? 0);
    });
    const fit = ols(designMatrix([data.x]), adjusted);
    const nextBeta = [fit?.coefficients[0] ?? 0, fit?.coefficients[1] ?? 0];
    const nextG = [
      [0, 0],
      [0, 0],
    ];
    effects.forEach((u, j) => {
      const v = posteriorCovariances[j] ?? [[0, 0], [0, 0]];
      for (let a = 0; a < 2; a += 1) for (let b = 0; b < 2; b += 1) (nextG[a] as number[])[b] = (nextG[a]?.[b] ?? 0) + ((u[a] ?? 0) * (u[b] ?? 0) + (v[a]?.[b] ?? 0)) / groups;
    });
    let sse = 0;
    data.y.forEach((v, i) => {
      const j = data.group[i] ?? 0;
      const x = data.x[i] ?? 0;
      const u = effects[j] ?? [0, 0];
      const cov = posteriorCovariances[j] ?? [[0, 0], [0, 0]];
      sse += (v - (nextBeta[0] ?? 0) - (nextBeta[1] ?? 0) * x - (u[0] ?? 0) - (u[1] ?? 0) * x) ** 2 + (cov[0]?.[0] ?? 0) + 2 * x * (cov[0]?.[1] ?? 0) + x * x * (cov[1]?.[1] ?? 0);
    });
    const nextSigma2 = sse / data.y.length;
    const change = Math.abs((nextBeta[0] ?? 0) - (beta[0] ?? 0)) + Math.abs((nextBeta[1] ?? 0) - (beta[1] ?? 0)) + Math.abs(nextSigma2 - sigma2);
    beta = nextBeta;
    g = nextG;
    sigma2 = nextSigma2;
    if (change < 1e-12) break;
  }
  return {
    intercept: beta[0] ?? 0,
    slope: beta[1] ?? 0,
    tauIntercept: g[0]?.[0] ?? 0,
    tauSlope: g[1]?.[1] ?? 0,
    covariance: g[0]?.[1] ?? 0,
    sigma2,
    groupLines: effects.map((u) => ({ intercept: (beta[0] ?? 0) + (u[0] ?? 0), slope: (beta[1] ?? 0) + (u[1] ?? 0) })),
  };
}

/**
 * Random intercept logistic model (a GLMM) fitted by penalized
 * quasi likelihood: alternate a weighted linear mixed model on the working
 * response with updates of the linear predictor. Adequate for the
 * moderate group sizes of the visualization.
 */
export function fitRandomInterceptLogistic(data: GroupedData, rounds = 50): { intercept: number; slope: number; tau2: number; groupEffects: number[] } {
  const groups = Math.max(...data.group) + 1;
  let b0 = 0;
  let b1 = 0;
  let tau2 = 1;
  const effects = Array.from({ length: groups }, () => 0);
  const sigmoid = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
  for (let round = 0; round < rounds; round += 1) {
    // Newton steps for the effects given the fixed part, with the N(0, tau2) penalty.
    for (let j = 0; j < groups; j += 1) {
      for (let k = 0; k < 20; k += 1) {
        let gradient = -(effects[j] ?? 0) / tau2;
        let hessian = -1 / tau2;
        data.y.forEach((v, i) => {
          if (data.group[i] !== j) return;
          const p = sigmoid(b0 + b1 * (data.x[i] ?? 0) + (effects[j] ?? 0));
          gradient += v - p;
          hessian -= p * (1 - p);
        });
        effects[j] = (effects[j] ?? 0) - gradient / hessian;
      }
    }
    // Newton steps for the fixed effects with the group effects as offsets.
    for (let k = 0; k < 20; k += 1) {
      let g0 = 0;
      let g1 = 0;
      let h00 = 0;
      let h01 = 0;
      let h11 = 0;
      data.y.forEach((v, i) => {
        const x = data.x[i] ?? 0;
        const p = sigmoid(b0 + b1 * x + (effects[data.group[i] ?? 0] ?? 0));
        const w = p * (1 - p);
        g0 += v - p;
        g1 += (v - p) * x;
        h00 += w;
        h01 += w * x;
        h11 += w * x * x;
      });
      const det = h00 * h11 - h01 * h01;
      b0 += (h11 * g0 - h01 * g1) / det;
      b1 += (h00 * g1 - h01 * g0) / det;
    }
    const curvature = effects.map((u, j) => {
      let h = 1 / tau2;
      data.y.forEach((_, i) => {
        if (data.group[i] !== j) return;
        const p = sigmoid(b0 + b1 * (data.x[i] ?? 0) + u);
        h += p * (1 - p);
      });
      return 1 / h;
    });
    tau2 = Math.max(1e-6, effects.reduce((s, u, j) => s + u * u + (curvature[j] ?? 0), 0) / groups);
  }
  return { intercept: b0, slope: b1, tau2, groupEffects: effects };
}
