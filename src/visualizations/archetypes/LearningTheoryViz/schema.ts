import { z } from 'zod';

export const MODES = ['fragmentacion', 'pac', 'rademacher', 'cotas', 'no-almuerzo'] as const;
export const CLASSES = ['semiplanos', 'intervalos', 'umbrales', 'todas'] as const;
export type HypothesisClass = (typeof CLASSES)[number];

const values = z.record(z.string(), z.number());

const preset = z
  .object({
    nombre: z.string().min(1).max(40),
    descripcion: z.string().min(1).max(320),
    valores: values,
  })
  .strict();

const point = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);

export const parametersSchema = z
  .object({
    modo: z.enum(MODES),
    valores: values.optional(),
    /** Hypothesis class: half planes in the plane, intervals or thresholds on a line, or every labeling. */
    clase: z.enum(CLASSES).optional(),
    /** Starting points of the fragmentacion mode, in the unit square (the line uses only x). */
    puntos: z.array(point).min(1).max(5).optional(),
    /** Labels of the seen points in the no-almuerzo mode. */
    vistos: z.array(z.number().int().min(0).max(1)).min(1).max(6).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type LearningTheoryConfig = z.infer<typeof parametersSchema>;
