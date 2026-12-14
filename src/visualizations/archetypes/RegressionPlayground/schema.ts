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
  'plano',
  'superficie',
  'proyeccion',
  'sombrero',
  'gauss-markov',
  'r2-ajustada',
  'prueba-f',
  'dummy',
  'trampa-dummy',
  'interaccion',
  'polinomial',
  'splines',
  'transformaciones',
  'multicolinealidad',
  'vif',
  'heterocedasticidad',
  'breusch-pagan',
  'white',
  'errores-robustos',
  'autocorrelacion',
  'durbin-watson',
  'normalidad',
  'diagnostico',
  'apalancamiento',
  'cook',
  'dffits-dfbetas',
  'estudentizados',
  'ponderados',
  'generalizados',
  'variable-omitida',
  'error-de-medicion',
  'seleccion-por-pasos',
  'mejor-subconjunto',
  'aic',
  'bic',
  'cp',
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
    nombres: z.object({ x: z.string().min(1), y: z.string().min(1), x2: z.string().min(1).optional() }).strict().optional(),
    /** Assumption that the simulated data break, in the supuestos mode. */
    violacion: z.enum(VIOLATIONS).optional(),
    /** Hypothesis of the prueba-f mode: all slopes, or two of them given the first. */
    prueba: z.enum(['global', 'parcial']).optional(),
    /** Transformation shown first in the transformaciones mode. */
    transformacion: z.enum(['ninguna', 'log-y', 'log-x', 'log-log']).optional(),
    /** Shape of the error spread first shown in the heteroscedasticity modes. */
    forma: z.enum(['constante', 'creciente', 'en-u']).optional(),
    /** Error distribution first shown in the normality mode. */
    errores: z.enum(['normal', 'colas-pesadas', 'asimetrica', 'uniforme']).optional(),
    /** Problem first planted in the diagnostic panels. */
    problema: z.enum(['ninguno', 'curvatura', 'heterocedasticidad', 'colas-pesadas', 'atipico']).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type RegressionConfig = z.infer<typeof parametersSchema>;
export type Violation = (typeof VIOLATIONS)[number];
