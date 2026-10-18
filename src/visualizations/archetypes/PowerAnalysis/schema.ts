import { z } from 'zod';

const text = z.string().min(1);

const metric = {
  /** Baseline rate for a conversion metric; when present the standard deviation is √(p(1 - p)). */
  tasaBase: z.number().min(0.001).max(0.999).optional(),
  /** Standard deviation of a continuous metric. */
  desviacion: z.number().positive().optional(),
  variable: text,
  unidad: z.string().optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('potencia'),
      efecto: z.number(),
      n: z.number().int().min(2).max(200000),
      nMaximo: z.number().int().min(10).max(500000).optional(),
      alfa: z.number().min(0.001).max(0.2),
      colas: z.union([z.literal(1), z.literal(2)]).optional(),
      ...metric,
    })
    .strict(),
  z
    .object({
      modo: z.literal('efecto-minimo'),
      n: z.number().int().min(10).max(2000000),
      nMaximo: z.number().int().min(100).max(5000000).optional(),
      alfa: z.number().min(0.001).max(0.2),
      potencia: z.number().min(0.5).max(0.99),
      ...metric,
    })
    .strict(),
  z
    .object({
      modo: z.literal('duracion'),
      /** Minimum detectable effect in the units of the metric (absolute, not relative). */
      efecto: z.number().positive(),
      alfa: z.number().min(0.001).max(0.2),
      potencia: z.number().min(0.5).max(0.99),
      traficoDiario: z.number().int().positive(),
      asignacion: z.number().min(0.01).max(1),
      variantes: z.number().int().min(2).max(6).optional(),
      ...metric,
    })
    .strict(),
]);

export type PowerAnalysisConfig = z.infer<typeof parametersSchema>;
export type PowerConfig = Extract<PowerAnalysisConfig, { modo: 'potencia' }>;
export type MdeConfig = Extract<PowerAnalysisConfig, { modo: 'efecto-minimo' }>;
export type DurationConfig = Extract<PowerAnalysisConfig, { modo: 'duracion' }>;

/** Standard deviation of the metric from its configuration. */
export function metricSd(config: {
  tasaBase?: number | undefined;
  desviacion?: number | undefined;
}): number {
  if (config.tasaBase !== undefined) return Math.sqrt(config.tasaBase * (1 - config.tasaBase));
  return config.desviacion ?? 1;
}
