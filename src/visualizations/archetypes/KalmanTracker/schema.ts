import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('espacio-de-estados'),
      q: z.number().min(0.001).max(0.5).optional(),
      r: z.number().min(0.1).max(10).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('extendido'),
      ruidoAngulo: z.number().min(0.5).max(20).optional(),
      incertidumbre: z.number().min(0.1).max(20).optional(),
      error: z.number().min(0).max(15).optional(),
      /** Static target at this position, to read the Jacobian at a known point. */
      inicio: z.array(z.number()).length(2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('unscented'),
      angulo: z.number().min(1).max(60).optional(),
      distancia: z.number().min(0.005).max(0.2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('unscented-escalar'),
      lambda: z.number().min(0).max(5).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type KalmanTrackerConfig = z.infer<typeof parametersSchema>;
