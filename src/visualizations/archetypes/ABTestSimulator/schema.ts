import { z } from 'zod';

const text = z.string().min(1);
const common = {
  semilla: z.number().int().nonnegative().optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('ab'),
      tasaA: z.number().min(0.001).max(0.99),
      /** Relative lift of B over A, for example 0.1 for +10 %. */
      efectoRelativo: z.number().min(-0.9).max(3),
      visitasDiarias: z.number().int().min(10).max(1000000),
      dias: z.number().int().min(2).max(60),
      metrica: text,
      variantes: z.tuple([text, text]).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('metricas'),
      usuariosPorVariante: z.number().int().min(100).max(10000000),
      metricas: z
        .array(
          z
            .object({
              nombre: text,
              tipo: z.enum(['principal', 'resguardo']),
              tasaBase: z.number().min(0.0001).max(0.999),
              efectoRelativo: z.number().min(-0.9).max(3),
              /** Largest tolerated relative deterioration for guardrails, as a positive number. */
              tolerancia: z.number().min(0).max(1).optional(),
              /** True when an increase is bad, such as error or cancellation rates. */
              menorEsMejor: z.boolean().optional(),
            })
            .strict(),
        )
        .min(2)
        .max(6),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('espiar'),
      experimentos: z.number().int().min(10).max(500),
      revisiones: z.number().int().min(1).max(60),
      usuariosPorRevision: z.number().int().min(10).max(100000),
      tasa: z.number().min(0.001).max(0.99),
      efectoRelativo: z.number().min(-0.9).max(3).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('secuencial'),
      frontera: z.enum(['pocock', 'obrien-fleming', 'ninguna']),
      revisiones: z.union([
        z.literal(2),
        z.literal(3),
        z.literal(4),
        z.literal(5),
        z.literal(6),
        z.literal(8),
        z.literal(10),
      ]),
      experimentos: z.number().int().min(10).max(500),
      usuariosPorRevision: z.number().int().min(10).max(100000),
      tasa: z.number().min(0.001).max(0.99),
      efectoRelativo: z.number().min(-0.9).max(3),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('sprt'),
      tasaNula: z.number().min(0.001).max(0.99),
      tasaAlternativa: z.number().min(0.001).max(0.99),
      tasaReal: z.number().min(0.001).max(0.99),
      alfa: z.number().min(0.001).max(0.2),
      beta: z.number().min(0.01).max(0.5),
      experimentos: z.number().int().min(5).max(300),
      maximo: z.number().int().min(50).max(100000),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('aa'),
      experimentos: z.number().int().min(20).max(3000),
      usuariosPorVariante: z.number().int().min(50).max(1000000),
      tasa: z.number().min(0.001).max(0.99),
      /** Bug that makes users in B sticky: they are counted again, so observations are not independent. */
      duplicados: z.number().min(0).max(5).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('srm'),
      visitasDiarias: z.number().int().min(100).max(1000000),
      dias: z.number().int().min(2).max(60),
      /** Share of the users assigned to B that are lost, for example by a redirect that fails. */
      perdida: z.number().min(0).max(0.5),
      /** How much more likely the lost users are to be low-engagement users (0: lost at random). */
      selectividad: z.number().min(0).max(1).optional(),
      tasa: z.number().min(0.001).max(0.99),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cuped'),
      usuariosPorVariante: z.number().int().min(20).max(20000),
      efecto: z.number(),
      /** Correlation between the pre-experiment metric and the outcome. */
      correlacion: z.number().min(0).max(0.99),
      media: z.number(),
      desviacion: z.number().positive(),
      metrica: text,
      unidad: z.string().optional(),
      repeticiones: z.number().int().min(1).max(2000).optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('novedad'),
      tipo: z.enum(['novedad', 'primacia']),
      efectoFinal: z.number(),
      efectoInicial: z.number(),
      /** e-folding time in days: the transient part falls to 1/e, about 37 %, every vidaMedia days. */
      vidaMedia: z.number().positive(),
      dias: z.number().int().min(5).max(90),
      ruido: z.number().nonnegative(),
      metrica: text,
      unidad: z.string().optional(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('interferencia'),
      diseno: z.enum(['individual', 'conglomerados']),
      usuarios: z.number().int().min(40).max(300),
      comunidades: z.number().int().min(2).max(12),
      efecto: z.number(),
      /** Share of a treated neighbor's effect that spills over to a user. */
      derrame: z.number().min(0).max(1),
      ruido: z.number().nonnegative(),
      repeticiones: z.number().int().min(1).max(1000).optional(),
      metrica: text,
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('multivariante'),
      factores: z.tuple([
        z.object({ nombre: text, niveles: z.tuple([text, text]) }).strict(),
        z.object({ nombre: text, niveles: z.tuple([text, text]) }).strict(),
      ]),
      /** True conversion rates of the four combinations: [[A0B0, A0B1], [A1B0, A1B1]]. */
      tasas: z.tuple([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number()])]),
      usuariosPorCelda: z.number().int().min(100).max(1000000),
      metrica: text,
      ...common,
    })
    .strict(),
]);

export type ABTestConfig = z.infer<typeof parametersSchema>;
export type AbConfig = Extract<ABTestConfig, { modo: 'ab' }>;
export type MetricsConfig = Extract<ABTestConfig, { modo: 'metricas' }>;
export type PeekingConfig = Extract<ABTestConfig, { modo: 'espiar' }>;
export type SequentialConfig = Extract<ABTestConfig, { modo: 'secuencial' }>;
export type SprtConfig = Extract<ABTestConfig, { modo: 'sprt' }>;
export type AaConfig = Extract<ABTestConfig, { modo: 'aa' }>;
export type SrmConfig = Extract<ABTestConfig, { modo: 'srm' }>;
export type CupedConfig = Extract<ABTestConfig, { modo: 'cuped' }>;
export type NoveltyConfig = Extract<ABTestConfig, { modo: 'novedad' }>;
export type InterferenceConfig = Extract<ABTestConfig, { modo: 'interferencia' }>;
export type MultivariateConfig = Extract<ABTestConfig, { modo: 'multivariante' }>;
