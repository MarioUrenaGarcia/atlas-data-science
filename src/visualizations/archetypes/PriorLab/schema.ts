import { z } from 'zod';

const contexto = z.string().min(1).optional();
const counts = {
  exitos: z.number().int().min(0).max(500),
  ensayos: z.number().int().min(1).max(500),
};
const notMoreSuccesses = (value: { exitos: number; ensayos: number }) =>
  value.exitos <= value.ensayos;
const tooMany = { path: ['exitos'], message: 'más éxitos que ensayos' };

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({ modo: z.literal('no-informativo'), ...counts, contexto })
    .strict()
    .refine(notMoreSuccesses, tooMany),
  z
    .object({ modo: z.literal('jeffreys'), ...counts, contexto })
    .strict()
    .refine(notMoreSuccesses, tooMany),
  z
    .object({
      modo: z.literal('debil'),
      ...counts,
      /** Standard deviation of the weakly informative normal prior on the log-odds. */
      escala: z.number().gt(0).max(10),
      contexto,
    })
    .strict()
    .refine(notMoreSuccesses, tooMany),
  z
    .object({
      modo: z.literal('impropio'),
      /** Two data sets compared under the flat prior on the log-odds. */
      exitos: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
      ensayos: z.number().int().min(1).max(100),
      contexto,
    })
    .strict()
    .refine((value) => value.exitos.every((x) => x <= value.ensayos), tooMany),
  z
    .object({
      modo: z.literal('referencia'),
      datos: z.array(z.number().min(-1e6).max(1e6)).min(3).max(40),
      unidad: z.string().min(1).max(8),
      contexto,
    })
    .strict(),
  z
    .object({
      modo: z.literal('elicitacion'),
      mediana: z.number().min(0.05).max(0.9),
      /** Value the expert is 90 % sure the proportion does not exceed. */
      p90: z.number().min(0.1).max(0.98),
      contexto,
    })
    .strict()
    .refine((value) => value.p90 > value.mediana + 0.02, {
      path: ['p90'],
      message: 'el percentil 90 debe superar a la mediana',
    }),
  z
    .object({
      modo: z.literal('sensibilidad'),
      ...counts,
      /** Priors compared, as Beta(a, b) pairs with a name. */
      priors: z
        .array(
          z
            .object({ nombre: z.string().min(1).max(24), a: z.number().gt(0), b: z.number().gt(0) })
            .strict(),
        )
        .min(2)
        .max(5),
      contexto,
    })
    .strict()
    .refine(notMoreSuccesses, tooMany),
]);

export type PriorLabConfig = z.infer<typeof parametersSchema>;
