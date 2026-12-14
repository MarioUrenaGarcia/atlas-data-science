import { z } from 'zod';

export const STATISTICS = ['media', 'mediana', 'desviacion', 'varianza'] as const;
export const INTERVAL_METHODS = ['percentil', 'bca', 'bootstrap-t', 'normal'] as const;

const seed = z.number().int().nonnegative().optional();
const statistic = z.enum(STATISTICS).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('bootstrap'),
      n: z.number().int().min(5).max(30).optional(),
      estadistico: statistic,
      replicas: z.number().int().min(50).max(1000).optional(),
      intervalo: z.boolean().optional(),
      comparar: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('parametrico'),
      n: z.number().int().min(5).max(30).optional(),
      estadistico: statistic,
      modelo: z.enum(['exponencial', 'normal']).optional(),
      replicas: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('intervalos'),
      n: z.number().int().min(5).max(40).optional(),
      estadistico: statistic,
      metodo: z.enum(INTERVAL_METHODS).optional(),
      replicas: z.number().int().min(200).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cobertura'),
      n: z.number().int().min(5).max(40).optional(),
      estadistico: statistic,
      metodo: z.enum(INTERVAL_METHODS).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('jackknife'),
      n: z.number().int().min(4).max(20).optional(),
      estadistico: statistic,
      atipico: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('bloques'),
      longitud: z.number().int().min(1).max(20).optional(),
      phi: z.number().min(-0.9).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('submuestreo'),
      n: z.number().int().min(20).max(200).optional(),
      b: z.number().int().min(4).max(100).optional(),
      estadistico: z.enum(['maximo', 'media']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('permutacion'),
      n: z.number().int().min(3).max(15).optional(),
      efecto: z.number().min(0).max(3).optional(),
      estadistico: z.enum(['media', 'mediana']).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type ResamplingVizConfig = z.infer<typeof parametersSchema>;
