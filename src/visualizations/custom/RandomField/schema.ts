import { z } from 'zod';

export const parametersSchema = z
  .object({
    /** Cells per side of the grid. */
    tamano: z.number().int().min(16).max(96).optional(),
    /** Correlation length in cells. */
    escala: z.number().min(0.5).max(20).optional(),
    /** Fraction of the variance that is independent noise (nugget). */
    pepita: z.number().min(0).max(1).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type RandomFieldConfig = z.infer<typeof parametersSchema>;
