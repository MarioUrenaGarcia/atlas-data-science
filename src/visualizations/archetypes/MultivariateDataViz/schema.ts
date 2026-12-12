import { z } from 'zod';

export const MULTIVARIATE_DATA_MODES = [
  'medias',
  'mahalanobis',
  'hotelling',
  'pca',
  'sedimentacion',
  'cargas',
  'biplot',
  'svd',
] as const;

const vector = z.array(z.number().min(-20).max(20)).min(2).max(3);
const matrix = z
  .array(z.array(z.number().min(-200).max(200)).min(2).max(3))
  .min(2)
  .max(3);

export const parametersSchema = z
  .object({
    modo: z.enum(MULTIVARIATE_DATA_MODES),
    /** Sample size drawn from the population. */
    n: z.number().int().min(3).max(400).optional(),
    /** Population mean vector and covariance matrix (2 or 3 variables). */
    media: vector.optional(),
    covarianza: matrix.optional(),
    /** Names of the variables, shown on the axes and readouts. */
    nombres: z.array(z.string().min(1).max(30)).min(2).max(8).optional(),
    /** Draggable points of the Mahalanobis view. */
    puntos: z
      .array(z.tuple([z.number(), z.number()]))
      .min(1)
      .max(2)
      .optional(),
    /** In the Mahalanobis view, measure with the given mean and covariance instead of the sample estimates. */
    usarPoblacion: z.boolean().optional(),
    /** Hypothesized mean vector of the Hotelling test. */
    mu0: z.array(z.number()).length(2).optional(),
    /** Significance level of the Hotelling test. */
    alfa: z.number().min(0.001).max(0.5).optional(),
    /** Explicit observations (rows) for small worked examples; replaces the drawn sample. */
    datos: z.array(z.array(z.number()).min(2).max(8)).min(3).max(60).optional(),
    /**
     * Loadings of a factor model (one row per variable, one column per factor)
     * that generates the sample: covariance ΛΛᵀ plus the unique variances that
     * give each variable variance 1.
     */
    cargasModelo: z
      .array(z.array(z.number().min(-1).max(1)).min(1).max(3))
      .min(3)
      .max(8)
      .optional(),
    /** Principal components on the correlation matrix (standardized variables). */
    estandarizar: z.boolean().optional(),
    /** Components kept by the projection, or rank of the SVD reconstruction. */
    componentes: z.number().int().min(1).max(3).optional(),
    /** Target fraction of explained variance in the scree plot. */
    umbral: z.number().min(0.5).max(0.99).optional(),
    /** Pairs of variables whose correlation the biplot compares with its arrows. */
    pares: z
      .array(z.tuple([z.number().int().min(0).max(7), z.number().int().min(0).max(7)]))
      .min(1)
      .max(3)
      .optional(),
    contexto: z.string().min(1).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type MultivariateDataConfig = z.infer<typeof parametersSchema>;
