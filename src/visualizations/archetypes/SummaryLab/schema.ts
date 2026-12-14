import { z } from 'zod';

const shape = z.number().gt(0).max(2000);

export const parametersSchema = z
  .object({
    modo: z.enum(['map', 'media-mediana', 'intervalo', 'hdi']),
    /** Family of the posterior: Beta(a, b) on (0, 1) or Gamma(a, b) with rate b. */
    familia: z.enum(['beta', 'gamma']),
    a: shape,
    b: shape,
    /** Credible level; the interval modes also offer it as a slider. */
    nivel: z.number().min(0.5).max(0.99).optional(),
    /** Axis name with its unit, in the story of the concept. */
    eje: z.string().min(1).max(60),
    semilla: z.number().int().min(0).optional(),
    contexto: z.string().min(1).optional(),
  })
  .strict()
  .refine((value) => value.modo !== 'map' || value.familia === 'beta', {
    path: ['familia'],
    message: 'el modo map compara la escala de p con la logit y requiere una beta',
  });

export type SummaryLabConfig = z.infer<typeof parametersSchema>;
