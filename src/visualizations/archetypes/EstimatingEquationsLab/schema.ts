import { z } from 'zod';

export const LOSSES = ['cuadratica', 'absoluta', 'huber', 'tukey'] as const;

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('m-estimador'),
      /** Clean data; the moving outlier is added on top of them. */
      datos: z.array(z.number()).min(3).max(30).optional(),
      perdida: z.enum(LOSSES).optional(),
      /** Tuning constant of the Huber or Tukey loss, in units of the robust scale. */
      k: z.number().positive().max(10).optional(),
      /** Final position of the outlier at the end of its sweep. */
      atipico: z.number().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('gmm'),
      lambda: z.number().positive().max(10).optional(),
      nMaximo: z.number().int().min(20).max(2000).optional(),
      /** Variance divided by the mean; 1 is Poisson, larger values overdisperse the counts. */
      dispersion: z.number().min(1).max(5).optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
]);

export type EstimatingEquationsLabConfig = z.infer<typeof parametersSchema>;
