import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const loss = z.enum(['huber', 'tukey']).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('contaminacion'),
      n: z.number().int().min(10).max(100).optional(),
      desplazamiento: z.number().min(2).max(40).optional(),
      escala: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('influencia'),
      n: z.number().int().min(5).max(60).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('perdidas'),
      funcion: loss,
      k: z.number().min(0.5).max(8).optional(),
      atipicos: z.number().int().min(0).max(5).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('regresion'),
      atipicos: z.number().int().min(0).max(10).optional(),
      tipo: z.enum(['vertical', 'apalancamiento']).optional(),
      funcion: loss,
      inicio: z.enum(['mco', 'lad']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ransac'),
      atipicos: z.number().min(0).max(0.7).optional(),
      umbral: z.number().min(0.5).max(10).optional(),
      iteraciones: z.number().int().min(5).max(100).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('mcd'),
      atipicos: z.number().min(0).max(0.45).optional(),
      h: z.number().min(0.5).max(1).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type RobustnessLabConfig = z.infer<typeof parametersSchema>;
