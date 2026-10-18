import { z } from 'zod';

export const MODES = [
  'holdout',
  'kfold',
  'loo',
  'estratificada',
  'grupos',
  'anidada',
  'aprendizaje',
  'validacion',
  'comparacion',
] as const;

const values = z.record(z.string(), z.number());

const preset = z
  .object({
    nombre: z.string().min(1).max(40),
    descripcion: z.string().min(1).max(320),
    valores: values,
  })
  .strict();

export const parametersSchema = z
  .object({
    modo: z.enum(MODES),
    valores: values.optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type CrossValidationConfig = z.infer<typeof parametersSchema>;
