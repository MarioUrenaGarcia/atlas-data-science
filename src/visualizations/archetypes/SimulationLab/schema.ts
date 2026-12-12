import { z } from 'zod';
import { INTEGRAND_IDS } from '../../../lib/stochastic/varianceReduction.ts';

const seed = z.number().int().nonnegative().optional();

export const SYSTEM_IDS = ['inmigracion-muerte', 'epidemia', 'depredadores'] as const;
export type SystemId = (typeof SYSTEM_IDS)[number];

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('eventos'),
      lambda: z.number().min(0.2).max(3).optional(),
      mu: z.number().min(0.2).max(3).optional(),
      servidores: z.number().int().min(1).max(3).optional(),
      /** External arrivals simulated; every one of their events is a step. */
      clientes: z.number().int().min(5).max(60).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('gillespie'),
      sistema: z.enum(SYSTEM_IDS).optional(),
      /** Population scale: initial count of the immigration-death system or epidemic size. */
      escala: z.number().int().min(10).max(1000).optional(),
      horizonte: z.number().min(1).max(100).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.enum(['antiteticas', 'control', 'estratificado']),
      integrando: z.enum(INTEGRAND_IDS).optional(),
      /** Evaluations of f per estimate, equal for every method. */
      evaluaciones: z.number().int().min(4).max(200).optional(),
      replicas: z.number().int().min(20).max(1000).optional(),
      /** Strata for the stratified estimator; must divide the evaluations. */
      estratos: z.number().int().min(2).max(20).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('salida'),
      lambda: z.number().min(0.1).max(0.95).optional(),
      /** Customers per replication. */
      clientes: z.number().int().min(200).max(20000).optional(),
      /** Customers discarded as warm-up. */
      calentamiento: z.number().int().min(0).max(5000).optional(),
      lotes: z.number().int().min(5).max(50).optional(),
      replicas: z.number().int().min(20).max(400).optional(),
      /** Wait of the first customer, to show initialization bias. */
      espera: z.number().min(0).max(40).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type SimulationLabConfig = z.infer<typeof parametersSchema>;
export type ModeConfig<M extends SimulationLabConfig['modo']> = Extract<
  SimulationLabConfig,
  { modo: M }
>;
