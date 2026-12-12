import { z } from 'zod';
import { DISTRIBUTION_IDS } from '../../shared/distributionIds.ts';

const values = z.record(z.string(), z.number());

export const REGIONS = ['intervalo', 'izquierda', 'derecha', 'colas'] as const;
export type Region = (typeof REGIONS)[number];

/** A reference parameter computed from the main parameters. */
const link = z
  .object({
    de: z.array(z.string()).min(1),
    potencias: z.array(z.number()).optional(),
    factor: z.number().optional(),
    /** Main parameters that enter as (1 - value), such as 1 - p in sqrt(n p (1 - p)). */
    complementos: z.array(z.string()).optional(),
    /** Powers of the complements, one per entry; 1 when omitted. */
    potenciasComplemento: z.array(z.number()).optional(),
  })
  .strict();

/** A preset that loads parameter values and, optionally, a probability region. */
const preset = z
  .object({
    nombre: z.string().min(1).max(40),
    /** Context and the reason the shape looks the way it does. */
    descripcion: z.string().min(1).max(320),
    valores: values,
    region: z.enum(REGIONS).optional(),
    desde: z.number().optional(),
    hasta: z.number().optional(),
    /** Name of the horizontal axis with the unit of this story, such as "tiempo de espera (min)". */
    eje: z.string().min(1).max(60).optional(),
  })
  .strict();

export const parametersSchema = z
  .object({
    distribucion: z.enum(DISTRIBUTION_IDS),
    /** Initial values of the distribution parameters. */
    valores: values.optional(),
    /** Distribution parameters shown as fixed instead of adjustable. */
    fijos: z.array(z.string()).optional(),
    /** Initial view; 'familia' is the 3D view of discrete families. */
    vista: z.enum(['densidad', 'acumulada', 'familia']).optional(),
    /** Parameter swept in the 3D family view, when not the default shaping parameter. */
    barrido: z.string().min(1).optional(),
    /** Kind of probability region: a <= X <= b, X <= a, X >= a or both tails. */
    region: z.enum(REGIONS).optional(),
    /** Initial region bounds a and b. */
    desde: z.number().optional(),
    hasta: z.number().optional(),
    /** Initial cumulative probability for the quantile marker. */
    probabilidad: z.number().gt(0).lt(1).optional(),
    /** Whether the simulated sample histogram is enabled at start; samples are drawn only on demand. */
    muestras: z.boolean().optional(),
    dominio: z.tuple([z.number(), z.number()]).optional(),
    /** Custom slider ranges for examples in real units; they also apply to the reference curve. Use with dominio. */
    rangos: z.record(z.string(), z.tuple([z.number(), z.number()])).optional(),
    /** A second curve drawn for comparison, which can be switched on and off. */
    referencia: z
      .object({
        distribucion: z.enum(DISTRIBUTION_IDS),
        valores: values.optional(),
        /**
         * Reference parameters that follow the main ones, each as a product
         * factor * a^pa * b^pb ... of main parameters, such as λ = n p.
         */
        enlace: z.record(z.string(), link).optional(),
        etiqueta: z.string().min(1),
        visible: z.boolean().optional(),
      })
      .strict()
      .optional(),
    /** Up to six cases with real context that load with one click. */
    casos: z.array(preset).max(6).optional(),
    /** A worked example: context, question and the region whose probability answers it. */
    ejemplo: z
      .object({
        titulo: z.string().min(1).max(60),
        contexto: z.string().min(1).max(320),
        pregunta: z.string().min(1).max(240),
        valores: values,
        region: z.enum(REGIONS),
        desde: z.number(),
        hasta: z.number().optional(),
        /** Name of the horizontal axis with the unit of this story, such as "tiempo de espera (min)". */
        eje: z.string().min(1).max(60).optional(),
      })
      .strict()
      .optional(),
    semilla: z.number().int().nonnegative().optional(),
    /** Default name of the horizontal axis with the unit of this story, used until a case or the example brings its own, such as "tiempo de espera (min)". */
    eje: z.string().min(1).max(60).optional(),
  })
  .strict();

export type DistributionExplorerConfig = z.infer<typeof parametersSchema>;
export type ReferenceLink = z.infer<typeof link>;
export type ExplorerPreset = z.infer<typeof preset>;
