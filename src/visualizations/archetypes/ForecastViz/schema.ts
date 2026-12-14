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
      modo: z.literal('horizonte'),
      phi: z.number().min(0).max(0.98).optional(),
      ultimo: z.number().min(80).max(120).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('referencias'),
      serie: z.enum(['tendencia-estacional', 'caminata', 'estacional']).optional(),
      datos: z.array(z.number()).min(8).max(120).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('probabilistico'),
      mediana: z.number().positive().optional(),
      cuantil90: z.number().positive().optional(),
      sobra: z.number().min(0.5).max(20).optional(),
      falta: z.number().min(0.5).max(20).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('intervalos'),
      metodo: z.enum(['normal', 'bootstrap']).optional(),
      choques: z.enum(['normal', 't3']).optional(),
      sigma: z.number().positive().optional(),
      ultimo: z.number().optional(),
      /** Use the true sigma instead of the one estimated from the past changes. */
      sigmaConocida: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('metricas'),
      atipico: z.number().min(0).max(80).optional(),
      cero: z.boolean().optional(),
      reales: z.array(z.number()).min(1).max(40).optional(),
      pronostico: z.array(z.number()).min(1).max(40).optional(),
      /** In-sample MAE of the naive method, the MASE denominator. */
      escala: z.number().positive().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('pinball-crps'),
      tau: z.number().min(0.05).max(0.95).optional(),
      cuantil: z.number().min(50).max(200).optional(),
      media: z.number().min(50).max(200).optional(),
      desviacion: z.number().min(1).max(40).optional(),
      observado: z.number().min(50).max(200).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('origen-deslizante'),
      inicio: z.number().int().min(12).max(48).optional(),
      horizonte: z.number().int().min(1).max(6).optional(),
      fija: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('backtesting'),
      prueba: z.enum(['var', 'estrategia']).optional(),
      colas: z.enum(['normal', 't3']).optional(),
      variantes: z.number().int().min(1).max(100).optional(),
      /** Violation count used for Kupiec's test instead of the simulated one. */
      violaciones: z.number().int().min(0).max(500).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('fuga-temporal'),
      centrado: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('jerarquico'),
      metodo: z.enum(['abajo-arriba', 'arriba-abajo', 'ols', 'mint']).optional(),
      ruido: z.number().min(1).max(20).optional(),
      /** Base forecasts of a total and its children: [total, child 1, child 2, ...]. */
      base: z.array(z.number()).min(3).max(4).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('croston'),
      probabilidad: z.number().min(0.05).max(0.8).optional(),
      alpha: z.number().min(0.05).max(0.5).optional(),
      sba: z.boolean().optional(),
      datos: z.array(z.number().nonnegative()).min(1).max(200).optional(),
      /** Initial size and interval estimates. */
      inicial: z.array(z.number().positive()).length(2).optional(),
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
