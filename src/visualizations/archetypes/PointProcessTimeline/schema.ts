import { z } from 'zod';
import {
  INTENSITY_IDS,
  INTERARRIVAL_IDS,
  JUMP_IDS,
} from '../../../lib/stochastic/pointProcesses.ts';

const rate = z.number().min(0.1).max(10);
const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('poisson'),
      tasa: rate.optional(),
      horizonte: z.number().min(2).max(40).optional(),
      corridas: z.number().int().min(5).max(500).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('entre-llegadas'),
      tasa: rate.optional(),
      /** Elapsed waiting time s used to show the loss of memory; 0 hides that panel. */
      espera: z.number().min(0).max(5).optional(),
      llegadas: z.number().int().min(50).max(3000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('superposicion'),
      /** combinar merges independent streams; separar thins one stream into classes. */
      operacion: z.enum(['combinar', 'separar']).optional(),
      /** Rates of the streams that are merged (combinar). */
      tasas: z.array(rate).min(2).max(3).optional(),
      /** Rate of the stream that is split (separar). */
      tasa: rate.optional(),
      /** Class probabilities of the split; they must add up to one. */
      probabilidades: z.array(z.number().min(0.05).max(0.95)).min(2).max(3).optional(),
      horizonte: z.number().min(2).max(40).optional(),
      corridas: z.number().int().min(5).max(400).optional(),
      semilla: seed,
    })
    .strict()
    .refine(
      (value) =>
        !value.probabilidades ||
        Math.abs(value.probabilidades.reduce((t, p) => t + p, 0) - 1) < 1e-6,
      { message: 'las probabilidades deben sumar 1' },
    ),
  z
    .object({
      modo: z.literal('no-homogeneo'),
      perfil: z.enum(INTENSITY_IDS).optional(),
      /** Peak of the intensity, which is also the rate of the candidate process. */
      pico: rate.optional(),
      horizonte: z.number().min(4).max(40).optional(),
      corridas: z.number().int().min(5).max(400).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('compuesto'),
      tasa: rate.optional(),
      salto: z.enum(JUMP_IDS).optional(),
      /** Mean jump size E[Y]. */
      media: z.number().min(-5).max(10).optional(),
      horizonte: z.number().min(2).max(40).optional(),
      corridas: z.number().int().min(5).max(500).optional(),
      semilla: seed,
    })
    .strict()
    .refine((value) => value.media === undefined || value.media !== 0, {
      message: 'la media del salto no puede ser 0',
    })
    .refine((value) => value.media === undefined || value.media > 0 || value.salto === 'normal', {
      message: 'solo los saltos normales admiten media negativa',
    }),
  z
    .object({
      modo: z.literal('renovacion'),
      distribucion: z.enum(INTERARRIVAL_IDS).optional(),
      /** Mean interarrival time mu. */
      media: z.number().min(0.2).max(5).optional(),
      horizonte: z.number().min(10).max(200).optional(),
      corridas: z.number().int().min(10).max(400).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('inspeccion'),
      distribucion: z.enum(INTERARRIVAL_IDS).optional(),
      media: z.number().min(0.2).max(5).optional(),
      /** Number of random inspection times (passengers). */
      inspecciones: z.number().int().min(20).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('hawkes'),
      /** Baseline rate mu. */
      base: z.number().min(0.05).max(5).optional(),
      /** Jump alpha of the intensity after each event. */
      alfa: z.number().min(0).max(10).optional(),
      /** Decay rate beta. */
      beta: z.number().min(0.1).max(10).optional(),
      horizonte: z.number().min(5).max(200).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type PointProcessConfig = z.infer<typeof parametersSchema>;
