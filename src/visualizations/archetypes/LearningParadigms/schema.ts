import { z } from 'zod';

export const MODES = [
  'aprender',
  'supervisado',
  'no-supervisado',
  'semisupervisado',
  'autosupervisado',
  'refuerzo',
  'clasificacion-regresion',
  'discriminativo-generativo',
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
    /** Two class data set of the plane modes. */
    datos: z.enum(['gaussianas', 'lunas', 'grupos']).optional(),
    /** Task shown first in the clasificacion-regresion mode. */
    tarea: z.enum(['clasificacion', 'regresion']).optional(),
    /** True function of the aprender mode. */
    objetivo: z.enum(['seno', 'cuadratica', 'escalon', 'lineal']).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type ParadigmsConfig = z.infer<typeof parametersSchema>;
