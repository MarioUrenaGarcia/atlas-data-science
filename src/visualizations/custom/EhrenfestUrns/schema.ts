import { z } from 'zod';

export const parametersSchema = z
  .object({
    bolas: z.number().int().min(2).max(60).optional(),
    /** Initial number of balls in urn A. */
    inicial: z.number().int().min(0).max(60).optional(),
    pasos: z.number().int().min(50).max(20000).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict()
  .refine((value) => (value.inicial ?? value.bolas ?? 20) <= (value.bolas ?? 20), {
    message: 'el número inicial de bolas no puede superar el total',
    path: ['inicial'],
  });

export type EhrenfestConfig = z.infer<typeof parametersSchema>;
