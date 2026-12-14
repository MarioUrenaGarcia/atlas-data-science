import { z } from 'zod';

export const POSTERIOR_MODES = [
  'paradigmas',
  'prior',
  'verosimilitud',
  'posterior',
  'evidencia',
  'secuencial',
] as const;

export const MAX_TRIALS = 500;
export const MAX_SEQUENCE = 60;

const shape = z.number().min(0.5).max(200);

export const parametersSchema = z
  .object({
    modo: z.enum(POSTERIOR_MODES),
    /** Only the beta-binomial model is drawn; the field names the model in the frontmatter. */
    modelo: z.literal('beta-binomial'),
    a: shape,
    b: shape,
    exitos: z.number().int().min(0).max(MAX_TRIALS).optional(),
    ensayos: z.number().int().min(0).max(MAX_TRIALS).optional(),
    /** Ordered 0/1 observations for the sequential mode. */
    secuencia: z
      .array(z.union([z.literal(0), z.literal(1)]))
      .min(1)
      .max(MAX_SEQUENCE)
      .optional(),
    /** Threshold u for the readout P(p > u). */
    umbral: z.number().gt(0).lt(1).optional(),
    /** Prior mode: also draws the posterior under a uniform prior. */
    comparar: z.boolean().optional(),
    /** Likelihood mode: initial position of the marker on p. */
    marcador: z.number().gt(0).lt(1).optional(),
    contexto: z.string().min(1).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.modo === 'secuencial') {
      if (!value.secuencia) {
        context.addIssue({ code: 'custom', path: ['secuencia'], message: 'falta la secuencia' });
      }
      return;
    }
    if (value.exitos === undefined || value.ensayos === undefined) {
      context.addIssue({ code: 'custom', path: ['exitos'], message: 'faltan exitos y ensayos' });
    } else if (value.exitos > value.ensayos) {
      context.addIssue({ code: 'custom', path: ['exitos'], message: 'más éxitos que ensayos' });
    }
  });

export type PosteriorExplorerConfig = z.infer<typeof parametersSchema>;
