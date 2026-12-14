import { z } from 'zod';

export const STEP_LAWS = ['signo', 'uniforme', 'exponencial', 'dado'] as const;
export type StepLaw = (typeof STEP_LAWS)[number];

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('refinamiento'),
      /** The walk is refined up to n = 2^nivelMaximo steps. */
      nivelMaximo: z.number().int().min(4).max(11).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('distribucion'),
      pasos: z.enum(STEP_LAWS).optional(),
      /** Exponent a of the normalization S_n / n^a. */
      exponente: z.number().min(0.2).max(1).optional(),
      nivelMaximo: z.number().int().min(4).max(10).optional(),
      caminatas: z.number().int().min(200).max(5000).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
]);

export type BrownianLimitConfig = z.infer<typeof parametersSchema>;
