import { z } from 'zod';

const kernelId = z.enum(['rbf', 'matern32', 'matern52', 'periodica', 'lineal', 'racional']);
const point = z.tuple([z.number(), z.number()]);
const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('regresion'),
      puntos: z.array(point).min(1).max(12),
      nucleo: kernelId.optional(),
      escala: z.number().positive().max(10).optional(),
      ruido: z.number().nonnegative().max(1).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('covarianza'),
      nucleo: kernelId,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('hiperparametros'),
      puntos: z.array(point).min(2).max(12),
      ruido: z.number().positive().max(1).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('clasificacion'),
      puntos: z
        .array(z.tuple([z.number(), z.union([z.literal(-1), z.literal(1)])]))
        .min(2)
        .max(14),
      escala: z.number().positive().max(10).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('dispersos'),
      datos: z.number().int().min(10).max(120).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type GaussianProcessConfig = z.infer<typeof parametersSchema>;
