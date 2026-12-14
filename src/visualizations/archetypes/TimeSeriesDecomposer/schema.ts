import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const data = z.array(z.number()).min(3).max(240).optional();

export const PROCESSES = ['ruido', 'ar1', 'caminata', 'tendencia', 'estacional'] as const;
export const CORRELOGRAM_SERIES = [
  'ruido',
  'ar1',
  'caminata',
  'diferencia',
  'tendencia',
  'estacional',
] as const;
export const SEASONAL_VIEWS = ['linea', 'estacional', 'subseries'] as const;

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('serie'),
      /** Values to show instead of the simulated daily sales. */
      datos: data,
      revuelta: z.boolean().optional(),
      /** Averages the simulated daily sales by week. */
      semanal: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('componentes'),
      tendencia: z.boolean().optional(),
      estacionalidad: z.boolean().optional(),
      ciclo: z.boolean().optional(),
      ruido: z.boolean().optional(),
      pendiente: z.number().min(0).max(2).optional(),
      amplitud: z.number().min(0).max(60).optional(),
      duracionCiclo: z.number().int().min(18).max(96).optional(),
      desviacion: z.number().min(0).max(15).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('clasica'),
      tipo: z.enum(['aditiva', 'multiplicativa']).optional(),
      /** Fixed series with its period; without it a monthly series is simulated. */
      datos: data,
      periodo: z.number().int().min(2).max(12).optional(),
      creciente: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('stl'),
      ventana: z.number().int().min(7).max(101).optional(),
      robusta: z.boolean().optional(),
      atipico: z.boolean().optional(),
      /** How the July effect changes over the years: steady growth or a jump halfway. */
      patron: z.enum(['lineal', 'salto']).optional(),
      /** Adds small noise to the series; without it the July effects are exact. */
      ruido: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('x13'),
      pascua: z.boolean().optional(),
      atipico: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ruido-blanco'),
      desviacion: z.number().min(0.2).max(5).optional(),
      n: z.number().int().min(20).max(500).optional(),
      /** "dados" uses the sum of two dice minus 7. */
      distribucion: z.enum(['normal', 'dados']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('caminata'),
      deriva: z.number().min(-0.5).max(0.5).optional(),
      tiempo: z.number().int().min(5).max(100).optional(),
      /** "signo" moves one unit up or down with equal probability. */
      paso: z.enum(['normal', 'signo']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('estacionariedad'),
      proceso: z.enum(PROCESSES).optional(),
      phi: z.number().min(-0.95).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('diferenciacion'),
      orden: z.number().int().min(0).max(2).optional(),
      serie: z.enum(['caminata', 'tendencia', 'ruido']).optional(),
      datos: data,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('diferenciacion-estacional'),
      ordinaria: z.boolean().optional(),
      /** Fixed seasonal pattern plus noise instead of a pattern that drifts from year to year. */
      fija: z.boolean().optional(),
      datos: data,
      periodo: z.number().int().min(2).max(12).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('varianza'),
      lambda: z.number().min(-1).max(1).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('rezagos'),
      datos: data,
      k: z.number().int().min(1).max(12).optional(),
      /** Coefficients of a lag polynomial 1 - c1 B - c2 B^2 applied to the series. */
      polinomio: z.array(z.number()).min(1).max(3).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('autocovarianza'),
      datos: data,
      rezago: z.number().int().min(0).max(24).optional(),
      serie: z.enum(['ar1', 'ruido', 'estacional']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('correlograma'),
      serie: z.enum(CORRELOGRAM_SERIES).optional(),
      rezagos: z.number().int().min(5).max(40).optional(),
      n: z.number().int().min(30).max(500).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('portmanteau'),
      variante: z.enum(['ljung-box', 'box-pierce']).optional(),
      serie: z.enum(['ruido', 'ar1']).optional(),
      phi: z.number().min(-0.9).max(0.9).optional(),
      n: z.number().int().min(20).max(1000).optional(),
      h: z.number().int().min(1).max(30).optional(),
      comparar: z.boolean().optional(),
      /** Sample autocorrelations of given residuals; with them n is the sample size and h their count. */
      autocorrelaciones: z.array(z.number().min(-1).max(1)).min(1).max(30).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('promedio-movil'),
      tipo: z.enum(['simple', 'ponderado', 'centrado']),
      k: z.number().int().min(2).max(30).optional(),
      pesos: z.enum(['iguales', 'lineales', 'recientes']).optional(),
      serie: z.enum(['salto', 'semanal', 'estacional', 'tendencia']).optional(),
      comparar: z.boolean().optional(),
      datos: data,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('hodrick-prescott'),
      lambda: z.number().min(1).max(1000000).optional(),
      serie: z.enum(['economia', 'caminata']).optional(),
      datos: data,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('rendimientos'),
      /** Daily volatility in percent. */
      volatilidad: z.number().min(1).max(15).optional(),
      /** Observed prices instead of a simulated path. */
      precios: z.array(z.number().positive()).min(2).max(300).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('hechos-estilizados'),
      garch: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('heterocedasticidad'),
      persistencia: z.number().min(0.1).max(0.99).optional(),
      activa: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('arch'),
      omega: z.number().min(0.05).max(1).optional(),
      alpha: z.number().min(0).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('garch'),
      omega: z.number().min(0.01).max(0.5).optional(),
      alpha: z.number().min(0).max(0.5).optional(),
      beta: z.number().min(0).max(0.99).optional(),
      /** Yesterday's conditional variance and shock to forecast from. */
      varianzaPrevia: z.number().positive().optional(),
      choquePrevio: z.number().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.enum(['egarch', 'gjr-garch']),
      alpha: z.number().min(0).max(0.4).optional(),
      gamma: z.number().min(-0.3).max(0.3).optional(),
      beta: z.number().min(0.5).max(0.99).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('volatilidad-estocastica'),
      phi: z.number().min(0).max(0.99).optional(),
      sigmaEta: z.number().min(0).max(0.6).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('valor-en-riesgo'),
      posicion: z.number().min(1).max(100).optional(),
      volatilidad: z.number().min(0.5).max(5).optional(),
      nivel: z.union([z.literal(0.95), z.literal(0.99)]).optional(),
      horizonte: z.number().int().min(1).max(20).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('deficit-esperado'),
      distribucion: z.enum(['normal', 't3', 't5']).optional(),
      nivel: z.number().min(0.9).max(0.995).optional(),
      volatilidad: z.number().min(0.5).max(5).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('savitzky-golay'),
      k: z.number().int().min(1).max(15).optional(),
      grado: z.number().int().min(0).max(4).optional(),
      datos: data,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('graficas-estacionales'),
      vista: z.enum(SEASONAL_VIEWS).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type TimeSeriesDecomposerConfig = z.infer<typeof parametersSchema>;
