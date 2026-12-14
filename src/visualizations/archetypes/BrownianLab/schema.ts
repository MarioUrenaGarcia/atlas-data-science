import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('propiedades'),
      /** Number of successive zooms, each by a factor of 4 in time. */
      acercamientos: z.number().int().min(2).max(7).optional(),
      /** Center of the zoom window, as a fraction of [0, 1]. */
      centro: z.number().min(0).max(1).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('variacion'),
      /** Time horizon T. */
      horizonte: z.number().min(0.25).max(4).optional(),
      /** The finest partition has 2^nivelMaximo intervals. */
      nivelMaximo: z.number().int().min(6).max(14).optional(),
      /** Volatility sigma of the path sigma W_t. */
      sigma: z.number().min(0.2).max(3).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('primer-paso'),
      /** Level a to be reached. */
      nivel: z.number().min(0.25).max(3).optional(),
      /** Drift mu of X_t = mu t + sigma W_t. */
      deriva: z.number().min(-1).max(2).optional(),
      sigma: z.number().min(0.2).max(2).optional(),
      horizonte: z.number().min(1).max(20).optional(),
      trayectorias: z.number().int().min(100).max(4000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('levy'),
      tipo: z.enum(['saltos', 'estable']).optional(),
      /** Rate of the Poisson jumps. */
      lambda: z.number().min(0).max(20).optional(),
      /** Mean of the normal jump sizes. */
      salto: z.number().min(-1).max(1).optional(),
      desviacionSalto: z.number().min(0.01).max(1).optional(),
      /** Volatility of the Brownian part. */
      sigma: z.number().min(0).max(2).optional(),
      /** Stability index of the alpha-stable motion. */
      alfa: z.number().min(1.1).max(2).optional(),
      trayectorias: z.number().int().min(200).max(4000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('fraccional'),
      /** Hurst exponent H. */
      hurst: z.number().min(0.1).max(0.9).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type BrownianLabConfig = z.infer<typeof parametersSchema>;
export type BrownianMode = BrownianLabConfig['modo'];
export type ModeConfig<M extends BrownianMode> = Extract<BrownianLabConfig, { modo: M }>;
