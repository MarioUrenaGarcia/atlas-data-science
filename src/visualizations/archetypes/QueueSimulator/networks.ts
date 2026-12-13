import { formatNumber } from '../../../lib/format/number.ts';
import type { NetworkId } from './schema.ts';

export interface NetworkPreset {
  names: string[];
  servers: number[];
  mu: number[];
  defaultLambda: number;
  defaultReturn: number;
  /** Whether the return probability applies to this network. */
  usesReturn: boolean;
  routing: (p: number) => number[][];
  /** Traffic equations with the current numbers. */
  header: (lambda: number, p: number, rates: readonly number[], rho: readonly number[]) => string;
}

const f = (v: number, d = 3) => formatNumber(v, d);

/** Example networks: a production line, a rework loop and an outpatient clinic. */
export const NETWORKS: Record<NetworkId, NetworkPreset> = {
  tandem: {
    names: ['Corte', 'Pintura'],
    servers: [1, 1],
    mu: [1.5, 1.2],
    defaultLambda: 0.9,
    defaultReturn: 0,
    usesReturn: false,
    routing: () => [
      [0, 1],
      [0, 0],
    ],
    header: (lambda, _p, rates, rho) =>
      `\\lambda_1 = \\gamma_1 = ${f(lambda, 2)},\\quad \\lambda_2 = \\lambda_1 = ${f(rates[1] ?? 0)},\\quad \\rho_1 = \\frac{\\lambda_1}{\\mu_1} = ${f(rho[0] ?? 0)},\\quad \\rho_2 = \\frac{\\lambda_2}{\\mu_2} = ${f(rho[1] ?? 0)}`,
  },
  retroalimentacion: {
    names: ['Inspección'],
    servers: [1],
    mu: [2],
    defaultLambda: 0.8,
    defaultReturn: 0.4,
    usesReturn: true,
    routing: (p) => [[p]],
    header: (lambda, p, rates, rho) =>
      `\\lambda = \\gamma + p\\,\\lambda \\;\\Rightarrow\\; \\lambda = \\frac{\\gamma}{1 - p} = \\frac{${f(lambda, 2)}}{1 - ${f(p, 2)}} = ${f(rates[0] ?? 0)},\\quad \\rho = \\frac{\\lambda}{\\mu} = ${f(rho[0] ?? 0)}`,
  },
  clinica: {
    names: ['Recepción', 'Consulta', 'Laboratorio'],
    servers: [1, 2, 1],
    mu: [2, 0.9, 1.5],
    defaultLambda: 1,
    defaultReturn: 0.5,
    usesReturn: true,
    routing: (p) => [
      [0, 1, 0],
      [0, 0, 0.4],
      [0, p, 0],
    ],
    header: (lambda, p, rates) =>
      `\\lambda_R = \\gamma = ${f(lambda, 2)},\\ \\lambda_C = \\lambda_R + p\\,\\lambda_L,\\ \\lambda_L = 0.4\\,\\lambda_C \\;\\Rightarrow\\; \\lambda_C = \\frac{\\lambda_R}{1 - 0.4\\,p} = \\frac{${f(lambda, 2)}}{1 - 0.4 \\cdot ${f(p, 2)}} = ${f(rates[1] ?? 0)},\\ \\lambda_L = ${f(rates[2] ?? 0)}`,
  },
};
