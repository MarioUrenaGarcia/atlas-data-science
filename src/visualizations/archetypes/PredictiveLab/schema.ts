import { z } from 'zod';

const positive = z.number().gt(0).max(2000);
const common = {
  semilla: z.number().int().min(0).optional(),
  contexto: z.string().min(1).optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('posterior'),
      /** Posterior Beta(a, b) of the success probability. */
      a: positive,
      b: positive,
      /** Future trials whose number of successes is predicted. */
      futuros: z.number().int().min(1).max(60),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('previa'),
      /** Standard deviation of the normal prior on the log-odds. */
      escala: z.number().gt(0).max(20),
      ensayos: z.number().int().min(1).max(60),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('chequeo'),
      /** Observed counts, checked against a Poisson model with a Gamma(alpha, beta) prior. */
      datos: z.array(z.number().int().min(0).max(60)).min(5).max(80),
      alpha: positive,
      beta: positive,
      /** Test statistic computed on observed and replicated data. */
      estadistico: z.enum(['ceros', 'maximo', 'varianza']),
      ...common,
    })
    .strict(),
]);

export type PredictiveLabConfig = z.infer<typeof parametersSchema>;
