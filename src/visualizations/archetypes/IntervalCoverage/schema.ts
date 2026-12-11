import { z } from 'zod';

export const MEAN_METHODS = ['z', 't', 'z-con-s'] as const;
export const PROPORTION_METHODS = [
  'wald',
  'wilson',
  'clopper-pearson',
  'agresti-coull',
  'verosimilitud',
] as const;
export const POPULATIONS = ['normal', 'colas-pesadas', 'asimetrica'] as const;

const common = {
  nivel: z.number().min(0.5).max(0.999).optional(),
  semilla: z.number().int().nonnegative().optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('media'),
      metodo: z.enum(MEAN_METHODS).optional(),
      n: z.number().int().min(2).max(200).optional(),
      mu: z.number().optional(),
      sigma: z.number().positive().optional(),
      poblacion: z.enum(POPULATIONS).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('proporcion'),
      metodo: z.enum(PROPORTION_METHODS).optional(),
      n: z.number().int().min(5).max(500).optional(),
      p: z.number().min(0.01).max(0.99).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('varianza'),
      n: z.number().int().min(3).max(200).optional(),
      sigma: z.number().positive().optional(),
      poblacion: z.enum(POPULATIONS).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('diferencia'),
      n1: z.number().int().min(2).max(200).optional(),
      n2: z.number().int().min(2).max(200).optional(),
      sigma1: z.number().positive().optional(),
      sigma2: z.number().positive().optional(),
      diferencia: z.number().optional(),
      combinada: z.boolean().optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('razon'),
      n1: z.number().int().min(3).max(200).optional(),
      n2: z.number().int().min(3).max(200).optional(),
      razon: z.number().positive().optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('prediccion'),
      /** Which interval is drawn: for the mean, for a new observation or a tolerance interval. */
      tipo: z.enum(['confianza', 'prediccion', 'tolerancia']).optional(),
      n: z.number().int().min(3).max(200).optional(),
      mu: z.number().optional(),
      sigma: z.number().positive().optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('region'),
      n: z.number().int().min(2).max(200).optional(),
      rho: z.number().min(-0.9).max(0.9).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('banda'),
      n: z.number().int().min(5).max(500).optional(),
      ...common,
    })
    .strict(),
]);

export type IntervalCoverageConfig = z.infer<typeof parametersSchema>;
