import { z } from 'zod';

export const LOSSES = ['cuadratica', 'absoluta', 'cero-uno'] as const;
export const HIGHLIGHTS = ['ninguno', 'minimax', 'admisibilidad'] as const;

const seed = z.number().int().nonnegative().optional();
const loss = z.enum(LOSSES).optional();
const shape = z.number().min(0.5).max(20).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({ modo: z.literal('perdidas'), perdida: loss, a: shape, b: shape, semilla: seed })
    .strict(),
  z
    .object({
      modo: z.literal('riesgo'),
      n: z.number().int().min(1).max(100).optional(),
      perdida: loss,
      a: shape,
      b: shape,
      destacar: z.enum(HIGHLIGHTS).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('bayes'),
      n: z.number().int().min(1).max(100).optional(),
      a: shape,
      b: shape,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('aleatorizadas'),
      n: z.number().int().min(2).max(30).optional(),
      p0: z.number().min(0.01).max(0.5).optional(),
      p1: z.number().min(0.05).max(0.9).optional(),
      previa: z.number().min(0).max(1).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type DecisionRiskVizConfig = z.infer<typeof parametersSchema>;
