import { z } from 'zod';
import { TIME_KINDS } from '../../../lib/stochastic/serviceTimes.ts';

const rate = z.number().min(0.1).max(10);
const common = {
  lambda: rate.optional(),
  mu: rate.optional(),
  /** External arrivals simulated before the run ends. */
  clientes: z.number().int().min(50).max(20000).optional(),
  semilla: z.number().int().nonnegative().optional(),
};
const kind = z.enum(TIME_KINDS);
const capacity = z.enum(['sin-limite', '1', '2', '3', '5', '8', '12', '20']);

export const NETWORK_IDS = ['tandem', 'retroalimentacion', 'clinica'] as const;
export type NetworkId = (typeof NETWORK_IDS)[number];

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('kendall'),
      ...common,
      llegadas: kind.optional(),
      servicio: kind.optional(),
      servidores: z.number().int().min(1).max(6).optional(),
      capacidad: capacity.optional(),
    })
    .strict(),
  z.object({ modo: z.literal('mm1'), ...common }).strict(),
  z
    .object({
      modo: z.literal('mmc'),
      ...common,
      servidores: z.number().int().min(1).max(12).optional(),
    })
    .strict(),
  z.object({ modo: z.literal('mminf'), ...common, servicio: kind.optional() }).strict(),
  z
    .object({
      modo: z.literal('mg1'),
      ...common,
      servicio: kind.optional(),
      /** Squared coefficient of variation of the hyperexponential service. */
      cv2: z.number().min(1.5).max(12).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('little'),
      ...common,
      llegadas: kind.optional(),
      servicio: kind.optional(),
      servidores: z.number().int().min(1).max(6).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('estabilidad'),
      ...common,
      servidores: z.number().int().min(1).max(6).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('jackson'),
      red: z.enum(NETWORK_IDS).optional(),
      lambda: z.number().min(0.1).max(5).optional(),
      /** Probability of returning to the first station, in the feedback and clinic networks. */
      retorno: z.number().min(0).max(0.9).optional(),
      clientes: z.number().int().min(50).max(20000).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
]);

export type QueueSimulatorConfig = z.infer<typeof parametersSchema>;
export type CapacityOption = z.infer<typeof capacity>;
