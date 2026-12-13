import { z } from 'zod';
import { EXTRA_KINDS, FOREST_DATASETS } from '../../../lib/ml/forest.ts';

export const FOREST_MODES = [
  'idea',
  'varianza',
  'algoritmo',
  'hiperparametros',
  'oob',
  'importancia',
  'comparacion',
] as const;

/** Two plotted variables plus at most five extra columns. */
export const MAX_FEATURES = 7;

export const parametersSchema = z
  .object({
    modo: z.enum(FOREST_MODES),
    conjunto: z.enum(FOREST_DATASETS).optional(),
    /** Training points; the test set always has TEST_POINTS points. */
    puntos: z.number().int().min(20).max(400).optional(),
    ruido: z.number().min(0).max(0.8).optional(),
    /** Extra columns appended after x1 and x2. */
    extras: z
      .array(z.enum(EXTRA_KINDS))
      .max(MAX_FEATURES - 2)
      .optional(),
    arboles: z.number().int().min(1).max(300).optional(),
    profundidad: z.number().int().min(1).max(20).optional(),
    mtry: z.number().int().min(1).max(MAX_FEATURES).optional(),
    hojaMinima: z.number().int().min(1).max(30).optional(),
    /** Correlation between trees in the variance mode. */
    rho: z.number().min(0).max(1).optional(),
    /** Point whose votes are reported. */
    sonda: z.object({ x: z.number(), y: z.number() }).strict().optional(),
    clases: z.tuple([z.string().min(1), z.string().min(1)]).optional(),
    /** Names of the variables, in column order. */
    variables: z.array(z.string().min(1)).min(2).max(MAX_FEATURES).optional(),
    contexto: z.string().min(1).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const p = 2 + (value.extras?.length ?? 0);
    if (value.mtry !== undefined && value.mtry > p) {
      context.addIssue({
        code: 'custom',
        path: ['mtry'],
        message: `mtry no puede superar el número de variables (${p})`,
      });
    }
    if (value.variables !== undefined && value.variables.length !== p) {
      context.addIssue({
        code: 'custom',
        path: ['variables'],
        message: `se esperan ${p} nombres de variables`,
      });
    }
  });

export type RandomForestConfig = z.infer<typeof parametersSchema>;
