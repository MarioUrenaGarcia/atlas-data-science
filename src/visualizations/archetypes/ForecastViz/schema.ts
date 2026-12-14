import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const rate = z.number().min(0).max(1).optional();
const data = z.array(z.number()).min(3).max(120).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('exponencial-simple'),
      alpha: rate,
      /** Initial level; by default the first observation. */
      nivelInicial: z.number().optional(),
      datos: data,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('holt'),
      alpha: rate,
      beta: rate,
      amortiguada: z.boolean().optional(),
      phi: z.number().min(0.8).max(1).optional(),
      nivelInicial: z.number().optional(),
      pendienteInicial: z.number().optional(),
      datos: data,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('holt-winters'),
      forma: z.enum(['aditiva', 'multiplicativa']).optional(),
      alpha: rate,
      beta: rate,
      gamma: rate,
      creciente: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.enum(['arimax', 'regresion-arima']),
      /** Autocorrelation of the regression errors in the regression mode. */
      rho: z.number().min(0).max(0.95).optional(),
      /** Whether the ARMAX model uses the temperature. */
      incluir: z.boolean().optional(),
      /** Whether the future temperature is known or replaced by its mean. */
      futuraConocida: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('transferencia'),
      omega: z.number().min(0).max(8).optional(),
      delta: z.number().min(0).max(0.9).optional(),
      retardo: z.number().int().min(0).max(4).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ets'),
      serie: z.enum(['nivel', 'tendencia', 'estacional']).optional(),
      error: z.enum(['A', 'M']).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type ForecastVizConfig = z.infer<typeof parametersSchema>;
