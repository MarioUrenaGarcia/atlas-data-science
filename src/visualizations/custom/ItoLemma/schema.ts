import { z } from 'zod';
import { ITO_FUNCTION_IDS } from '../../../lib/stochastic/ito.ts';

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('integral'),
      /** Time horizon T. */
      horizonte: z.number().min(0.25).max(4).optional(),
      /** The finest partition has 2^nivelMaximo intervals. */
      nivelMaximo: z.number().int().min(6).max(14).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('lema'),
      funcion: z.enum(ITO_FUNCTION_IDS).optional(),
      nivelMaximo: z.number().int().min(4).max(12).optional(),
      /** Parameters of the geometric case f(t, x) = s0 exp((mu - sigma^2/2) t + sigma x). */
      mu: z.number().min(-1).max(1).optional(),
      sigma: z.number().min(0.1).max(1.5).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type ItoLemmaConfig = z.infer<typeof parametersSchema>;
export type ItoMode = ItoLemmaConfig['modo'];
export type ModeConfig<M extends ItoMode> = Extract<ItoLemmaConfig, { modo: M }>;
