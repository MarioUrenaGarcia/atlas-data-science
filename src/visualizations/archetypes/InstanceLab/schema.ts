import { z } from 'zod';
import { METRIC_IDS } from '../../../lib/ml/instance.ts';

const seed = z.number().int().nonnegative().optional();
const points = z.number().int().min(20).max(300).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('knn'),
      k: z.number().int().min(1).max(30).optional(),
      metrica: z.enum(METRIC_IDS).optional(),
      /** Spread of the class groups; large values mix the classes. */
      dispersion: z.number().min(0.3).max(3).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('eleccion-k'),
      /** Largest k tried; odd values from 1 up to it. */
      kMaximo: z.number().int().min(5).max(61).optional(),
      dispersion: z.number().min(0.3).max(3).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('metricas'),
      metrica: z.enum(METRIC_IDS).optional(),
      k: z.number().int().min(1).max(30).optional(),
      dispersion: z.number().min(0.3).max(3).optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('kd-tree'),
      puntos: z.number().int().min(8).max(200).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('lsh'),
      /** Bits per hash table. */
      bits: z.number().int().min(1).max(8).optional(),
      /** Number of hash tables added by the animation. */
      tablas: z.number().int().min(1).max(20).optional(),
      puntos: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('gaussiano'),
      /** Covariance model: QDA (separate), LDA (shared) or naive Bayes (diagonal). */
      covarianza: z.enum(['separada', 'compartida', 'diagonal']).optional(),
      /** True class covariances used to generate the data. */
      escenario: z.enum(['iguales', 'distintas', 'correlacionadas']).optional(),
      /** Draw the Bayes optimal boundary of the true densities instead of a fitted model. */
      optimo: z.boolean().optional(),
      puntos: points,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('texto'),
      modelo: z.enum(['multinomial', 'bernoulli']).optional(),
      /** Laplace smoothing alpha. */
      alfa: z.number().min(0).max(5).optional(),
      /** Index of the example document to classify. */
      documento: z.number().int().min(0).max(3).optional(),
    })
    .strict(),
]);

export type InstanceLabConfig = z.infer<typeof parametersSchema>;
export type InstanceMode = InstanceLabConfig['modo'];
export type ModeConfig<M extends InstanceMode> = Extract<InstanceLabConfig, { modo: M }>;
