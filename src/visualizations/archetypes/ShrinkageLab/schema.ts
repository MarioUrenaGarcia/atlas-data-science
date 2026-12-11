import { z } from 'zod';

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('james-stein'),
      /** Number of means estimated at once. */
      p: z.number().int().min(3).max(50).optional(),
      /** Spread of the true means around their center. */
      dispersion: z.number().min(0).max(5).optional(),
      /** Center of the true means. */
      centro: z.number().min(-10).max(10).optional(),
      objetivo: z.enum(['cero', 'media']).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('riesgo'),
      p: z.number().int().min(3).max(30).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('contraccion'),
      /** Weight on the sample mean; 1 means no shrinkage. */
      c: z.number().min(0).max(1).optional(),
      n: z.number().int().min(1).max(200).optional(),
      sigma: z.number().positive().max(20).optional(),
      /** Value the estimate is shrunk toward. */
      objetivo: z.number().optional(),
    })
    .strict(),
]);

export type ShrinkageLabConfig = z.infer<typeof parametersSchema>;
