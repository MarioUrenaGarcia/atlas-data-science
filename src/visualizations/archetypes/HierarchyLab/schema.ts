import { z } from 'zod';

export const parametersSchema = z
  .object({
    modo: z.enum(['jerarquico', 'contraccion', 'agrupamiento', 'bayes-empirico']),
    /** Group names, estimates and standard errors. */
    grupos: z
      .array(
        z
          .object({
            nombre: z.string().min(1).max(16),
            y: z.number().min(-1e6).max(1e6),
            s: z.number().gt(0).max(1e6),
          })
          .strict(),
      )
      .min(3)
      .max(12),
    /** Name of the measured quantity with its unit, for the axis. */
    eje: z.string().min(1).max(60),
    /** Upper end of the tau grid. */
    tauMax: z.number().gt(0).max(1e6),
    contexto: z.string().min(1).optional(),
  })
  .strict();

export type HierarchyLabConfig = z.infer<typeof parametersSchema>;
