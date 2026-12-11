import { z } from 'zod';

const text = z.string().min(1);

const factor = z
  .object({
    nombre: text,
    min: z.number(),
    max: z.number(),
    unidad: z.string().optional(),
  })
  .strict();

const point = z.tuple([z.number(), z.number()]);

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('ascenso'),
      factores: z.tuple([factor, factor]),
      /** Location of the true optimum in natural units. */
      optimo: point,
      maximo: z.number(),
      /** Curvature of the true surface: drop of the response one unit of `escala` away from the optimum. */
      curvatura: z.number().positive(),
      /** Natural length of one coded unit on each axis. */
      escala: point,
      /** Starting center in natural units. */
      inicio: point,
      /** Half-width of the first-order design box in natural units. */
      paso: point,
      ruido: z.number().nonnegative().optional(),
      ciclos: z.number().int().min(1).max(5).optional(),
      variable: text,
      unidad: z.string().optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('compuesto-central'),
      alfa: z.number().min(0.5).max(2.5),
      centros: z.number().int().min(1).max(8),
      /** Shows the scaled prediction variance instead of the design points only. */
      varianza: z.boolean().optional(),
      factores: z.tuple([text, text]).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('optimo-d'),
      modelo: z.enum(['lineal', 'interaccion', 'cuadratico']),
      /** Starting design points in coded units, inside [-1, 1]². */
      puntos: z.array(point).min(3).max(16),
      /** Grid of candidate levels for the exchange search. */
      niveles: z.array(z.number().min(-1).max(1)).min(2).max(9).optional(),
      comparar: z.array(point).min(3).max(16).optional(),
      factores: z.tuple([text, text]).optional(),
    })
    .strict(),
]);

export type ResponseSurfaceConfig = z.infer<typeof parametersSchema>;
export type AscentConfig = Extract<ResponseSurfaceConfig, { modo: 'ascenso' }>;
export type CcdConfig = Extract<ResponseSurfaceConfig, { modo: 'compuesto-central' }>;
export type OptimalConfig = Extract<ResponseSurfaceConfig, { modo: 'optimo-d' }>;
