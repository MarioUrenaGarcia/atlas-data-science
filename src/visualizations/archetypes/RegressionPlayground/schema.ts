import { z } from 'zod';

export const MODES = [
  'recta',
  'cuadrados',
  'residuos',
  'sumas',
  'r2',
  'interpretacion',
  'inferencia',
  'bandas',
  'regresion-a-la-media',
  'supuestos',
] as const;

export const VIOLATIONS = ['ninguna', 'curvatura', 'heterocedasticidad', 'colas-pesadas', 'dependencia'] as const;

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
    /** Observed pairs (x, y); without them the view simulates data from a true line. */
    puntos: z.array(z.tuple([z.number(), z.number()])).min(3).max(60).optional(),
    /** Axis names with units, in the language of the story. */
    nombres: z.object({ x: z.string().min(1), y: z.string().min(1) }).strict().optional(),
    /** Assumption that the simulated data break, in the supuestos mode. */
    violacion: z.enum(VIOLATIONS).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type RegressionConfig = z.infer<typeof parametersSchema>;
export type Violation = (typeof VIOLATIONS)[number];
