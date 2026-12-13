import {
  DIAGNOSIS,
  SPRINKLER,
  type BayesNode,
  type PairwiseMrf,
} from '../../../lib/ml/graphical.ts';

export type NetworkId = 'aspersor' | 'diagnostico';
export type FieldId = 'cadena' | 'ciclo';

/** Node positions in a unit box, x to the right and y downward. */
export type Layout = Readonly<Record<string, readonly [number, number]>>;

export const NETWORKS: Readonly<
  Record<
    NetworkId,
    { nodes: readonly BayesNode[]; layout: Layout; names: Readonly<Record<string, string>> }
  >
> = {
  aspersor: {
    nodes: SPRINKLER,
    layout: { nublado: [0.5, 0.12], aspersor: [0.2, 0.5], lluvia: [0.8, 0.5], pasto: [0.5, 0.88] },
    names: { nublado: 'Nublado', aspersor: 'Aspersor', lluvia: 'Lluvia', pasto: 'Pasto' },
  },
  diagnostico: {
    nodes: DIAGNOSIS,
    layout: { gripe: [0.5, 0.15], fiebre: [0.18, 0.8], tos: [0.5, 0.8], prueba: [0.82, 0.8] },
    names: { gripe: 'Gripe', fiebre: 'Fiebre', tos: 'Tos', prueba: 'Prueba' },
  },
};

/** Directed edges of a network, parent to child. */
export const networkEdges = (nodes: readonly BayesNode[]) =>
  nodes.flatMap((n) => n.parents.map((p) => [p, n.id] as const));

const CHAIN_EDGES = [
  ['a', 'b'],
  ['b', 'c'],
  ['c', 'd'],
] as const;

/** Pairwise fields on four binary pixels: a chain and a cycle, with the same local evidence. */
export function pairwiseField(
  id: FieldId,
  coupling: number,
): { model: PairwiseMrf; layout: Layout } {
  const unary = { a: [1, 3], b: [1, 1], c: [1, 1], d: [2, 1] } as const;
  if (id === 'cadena') {
    return {
      model: { nodes: ['a', 'b', 'c', 'd'], edges: CHAIN_EDGES, unary, coupling },
      layout: { a: [0.12, 0.5], b: [0.37, 0.5], c: [0.63, 0.5], d: [0.88, 0.5] },
    };
  }
  return {
    model: { nodes: ['a', 'b', 'c', 'd'], edges: [...CHAIN_EDGES, ['d', 'a']], unary, coupling },
    layout: { a: [0.25, 0.2], b: [0.75, 0.2], c: [0.75, 0.8], d: [0.25, 0.8] },
  };
}
