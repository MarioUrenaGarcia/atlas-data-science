import { z } from 'zod';

export const MODES = [
  'ajuste',
  'curvas',
  'dardos',
  'descomposicion',
  'doble-descenso',
  'regularizacion',
  'perdidas',
  'riesgo-empirico',
  'sesgo-inductivo',
] as const;

export const TARGETS = ['seno', 'cuadratica', 'escalon', 'lineal'] as const;
export const MODELS = ['lineal', 'polinomio', 'vecinos', 'arbol'] as const;
export type ModelId = (typeof MODELS)[number];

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
    /** True function that generates the regression data. */
    objetivo: z.enum(TARGETS).optional(),
    /** Loss family in the perdidas mode and loss in the riesgo-empirico mode. */
    familia: z.enum(['regresion', 'clasificacion']).optional(),
    perdida: z.enum(['cuadratica', 'absoluta', 'huber']).optional(),
    /** Models compared in the sesgo-inductivo mode. */
    modelos: z.array(z.enum(MODELS)).min(1).max(4).optional(),
    /** Responses of the riesgo-empirico mode. */
    datos: z.array(z.number()).min(3).max(30).optional(),
    /** Initial tab of the modes that offer two views. */
    vista: z.enum(['curva', 'ajuste']).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type BiasVarianceConfig = z.infer<typeof parametersSchema>;
