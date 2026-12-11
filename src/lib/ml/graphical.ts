/**
 * Exact computations on small probabilistic graphical models with binary
 * variables: Bayesian networks by enumeration, factors and variable
 * elimination, d-separation by path analysis, pairwise Markov random fields,
 * linear-chain CRFs (forward-backward and Viterbi) and sum-product belief
 * propagation on pairwise models, exact on trees and approximate on cycles.
 */

/* ------------------------------------------------------------------ */
/* Bayesian networks                                                   */
/* ------------------------------------------------------------------ */

export interface BayesNode {
  id: string;
  parents: readonly string[];
  /**
   * P(node = 1 | parents), indexed by the parent assignment read as a binary
   * number with the first parent as the most significant bit.
   */
  cpt: readonly number[];
}

export type Assignment = Record<string, 0 | 1>;

function parentIndex(node: BayesNode, values: Assignment): number {
  return node.parents.reduce((index, p) => index * 2 + (values[p] ?? 0), 0);
}

/** Probability of a complete assignment, the product of the conditional tables. */
export function jointProbability(network: readonly BayesNode[], values: Assignment): number {
  return network.reduce((product, node) => {
    const p1 = node.cpt[parentIndex(node, values)] ?? 0;
    return product * (values[node.id] === 1 ? p1 : 1 - p1);
  }, 1);
}

/** Every assignment of the given binary variables. */
export function allAssignments(ids: readonly string[]): Assignment[] {
  return Array.from({ length: 2 ** ids.length }, (_, mask) => {
    const out: Assignment = {};
    ids.forEach((id, i) => {
      out[id] = ((mask >> (ids.length - 1 - i)) & 1) as 0 | 1;
    });
    return out;
  });
}

/** P(evidence) and the posterior marginals P(X = 1 | evidence) by enumeration. */
export function posteriorMarginals(
  network: readonly BayesNode[],
  evidence: Assignment,
): { evidenceProbability: number; marginals: Record<string, number> } {
  const ids = network.map((n) => n.id);
  let total = 0;
  const ones: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const values of allAssignments(ids)) {
    if (Object.entries(evidence).some(([id, v]) => values[id] !== v)) continue;
    const p = jointProbability(network, values);
    total += p;
    for (const id of ids) if (values[id] === 1) ones[id] = (ones[id] ?? 0) + p;
  }
  const marginals = Object.fromEntries(
    ids.map((id) => [id, total > 0 ? (ones[id] ?? 0) / total : 0]),
  );
  return { evidenceProbability: total, marginals };
}

/** The classic sprinkler network: cloudy, sprinkler, rain and wet grass. */
export const SPRINKLER: readonly BayesNode[] = [
  { id: 'nublado', parents: [], cpt: [0.5] },
  { id: 'aspersor', parents: ['nublado'], cpt: [0.5, 0.1] },
  { id: 'lluvia', parents: ['nublado'], cpt: [0.2, 0.8] },
  { id: 'pasto', parents: ['aspersor', 'lluvia'], cpt: [0, 0.9, 0.9, 0.99] },
];

/** A diagnostic network: a disease causes two symptoms and a test result. */
export const DIAGNOSIS: readonly BayesNode[] = [
  { id: 'gripe', parents: [], cpt: [0.1] },
  { id: 'fiebre', parents: ['gripe'], cpt: [0.05, 0.8] },
  { id: 'tos', parents: ['gripe'], cpt: [0.1, 0.7] },
  { id: 'prueba', parents: ['gripe'], cpt: [0.05, 0.9] },
];

/* ------------------------------------------------------------------ */
/* Factors and variable elimination                                    */
/* ------------------------------------------------------------------ */

export interface Factor {
  vars: string[];
  /** Values indexed by the assignment of vars, first variable most significant. */
  table: number[];
}

function indexOf(vars: readonly string[], values: Assignment): number {
  return vars.reduce((index, v) => index * 2 + (values[v] ?? 0), 0);
}

/** Conditional table of a node as a factor over the node and its parents. */
export function nodeFactor(node: BayesNode): Factor {
  const vars = [...node.parents, node.id];
  const table = allAssignments(vars).map((values) => {
    const p1 = node.cpt[parentIndex(node, values)] ?? 0;
    return values[node.id] === 1 ? p1 : 1 - p1;
  });
  return { vars, table };
}

/** Product of two factors over the union of their variables. */
export function multiplyFactors(a: Factor, b: Factor): Factor {
  const vars = [...a.vars, ...b.vars.filter((v) => !a.vars.includes(v))];
  const table = allAssignments(vars).map(
    (values) => (a.table[indexOf(a.vars, values)] ?? 0) * (b.table[indexOf(b.vars, values)] ?? 0),
  );
  return { vars, table };
}

/** Sums a variable out of a factor. */
export function sumOut(factor: Factor, variable: string): Factor {
  const vars = factor.vars.filter((v) => v !== variable);
  const table = allAssignments(vars).map((values) =>
    ([0, 1] as const).reduce<number>(
      (s, x) => s + (factor.table[indexOf(factor.vars, { ...values, [variable]: x })] ?? 0),
      0,
    ),
  );
  return { vars, table };
}

/** Restricts a factor to the observed values of the evidence variables it contains. */
export function reduceFactor(factor: Factor, evidence: Assignment): Factor {
  const observed = factor.vars.filter((v) => v in evidence);
  if (observed.length === 0) return factor;
  const vars = factor.vars.filter((v) => !(v in evidence));
  const table = allAssignments(vars).map(
    (values) => factor.table[indexOf(factor.vars, { ...values, ...evidence })] ?? 0,
  );
  return { vars, table };
}

export interface EliminationStep {
  variable: string;
  /** Variables of the factors that were multiplied. */
  involved: string[];
  /** Variables of the new factor after summing out. */
  result: string[];
  /** Entries of the intermediate product, 2^|involved|. */
  productSize: number;
}

/**
 * Variable elimination for P(query | evidence): eliminates the hidden
 * variables in the given order, recording each step so the cost of the order
 * can be compared.
 */
export function variableElimination(
  network: readonly BayesNode[],
  query: string,
  evidence: Assignment,
  order: readonly string[],
): { steps: EliminationStep[]; probability: number } {
  let factors = network.map((n) => reduceFactor(nodeFactor(n), evidence));
  const steps: EliminationStep[] = [];
  for (const variable of order) {
    if (variable === query || variable in evidence) continue;
    const touching = factors.filter((f) => f.vars.includes(variable));
    if (touching.length === 0) continue;
    const product = touching.slice(1).reduce(multiplyFactors, touching[0] as Factor);
    const reduced = sumOut(product, variable);
    steps.push({
      variable,
      involved: product.vars,
      result: reduced.vars,
      productSize: product.table.length,
    });
    factors = [...factors.filter((f) => !touching.includes(f)), reduced];
  }
  const marginal =
    factors.length > 0 ? factors.reduce(multiplyFactors) : { vars: [query], table: [1, 1] };
  const remaining = marginal.vars.filter((v) => v !== query).reduce(sumOut, marginal);
  const p0 = remaining.table[indexOf(remaining.vars, { [query]: 0 })] ?? 0;
  const p1 = remaining.table[indexOf(remaining.vars, { [query]: 1 })] ?? 0;
  return { steps, probability: p1 / (p0 + p1) };
}

/* ------------------------------------------------------------------ */
/* d-separation                                                        */
/* ------------------------------------------------------------------ */

export interface Dag {
  nodes: readonly string[];
  /** Directed edges [from, to]. */
  edges: readonly (readonly [string, string])[];
}

export type Junction = 'cadena' | 'bifurcacion' | 'colisionador';

export interface PathAnalysis {
  path: string[];
  /** Kind of each interior node along the path. */
  junctions: { node: string; kind: Junction; blocks: boolean }[];
  blocked: boolean;
}

function descendants(dag: Dag, node: string): Set<string> {
  const out = new Set<string>();
  const stack = [node];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    for (const [a, b] of dag.edges) {
      if (a === current && !out.has(b)) {
        out.add(b);
        stack.push(b);
      }
    }
  }
  return out;
}

function hasEdge(dag: Dag, from: string, to: string): boolean {
  return dag.edges.some(([a, b]) => a === from && b === to);
}

/** All simple paths between x and y in the undirected skeleton. */
export function skeletonPaths(dag: Dag, x: string, y: string): string[][] {
  const neighbors = (n: string) =>
    dag.edges.flatMap(([a, b]) => (a === n ? [b] : b === n ? [a] : []));
  const out: string[][] = [];
  const walk = (path: string[]) => {
    const last = path[path.length - 1] as string;
    if (last === y) {
      out.push(path);
      return;
    }
    for (const next of neighbors(last)) if (!path.includes(next)) walk([...path, next]);
  };
  walk([x]);
  return out;
}

/**
 * Classifies every path between x and y given the conditioning set: a chain or
 * fork blocks when its middle node is observed; a collider blocks unless it or
 * one of its descendants is observed. x and y are d-separated when every path
 * is blocked.
 */
export function dSeparation(
  dag: Dag,
  x: string,
  y: string,
  given: readonly string[],
): { separated: boolean; paths: PathAnalysis[] } {
  const observed = new Set(given);
  const paths = skeletonPaths(dag, x, y).map((path) => {
    const junctions = path.slice(1, -1).map((node, i) => {
      const prev = path[i] as string;
      const next = path[i + 2] as string;
      const intoFromPrev = hasEdge(dag, prev, node);
      const intoFromNext = hasEdge(dag, next, node);
      const kind: Junction =
        intoFromPrev && intoFromNext
          ? 'colisionador'
          : !intoFromPrev && !intoFromNext
            ? 'bifurcacion'
            : 'cadena';
      const blocks =
        kind === 'colisionador'
          ? !observed.has(node) && ![...descendants(dag, node)].some((d) => observed.has(d))
          : observed.has(node);
      return { node, kind, blocks };
    });
    return { path, junctions, blocked: junctions.some((j) => j.blocks) };
  });
  return { separated: paths.every((p) => p.blocked), paths };
}

/* ------------------------------------------------------------------ */
/* Pairwise Markov random fields                                       */
/* ------------------------------------------------------------------ */

export interface PairwiseMrf {
  nodes: readonly string[];
  edges: readonly (readonly [string, string])[];
  /** Node potential phi_i(x_i) as [phi(0), phi(1)]. */
  unary: Readonly<Record<string, readonly [number, number]>>;
  /** Edge potential psi(x_i, x_j) = e^coupling when equal, e^-coupling otherwise. */
  coupling: number;
}

/** Unnormalized score of an assignment. */
export function mrfScore(model: PairwiseMrf, values: Assignment): number {
  const unary = model.nodes.reduce((p, n) => p * (model.unary[n]?.[values[n] ?? 0] ?? 1), 1);
  const pair = model.edges.reduce(
    (p, [a, b]) => p * Math.exp(values[a] === values[b] ? model.coupling : -model.coupling),
    1,
  );
  return unary * pair;
}

/** Partition function and exact marginals P(x_i = 1) by enumeration. */
export function mrfExact(model: PairwiseMrf): {
  partition: number;
  marginals: Record<string, number>;
} {
  let partition = 0;
  const ones: Record<string, number> = Object.fromEntries(model.nodes.map((n) => [n, 0]));
  for (const values of allAssignments(model.nodes)) {
    const s = mrfScore(model, values);
    partition += s;
    for (const n of model.nodes) if (values[n] === 1) ones[n] = (ones[n] ?? 0) + s;
  }
  return {
    partition,
    marginals: Object.fromEntries(model.nodes.map((n) => [n, (ones[n] ?? 0) / partition])),
  };
}

/* ------------------------------------------------------------------ */
/* Belief propagation                                                  */
/* ------------------------------------------------------------------ */

export interface BpState {
  /** Message m_{a->b} as normalized [m(0), m(1)], keyed "a>b". */
  messages: Record<string, [number, number]>;
  /** Beliefs P(x_i = 1) from the current messages. */
  beliefs: Record<string, number>;
}

/**
 * Synchronous sum-product on a pairwise MRF. Each iteration recomputes every
 * message from the previous ones. On a tree the beliefs are exact after as
 * many iterations as the diameter; on a graph with cycles they are an
 * approximation (loopy belief propagation).
 */
export function beliefPropagation(model: PairwiseMrf, iterations: number): BpState[] {
  const directed = model.edges.flatMap(([a, b]) => [
    [a, b],
    [b, a],
  ]) as [string, string][];
  let messages: Record<string, [number, number]> = Object.fromEntries(
    directed.map(([a, b]) => [`${a}>${b}`, [0.5, 0.5] as [number, number]]),
  );
  const psi = (xa: number, xb: number) => Math.exp(xa === xb ? model.coupling : -model.coupling);
  const beliefsOf = (msgs: Record<string, [number, number]>) =>
    Object.fromEntries(
      model.nodes.map((n) => {
        const b = ([0, 1] as const).map((x) => {
          const incoming = directed
            .filter(([, to]) => to === n)
            .reduce((p, [from]) => p * (msgs[`${from}>${n}`]?.[x] ?? 1), 1);
          return (model.unary[n]?.[x] ?? 1) * incoming;
        });
        return [n, (b[1] ?? 0) / ((b[0] ?? 0) + (b[1] ?? 0))];
      }),
    );
  const states: BpState[] = [{ messages, beliefs: beliefsOf(messages) }];
  for (let t = 0; t < iterations; t += 1) {
    const next: Record<string, [number, number]> = {};
    for (const [a, b] of directed) {
      const m = ([0, 1] as const).map((xb) =>
        ([0, 1] as const).reduce<number>((s, xa) => {
          const incoming = directed
            .filter(([from, to]) => to === a && from !== b)
            .reduce((p, [from]) => p * (messages[`${from}>${a}`]?.[xa] ?? 1), 1);
          return s + (model.unary[a]?.[xa] ?? 1) * psi(xa, xb) * incoming;
        }, 0),
      );
      const z = (m[0] ?? 0) + (m[1] ?? 0);
      next[`${a}>${b}`] = [(m[0] ?? 0) / z, (m[1] ?? 0) / z];
    }
    messages = next;
    states.push({ messages, beliefs: beliefsOf(messages) });
  }
  return states;
}

/* ------------------------------------------------------------------ */
/* Linear-chain CRF                                                     */
/* ------------------------------------------------------------------ */

export interface ChainCrf {
  /** Unary scores s_t(y) for each position and label. */
  unary: readonly (readonly number[])[];
  /** Transition scores w(y_prev, y_next). */
  transition: readonly (readonly number[])[];
}

/** Marginals P(y_t = j | x) by forward-backward and the log partition function. */
export function crfMarginals(crf: ChainCrf): { marginals: number[][]; logPartition: number } {
  const T = crf.unary.length;
  const L = crf.unary[0]?.length ?? 0;
  const alpha: number[][] = [];
  const beta: number[][] = Array.from({ length: T }, () => new Array<number>(L).fill(1));
  alpha.push((crf.unary[0] ?? []).map((s) => Math.exp(s)));
  for (let t = 1; t < T; t += 1) {
    alpha.push(
      Array.from(
        { length: L },
        (_, j) =>
          Math.exp(crf.unary[t]?.[j] ?? 0) *
          (alpha[t - 1] ?? []).reduce(
            (s, a, i) => s + a * Math.exp(crf.transition[i]?.[j] ?? 0),
            0,
          ),
      ),
    );
  }
  for (let t = T - 2; t >= 0; t -= 1) {
    beta[t] = Array.from({ length: L }, (_, i) =>
      Array.from({ length: L }, (_, j) => j).reduce(
        (s, j) =>
          s +
          Math.exp((crf.transition[i]?.[j] ?? 0) + (crf.unary[t + 1]?.[j] ?? 0)) *
            (beta[t + 1]?.[j] ?? 0),
        0,
      ),
    );
  }
  const Z = (alpha[T - 1] ?? []).reduce((a, b) => a + b, 0);
  const marginals = alpha.map((row, t) => row.map((a, j) => (a * (beta[t]?.[j] ?? 0)) / Z));
  return { marginals, logPartition: Math.log(Z) };
}

/** Most probable label sequence by the Viterbi algorithm, with its score. */
export function crfViterbi(crf: ChainCrf): { labels: number[]; score: number } {
  const T = crf.unary.length;
  const L = crf.unary[0]?.length ?? 0;
  let best = [...(crf.unary[0] ?? [])];
  const back: number[][] = [];
  for (let t = 1; t < T; t += 1) {
    const pointers: number[] = [];
    best = Array.from({ length: L }, (_, j) => {
      let top = -Infinity;
      let arg = 0;
      best.forEach((b, i) => {
        const v = b + (crf.transition[i]?.[j] ?? 0);
        if (v > top) {
          top = v;
          arg = i;
        }
      });
      pointers.push(arg);
      return top + (crf.unary[t]?.[j] ?? 0);
    });
    back.push(pointers);
  }
  let last = best.indexOf(Math.max(...best));
  const labels = [last];
  for (let t = back.length - 1; t >= 0; t -= 1) {
    last = back[t]?.[last] ?? 0;
    labels.unshift(last);
  }
  return { labels, score: Math.max(...best) };
}
