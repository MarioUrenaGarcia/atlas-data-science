import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const points = z.number().int().min(10).max(300).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('perceptron'),
      /** Distance between the class centers; small values give overlapping classes. */
      separacion: z.number().min(0).max(8).optional(),
      /** Learning rate of each update. */
      tasa: z.number().min(0.05).max(2).optional(),
      /** Upper limit of passes over the data. */
      epocas: z.number().int().min(1).max(50).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('logistica'),
      separacion: z.number().min(0).max(8).optional(),
      tasa: z.number().min(0.01).max(5).optional(),
      iteraciones: z.number().int().min(5).max(500).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('gradiente'),
      separacion: z.number().min(0).max(8).optional(),
      tasa: z.number().min(0.01).max(5).optional(),
      /** Mini-batch size; equal to the number of points gives full-batch descent. */
      lote: z.number().int().min(1).max(300).optional(),
      iteraciones: z.number().int().min(5).max(500).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('frontera'),
      separacion: z.number().min(0).max(8).optional(),
      /** Probability threshold that turns the probability into a class. */
      umbral: z.number().min(0.05).max(0.95).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('softmax'),
      clases: z.union([z.literal(3), z.literal(4)]).optional(),
      /** Temperature that divides the scores before the softmax. */
      temperatura: z.number().min(0.1).max(5).optional(),
      dispersion: z.number().min(0.3).max(3).optional(),
      iteraciones: z.number().int().min(5).max(500).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('multiclase'),
      estrategia: z.enum(['uno-contra-todos', 'uno-contra-uno']).optional(),
      clases: z.union([z.literal(3), z.literal(4)]).optional(),
      dispersion: z.number().min(0.3).max(3).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
]);

export type LinearClassifierLabConfig = z.infer<typeof parametersSchema>;
export type LinearMode = LinearClassifierLabConfig['modo'];
export type ModeConfig<M extends LinearMode> = Extract<LinearClassifierLabConfig, { modo: M }>;
