import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const coefficients = z.array(z.number().min(-2).max(2)).max(2).optional();
/** 2 x 2 VAR(1) matrix written by rows: [a11, a12, a21, a22]. */
const varMatrix = z.array(z.number().min(-0.95).max(0.95)).length(4).optional();
const ordering = z.enum(['12', '21']).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.enum(['acf', 'pacf']),
      /** AR coefficients phi_1, phi_2. */
      ar: coefficients,
      /** MA coefficient theta_1 (only the first entry is used). */
      ma: coefficients,
      n: z.number().int().min(30).max(1000).optional(),
      rezagos: z.number().int().min(2).max(30).optional(),
      /** Fixed short series whose sample autocorrelations are shown instead of a simulation. */
      datos: z.array(z.number()).min(3).max(60).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('raiz-unitaria'),
      prueba: z.enum(['adf', 'phillips-perron']).optional(),
      phi: z.number().min(0.5).max(1).optional(),
      /** MA coefficient of the errors, which Phillips-Perron corrects for. */
      theta: z.number().min(-0.9).max(0.9).optional(),
      n: z.number().int().min(50).max(500).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.enum(['ar', 'ma', 'arma']),
      ar: coefficients,
      ma: coefficients,
      constante: z.number().min(-20).max(20).optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('raices'),
      ar: coefficients,
      ma: coefficients,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('arima'),
      d: z.number().int().min(0).max(2).optional(),
      phi: z.number().min(-0.9).max(0.9).optional(),
      theta: z.number().min(-0.9).max(0.9).optional(),
      constante: z.number().min(-0.5).max(0.5).optional(),
      /** Observed series to forecast instead of a simulated one. */
      datos: z.array(z.number()).min(3).max(300).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('sarima'),
      theta: z.number().min(-0.9).max(0.9).optional(),
      thetaEstacional: z.number().min(-0.9).max(0.9).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('identificacion'),
      /** Index of the hidden model; by default it follows the seed. */
      modelo: z.number().int().min(0).max(4).optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.enum(['criterios', 'auto-arima']),
      modelo: z.number().int().min(0).max(4).optional(),
      n: z.number().int().min(50).max(1000).optional(),
      criterio: z.enum(['aic', 'aicc', 'bic']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('residuos'),
      modelo: z.number().int().min(0).max(4).optional(),
      p: z.number().int().min(0).max(3).optional(),
      q: z.number().int().min(0).max(3).optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('estimacion'),
      phi: z.number().min(-0.9).max(0.9).optional(),
      theta: z.number().min(-0.9).max(0.9).optional(),
      n: z.number().int().min(50).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('box-jenkins'),
      phi: z.number().min(-0.9).max(0.9).optional(),
      n: z.number().int().min(60).max(600).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.enum(['arfima', 'hurst']),
      d: z.number().min(-0.4).max(0.45).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('var'),
      matriz: varMatrix,
      /** Current observation for the one-step forecast. */
      ultimo: z.array(z.number()).length(2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('granger'),
      xHaciaY: z.number().min(-0.6).max(0.6).optional(),
      yHaciaX: z.number().min(-0.6).max(0.6).optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('impulso-respuesta'),
      matriz: varMatrix,
      rho: z.number().min(-0.9).max(0.9).optional(),
      choque: z.union([z.literal(1), z.literal(2)]).optional(),
      orden: ordering,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('descomposicion-varianza'),
      matriz: varMatrix,
      rho: z.number().min(-0.9).max(0.9).optional(),
      orden: ordering,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('correlacion-cruzada'),
      retraso: z.number().int().min(0).max(6).optional(),
      phi: z.number().min(0).max(0.95).optional(),
      independiente: z.boolean().optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cointegracion'),
      beta: z.number().min(0.5).max(2).optional(),
      rho: z.number().min(0).max(0.99).optional(),
      cointegradas: z.boolean().optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('engle-granger'),
      cointegradas: z.boolean().optional(),
      n: z.number().int().min(50).max(500).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('johansen'),
      rango: z.number().int().min(0).max(2).optional(),
      n: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('vecm'),
      alfa1: z.number().min(-0.8).max(0).optional(),
      alfa2: z.number().min(0).max(0.8).optional(),
      /** Starting prices out of equilibrium; without it a shock separates them in month 6. */
      inicio: z.array(z.number()).length(2).optional(),
      ruido: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('varma'),
      a: z.number().min(0).max(0.9).optional(),
      m: z.number().min(-0.95).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('kpss'),
      proceso: z.enum(['ruido', 'ar1', 'caminata']).optional(),
      phi: z.number().min(-0.95).max(0.99).optional(),
      n: z.number().int().min(50).max(500).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type ArmaGeneratorConfig = z.infer<typeof parametersSchema>;
