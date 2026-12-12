import { z } from 'zod';
import { DATASET_IDS } from '../../../lib/ml/semisupervised.ts';

export const SEMI_SUPERVISED_MODES = [
  'autoentrenamiento',
  'propagacion',
  'coentrenamiento',
  'activo',
  'supervision-debil',
] as const;

export const parametersSchema = z
  .object({
    modo: z.enum(SEMI_SUPERVISED_MODES),
    conjunto: z.enum(DATASET_IDS).optional(),
    /** Total number of points, labeled or not. */
    puntos: z.number().int().min(20).max(300).optional(),
    /** Extra noise added to the dataset shape. */
    ruido: z.number().min(0).max(0.6).optional(),
    /** Points per class whose label is known at the start. */
    etiquetados: z.number().int().min(1).max(20).optional(),
    /** Neighbors of the weighted nearest neighbor classifier. */
    k: z.number().int().min(1).max(15).optional(),
    /** Confidence needed to accept a pseudo label in self-training. */
    umbral: z.number().min(0.5).max(0.99).optional(),
    /** Pseudo labels accepted per round in self-training. */
    porRonda: z.number().int().min(1).max(30).optional(),
    /** Neighbors and Gaussian width of the similarity graph in label propagation. */
    vecinos: z.number().int().min(1).max(12).optional(),
    sigma: z.number().min(0.05).max(2).optional(),
    /** Queries allowed in active learning. */
    presupuesto: z.number().int().min(5).max(60).optional(),
    /** How weak labels are combined: majority vote or accuracy weighted vote. */
    combinacion: z.enum(['mayoria', 'ponderada']).optional(),
    /** Explicit points for small worked examples; replaces the generated dataset. */
    datos: z
      .array(
        z
          .object({
            x: z.number(),
            y: z.number(),
            clase: z.union([z.literal(0), z.literal(1)]),
            dada: z.boolean().optional(),
          })
          .strict(),
      )
      .min(2)
      .max(60)
      .optional(),
    contexto: z.string().min(1).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type SemiSupervisedConfig = z.infer<typeof parametersSchema>;
