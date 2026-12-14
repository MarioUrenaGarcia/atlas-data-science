import { z } from 'zod';

export const MODES = ['sobreajuste', 'ridge', 'lasso', 'elastic-net', 'geometria', 'trayectoria'] as const;

export const PENALTIES = ['ridge', 'lasso', 'elastic-net'] as const;

export const parametersSchema = z
  .object({
    modo: z.enum(MODES),
    /** Initial numeric values of the controls, by key. */
    valores: z.record(z.string(), z.number()).optional(),
    /** Penalty first shown in the path mode. */
    penalizacion: z.enum(PENALTIES).optional(),
    /** Names of the two coefficients in the planes, in the language of the story. */
    nombres: z.tuple([z.string().min(1).max(30), z.string().min(1).max(30)]).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type RegularizationConfig = z.infer<typeof parametersSchema>;
export type Penalty = (typeof PENALTIES)[number];
