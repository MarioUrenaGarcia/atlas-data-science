import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();

/** SDE models with constant or simple diffusion used across the views. */
export const SDE_MODEL_IDS = ['geometrico', 'ornstein-uhlenbeck', 'doble-pozo'] as const;
export type SdeModelId = (typeof SDE_MODEL_IDS)[number];

/** Models whose diffusion is constant, so the Fokker-Planck stationary density is explicit. */
export const ADDITIVE_MODEL_IDS = ['ornstein-uhlenbeck', 'doble-pozo'] as const;

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('ede'),
      modelo: z.enum(SDE_MODEL_IDS).optional(),
      /** Initial value X_0. */
      inicial: z.number().min(-3).max(3).optional(),
      sigma: z.number().min(0.05).max(2).optional(),
      horizonte: z.number().min(0.5).max(10).optional(),
      trayectorias: z.number().int().min(50).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('esquemas'),
      /** Scheme drawn in the path panel and highlighted in the error plot. */
      esquema: z.enum(['euler-maruyama', 'milstein']).optional(),
      mu: z.number().min(-1).max(2).optional(),
      sigma: z.number().min(0.1).max(2).optional(),
      trayectorias: z.number().int().min(50).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cir'),
      kappa: z.number().min(0.1).max(5).optional(),
      theta: z.number().min(0.01).max(0.2).optional(),
      sigma: z.number().min(0.01).max(0.6).optional(),
      inicial: z.number().min(0.005).max(0.2).optional(),
      horizonte: z.number().min(1).max(20).optional(),
      trayectorias: z.number().int().min(50).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('fokker-planck'),
      modelo: z.enum(ADDITIVE_MODEL_IDS).optional(),
      inicial: z.number().min(-2).max(2).optional(),
      sigma: z.number().min(0.2).max(1.5).optional(),
      horizonte: z.number().min(0.5).max(10).optional(),
      trayectorias: z.number().int().min(200).max(5000).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type SDELabConfig = z.infer<typeof parametersSchema>;
export type SdeMode = SDELabConfig['modo'];
export type ModeConfig<M extends SdeMode> = Extract<SDELabConfig, { modo: M }>;
