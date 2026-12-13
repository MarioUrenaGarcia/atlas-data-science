import { z } from 'zod';

export const MAX_OBSERVATIONS = 60;

const positive = z.number().gt(0).max(1000);
const contexto = z.string().min(1).optional();

const observations = (item: z.ZodNumber) => item.array().min(1).max(MAX_OBSERVATIONS);

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('beta-binomial'),
      /** Prior Beta(a, b) on the defect rate. */
      a: positive,
      b: positive,
      /** Inspected parts in order: 1 defective, 0 good. */
      datos: observations(z.number().int().min(0).max(1)),
      contexto,
    })
    .strict(),
  z
    .object({
      modo: z.literal('normal-normal'),
      /** Prior N(mu0, tau0^2) on the true value. */
      mu0: z.number().min(-1000).max(1000),
      tau0: positive,
      /** Known standard deviation of each reading. */
      sigma: positive,
      datos: observations(z.number().min(-1000).max(1000)),
      unidad: z.string().min(1).max(8),
      contexto,
    })
    .strict(),
  z
    .object({
      modo: z.literal('gamma-poisson'),
      /** Prior Gamma(alpha, beta) with shape alpha and rate beta. */
      alpha: positive,
      beta: positive,
      /** Counts per period. */
      datos: observations(z.number().int().min(0).max(30)),
      contexto,
    })
    .strict(),
  z
    .object({
      modo: z.literal('dirichlet'),
      /** Dirichlet concentrations, one per category. */
      alphas: z.array(positive).min(2).max(4),
      categorias: z.array(z.string().min(1).max(4)).min(2).max(4),
      /** Category index of each observation, in order. */
      datos: observations(z.number().int().min(0).max(3)),
      contexto,
    })
    .strict()
    .superRefine((value, context) => {
      if (value.alphas.length !== value.categorias.length) {
        context.addIssue({
          code: 'custom',
          path: ['categorias'],
          message: 'una categoría por alfa',
        });
      }
      if (value.datos.some((d) => d >= value.alphas.length)) {
        context.addIssue({ code: 'custom', path: ['datos'], message: 'categoría fuera de rango' });
      }
    }),
  z
    .object({
      modo: z.literal('normal-gamma-inversa'),
      mu0: z.number().min(-1000).max(1000),
      kappa0: positive,
      alpha0: positive,
      beta0: positive,
      datos: observations(z.number().min(-1000).max(1000)),
      unidad: z.string().min(1).max(8),
      contexto,
    })
    .strict(),
  z
    .object({
      modo: z.literal('conjugados'),
      /**
       * Conjugate Beta(a, b) prior; the view compares it with a logit-normal
       * prior of the same logit mean and spread, which is not conjugate.
       */
      a: positive,
      b: positive,
      exitos: z.number().int().min(0).max(500),
      ensayos: z.number().int().min(1).max(500),
      contexto,
    })
    .strict()
    .refine((value) => value.exitos <= value.ensayos, {
      path: ['exitos'],
      message: 'más éxitos que ensayos',
    }),
]);

export type ConjugateLabConfig = z.infer<typeof parametersSchema>;
export type ConjugateMode = ConjugateLabConfig['modo'];
