import type { Matrix } from '../../../lib/linalg/index.ts';
import { normalizeRows } from '../../../lib/stochastic/markov.ts';
import type { SelectParameter } from '../../core/parameters.ts';

export interface ChainSource {
  matriz: number[][];
  nombre?: string;
  cadenas?: { nombre: string; matriz: number[][] }[];
}

export const CHAIN_KEY = 'cadena';

/** A selector between the main chain and its alternatives, or nothing when there are none. */
export function chainSelect(source: ChainSource): SelectParameter[] {
  if (!source.cadenas || source.cadenas.length === 0) return [];
  return [
    {
      type: 'select',
      key: CHAIN_KEY,
      label: 'Cadena',
      default: '0',
      options: [
        { value: '0', label: source.nombre ?? 'Cadena principal' },
        ...source.cadenas.map((chain, index) => ({
          value: String(index + 1),
          label: chain.nombre,
        })),
      ],
    },
  ];
}

/** Normalized transition matrix of the selected chain. */
export function chosenChain(source: ChainSource, choice: unknown): Matrix {
  const index = Number(choice ?? 0);
  const weights =
    index > 0 ? (source.cadenas?.[index - 1]?.matriz ?? source.matriz) : source.matriz;
  return normalizeRows(weights);
}

export function chainName(source: ChainSource, choice: unknown): string {
  const index = Number(choice ?? 0);
  return index > 0 ? (source.cadenas?.[index - 1]?.nombre ?? '') : (source.nombre ?? '');
}

export function layoutOf(source: { disposicion?: 'circulo' | 'linea' }): 'circle' | 'line' {
  return source.disposicion === 'linea' ? 'line' : 'circle';
}
