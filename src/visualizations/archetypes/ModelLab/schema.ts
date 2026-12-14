import { z } from 'zod';

const model = z
  .object({
    nombre: z.string().min(1).max(24),
    /** A point hypothesis p = valor, or a Beta(a, b) prior on p. */
    valor: z.number().gt(0).lt(1).optional(),
    a: z.number().gt(0).max(1000).optional(),
    b: z.number().gt(0).max(1000).optional(),
    /** Prior probability of the model; equal weights when omitted. */
    previa: z.number().gt(0).lt(1).optional(),
  })
  .strict()
  .refine((m) => (m.valor !== undefined) !== (m.a !== undefined && m.b !== undefined), {
    message: 'cada modelo es un valor fijo o una beta',
  });

export const parametersSchema = z
  .object({
    modo: z.enum(['factor', 'comparacion', 'promedio']),
    modelos: z.array(model).min(2).max(4),
    /** Observed trials in order: 1 success, 0 failure. */
    datos: z
      .array(z.union([z.literal(0), z.literal(1)]))
      .min(1)
      .max(200),
    /** Future trials predicted in the averaging mode. */
    futuros: z.number().int().min(1).max(40).optional(),
    contexto: z.string().min(1).optional(),
  })
  .strict()
  .refine((v) => v.modo !== 'factor' || v.modelos.length === 2, {
    path: ['modelos'],
    message: 'el factor de Bayes compara dos modelos',
  });

export type ModelLabConfig = z.infer<typeof parametersSchema>;
export type ModelSpec = ModelLabConfig['modelos'][number];
