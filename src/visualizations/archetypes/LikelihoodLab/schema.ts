import { z } from 'zod';

const MODEL_IDS = ['bernoulli', 'poisson', 'normal-media', 'exponencial'] as const;

const base = {
  modelo: z.enum(MODEL_IDS),
  theta: z.number().optional(),
  semilla: z.number().int().nonnegative().optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('verosimilitud'),
      ...base,
      nMaximo: z.number().int().min(2).max(500).optional(),
      escalaLog: z.boolean().optional(),
    })
    .strict(),
  z
    .object({ modo: z.literal('score'), ...base, n: z.number().int().min(2).max(200).optional() })
    .strict(),
  z
    .object({
      modo: z.literal('informacion'),
      ...base,
      n: z.number().int().min(2).max(200).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('cramer-rao'),
      ...base,
      nMaximo: z.number().int().min(10).max(500).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('asintotica'),
      ...base,
      n: z.number().int().min(2).max(200).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('invariancia'),
      modelo: z.enum(['bernoulli', 'poisson', 'exponencial']),
      theta: z.number().positive().optional(),
      semilla: z.number().int().nonnegative().optional(),
      n: z.number().int().min(2).max(200).optional(),
      /** Monotone transformation of the parameter: its inverse, the odds or the logarithm. */
      transformacion: z.enum(['media', 'momios', 'logaritmo']).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('newton'),
      datos: z.array(z.number()).min(2).max(30).optional(),
      inicio: z.number().min(-10).max(10).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('em'),
      n: z.number().int().min(50).max(1000).optional(),
      separacion: z.number().positive().max(8).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('momentos'),
      forma: z.number().positive().max(20).optional(),
      tasa: z.number().positive().max(10).optional(),
      nMaximo: z.number().int().min(10).max(1000).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('perfil'),
      n: z.number().int().min(3).max(100).optional(),
      mu: z.number().optional(),
      sigma: z.number().positive().optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('cuasi'),
      lambda: z.number().positive().max(20).optional(),
      n: z.number().int().min(10).max(200).optional(),
      /** Variance divided by the mean of the counts. */
      dispersion: z.number().min(1).max(6).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
]);

export type LikelihoodLabConfig = z.infer<typeof parametersSchema>;
