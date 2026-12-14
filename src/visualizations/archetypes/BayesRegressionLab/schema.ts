import { z } from 'zod';

const point = z.tuple([z.number().min(-1e4).max(1e4), z.number().min(-1e4).max(1e4)]);

export const parametersSchema = z
  .object({
    modo: z.enum(['lineal', 'logistica']),
    /** Points (x, y) in the order they arrive; in the logistic mode y is 0 or 1. */
    datos: z.array(point).min(2).max(80),
    /** Standard deviation of the normal prior on intercept and slope. */
    escalaPrior: z.number().gt(0).max(1000),
    /** Known noise standard deviation in the linear mode. */
    sigma: z.number().gt(0).max(1000).optional(),
    ejeX: z.string().min(1).max(60),
    ejeY: z.string().min(1).max(60),
    semilla: z.number().int().min(0).optional(),
    contexto: z.string().min(1).optional(),
  })
  .strict()
  .refine((v) => v.modo !== 'lineal' || v.sigma !== undefined, {
    path: ['sigma'],
    message: 'la regresión lineal necesita sigma',
  })
  .refine((v) => v.modo !== 'logistica' || v.datos.every(([, y]) => y === 0 || y === 1), {
    path: ['datos'],
    message: 'en la regresión logística y vale 0 o 1',
  });

export type BayesRegressionConfig = z.infer<typeof parametersSchema>;
