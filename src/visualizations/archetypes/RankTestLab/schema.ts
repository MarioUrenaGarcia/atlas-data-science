import { z } from 'zod';

export const SHAPES = ['normal', 'exponencial', 'cauchy', 'contaminada'] as const;
export const U_KERNELS = ['varianza', 'gini', 'wilcoxon'] as const;

const seed = z.number().int().nonnegative().optional();
const shape = z.enum(SHAPES).optional();
const effect = z.number().min(-3).max(3).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('rangos'),
      grupos: z.number().int().min(2).max(5).optional(),
      n: z.number().int().min(3).max(15).optional(),
      efecto: effect,
      forma: shape,
      atipico: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('pareadas'),
      prueba: z.enum(['signos', 'wilcoxon']).optional(),
      n: z.number().int().min(4).max(20).optional(),
      efecto: effect,
      forma: shape,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('friedman'),
      bloques: z.number().int().min(3).max(10).optional(),
      tratamientos: z.number().int().min(3).max(5).optional(),
      efecto: effect,
      bloque: z.number().min(0).max(10).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('rachas'),
      n: z.number().int().min(10).max(50).optional(),
      persistencia: z.number().min(0.1).max(0.9).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('hodges-lehmann'),
      muestras: z.union([z.literal(1), z.literal(2)]).optional(),
      n: z.number().int().min(3).max(12).optional(),
      efecto: effect,
      atipicos: z.number().int().min(0).max(4).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('estadistico-u'),
      n: z.number().int().min(4).max(16).optional(),
      nucleo: z.enum(U_KERNELS).optional(),
      forma: shape,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('comparacion'),
      n: z.number().int().min(5).max(20).optional(),
      efecto: z.number().min(0).max(2).optional(),
      forma: shape,
      semilla: seed,
    })
    .strict(),
]);

export type RankTestLabConfig = z.infer<typeof parametersSchema>;
