import { z } from 'zod';

export const parametersSchema = z
  .object({
    /** Number of gene copies N in each generation. */
    copias: z.number().int().min(4).max(200).optional(),
    /** Initial frequency of the allele. */
    frecuencia: z.number().min(0.01).max(0.99).optional(),
    poblaciones: z.number().int().min(1).max(200).optional(),
    generaciones: z.number().int().min(20).max(2000).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type WrightFisherConfig = z.infer<typeof parametersSchema>;
