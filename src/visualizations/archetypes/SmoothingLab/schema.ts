import { z } from 'zod';

export const KERNELS = ['gaussian', 'epanechnikov', 'uniform', 'triangular'] as const;
export const DENSITY_SHAPES = ['bimodal', 'normal', 'sesgada'] as const;

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('kde'),
      n: z.number().int().min(5).max(200).optional(),
      nucleo: z.enum(KERNELS).optional(),
      factor: z.number().min(0.1).max(4).optional(),
      forma: z.enum(DENSITY_SHAPES).optional(),
      verdadera: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ancho-de-banda'),
      n: z.number().int().min(10).max(500).optional(),
      forma: z.enum(DENSITY_SHAPES).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('nadaraya-watson'),
      n: z.number().int().min(10).max(150).optional(),
      h: z.number().min(0.3).max(15).optional(),
      nucleo: z.enum(KERNELS).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('loess'),
      n: z.number().int().min(10).max(150).optional(),
      span: z.number().min(0.1).max(1).optional(),
      comparar: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
]);

export type SmoothingLabConfig = z.infer<typeof parametersSchema>;
