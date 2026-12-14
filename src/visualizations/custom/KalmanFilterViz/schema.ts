import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('seguimiento'),
      q: z.number().min(0.001).max(0.5).optional(),
      r: z.number().min(0.1).max(20).optional(),
      hueco: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ganancia'),
      q: z.number().min(0.05).max(10).optional(),
      r: z.number().min(0.1).max(20).optional(),
      p0: z.number().min(0.1).max(100).optional(),
      /** Previous estimate and today's measurement of the single update. */
      previa: z.number().optional(),
      medicion: z.number().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('suavizador'),
      q: z.number().min(0.05).max(5).optional(),
      r: z.number().min(0.1).max(20).optional(),
      hueco: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('nivel-local'),
      q: z.number().min(0.01).max(100).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('tendencia-local'),
      ruido: z.number().min(0.01).max(4).optional(),
      varianzaNivel: z.number().min(0).max(1).optional(),
      varianzaPendiente: z.number().min(0).max(0.1).optional(),
      /** Final level and slope (thousands) to forecast from. */
      estadoFinal: z.array(z.number()).length(2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('lineal-dinamico'),
      evolucion: z.number().min(0).max(0.05).optional(),
      beta0: z.number().optional(),
      varianza0: z.number().positive().optional(),
      /** First observation (x, y) to follow one update by hand. */
      primera: z.array(z.number()).length(2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cambio-de-regimen'),
      p11: z.number().min(0.5).max(0.99).optional(),
      p22: z.number().min(0.5).max(0.99).optional(),
      separacion: z.number().min(0.2).max(3).optional(),
      previa: z.number().min(0).max(1).optional(),
      primera: z.number().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('puntos-de-cambio'),
      metodo: z.enum(['cusum', 'pelt', 'bayes']).optional(),
      cambio: z.number().min(0.25).max(3).optional(),
      h: z.number().min(1).max(15).optional(),
      beta: z.number().min(1).max(40).optional(),
      datos: z.array(z.number()).min(3).max(300).optional(),
      referencia: z.number().optional(),
      holgura: z.number().nonnegative().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ar-observado'),
      phi: z.number().min(0).max(0.98).optional(),
      q: z.number().min(0.1).max(5).optional(),
      r: z.number().min(0.1).max(10).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type KalmanFilterVizConfig = z.infer<typeof parametersSchema>;
