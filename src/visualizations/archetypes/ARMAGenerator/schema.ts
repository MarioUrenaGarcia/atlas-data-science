import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const coefficients = z.array(z.number().min(-2).max(2)).max(2).optional();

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
      modo: z.literal('kpss'),
      proceso: z.enum(['ruido', 'ar1', 'caminata']).optional(),
      phi: z.number().min(-0.95).max(0.99).optional(),
      n: z.number().int().min(50).max(500).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type ArmaGeneratorConfig = z.infer<typeof parametersSchema>;
