import { z } from 'zod';

export const MODES = ['umbral', 'calibracion', 'multiclase', 'costos', 'ganancia', 'ranking', 'regresion'] as const;

/** Metric whose formula and readout are highlighted in the umbral mode. */
export const METRICS = [
  'exactitud',
  'precision',
  'sensibilidad',
  'especificidad',
  'f1',
  'fbeta',
  'mcc',
  'kappa',
  'auc',
  'ap',
] as const;
export type MetricId = (typeof METRICS)[number];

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
    metrica: z.enum(METRICS).optional(),
    /** Initial tab of the umbral mode. */
    vista: z.enum(['distribuciones', 'roc', 'pr']).optional(),
    /** Miscalibration of the raw model in the calibracion mode. */
    modelo: z.enum(['calibrado', 'sobreconfiado', 'subconfiado']).optional(),
    /** Recalibration applied first in the calibracion mode. */
    metodo: z.enum(['ninguno', 'platt', 'isotonica']).optional(),
    /** Fit shown in the regresion mode. */
    ajuste: z.enum(['minimos-cuadrados', 'huber']).optional(),
    /** Confusion matrix of the multiclase mode, rows are true classes. */
    matriz: z.array(z.array(z.number().int().nonnegative()).min(2).max(4)).min(2).max(4).optional(),
    /** Class names for the multiclase mode. */
    clases: z.array(z.string().min(1).max(20)).min(2).max(4).optional(),
    /** Graded relevances of the items in the ranking mode, in the order of the ideal ranking. */
    relevancias: z.array(z.number().int().min(0).max(3)).min(3).max(12).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type MetricThresholdConfig = z.infer<typeof parametersSchema>;
