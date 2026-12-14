import { z } from 'zod';
import { TERMINAL_IDS } from '../../../lib/stochastic/pricing.ts';

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('girsanov'),
      /** Drift theta that the change of measure gives to W. */
      theta: z.number().min(-2).max(2).optional(),
      trayectorias: z.number().int().min(200).max(5000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('feynman-kac'),
      terminal: z.enum(TERMINAL_IDS).optional(),
      /** Starting point x where u(x, 0) is estimated. */
      x: z.number().min(-2).max(2).optional(),
      /** Time to the terminal date. */
      plazo: z.number().min(0.1).max(4).optional(),
      mu: z.number().min(-1).max(1).optional(),
      sigma: z.number().min(0.2).max(2).optional(),
      /** Discount rate r. */
      tasa: z.number().min(0).max(0.5).optional(),
      /** Level a of the indicator and ramp terminal values. */
      nivel: z.number().min(-2).max(2).optional(),
      muestras: z.number().int().min(100).max(10000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('black-scholes'),
      precio: z.number().min(10).max(500).optional(),
      ejercicio: z.number().min(10).max(500).optional(),
      tasa: z.number().min(0).max(0.2).optional(),
      volatilidad: z.number().min(0.05).max(1).optional(),
      vencimiento: z.number().min(0.05).max(5).optional(),
      muestras: z.number().int().min(100).max(20000).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type PricingLabConfig = z.infer<typeof parametersSchema>;
export type PricingMode = PricingLabConfig['modo'];
export type ModeConfig<M extends PricingMode> = Extract<PricingLabConfig, { modo: M }>;
