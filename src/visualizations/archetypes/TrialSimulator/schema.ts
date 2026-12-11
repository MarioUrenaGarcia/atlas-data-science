import { z } from 'zod';

const text = z.string().min(1);
const common = {
  variable: text,
  unidad: z.string().optional(),
  repeticiones: z.number().int().min(1).max(2000).optional(),
  semilla: z.number().int().nonnegative().optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('observacional'),
      diseno: z.enum(['observacional', 'experimental']),
      n: z.number().int().min(20).max(2000),
      efecto: z.number(),
      confusor: z
        .object({ nombre: text, efectoRespuesta: z.number(), efectoTratamiento: z.number() })
        .strict(),
      ruido: z.number().positive(),
      base: z.number(),
      tratamiento: text,
      control: text,
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cegamiento'),
      cegamiento: z.enum(['abierto', 'simple', 'doble']),
      control: z.enum(['placebo', 'ninguno']),
      porBrazo: z.number().int().min(5).max(500),
      efecto: z.number(),
      placebo: z.number(),
      expectativa: z.number(),
      evaluador: z.number(),
      ruido: z.number().positive(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('medidas-repetidas'),
      diseno: z.enum(['repetidas', 'independientes']),
      sujetos: z.number().int().min(4).max(60),
      condiciones: z.array(text).min(2).max(5),
      medias: z.array(z.number()).min(2).max(5),
      entreSujetos: z.number().nonnegative(),
      dentro: z.number().positive(),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cruzado'),
      porSecuencia: z.number().int().min(3).max(60),
      efecto: z.number(),
      efectoPeriodo: z.number(),
      arrastre: z.number(),
      entreSujetos: z.number().nonnegative(),
      dentro: z.number().positive(),
      base: z.number(),
      tratamientos: z.tuple([text, text]),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('unidades'),
      unidadesPorBrazo: z.number().int().min(2).max(12),
      observacionesPorUnidad: z.number().int().min(2).max(40),
      efecto: z.number(),
      sdUnidad: z.number().nonnegative(),
      sdObservacion: z.number().positive(),
      base: z.number(),
      nombreUnidad: text,
      nombreObservacion: text,
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('anidado'),
      grupos: z.number().int().min(2).max(8),
      subgrupos: z.number().int().min(2).max(6),
      replicas: z.number().int().min(2).max(8),
      sdGrupo: z.number().nonnegative(),
      sdSubgrupo: z.number().nonnegative(),
      sdError: z.number().positive(),
      base: z.number(),
      nombres: z.tuple([text, text, text]),
      ...common,
    })
    .strict(),
  z
    .object({
      modo: z.literal('control'),
      porBrazo: z.number().int().min(5).max(200),
      efecto: z.number(),
      tendencia: z.number(),
      ruido: z.number().positive(),
      base: z.number(),
      momentos: z.tuple([text, text]),
      ...common,
    })
    .strict(),
]);

export type TrialSimulatorConfig = z.infer<typeof parametersSchema>;
export type ObservationalConfig = Extract<TrialSimulatorConfig, { modo: 'observacional' }>;
export type BlindingConfig = Extract<TrialSimulatorConfig, { modo: 'cegamiento' }>;
export type RepeatedConfig = Extract<TrialSimulatorConfig, { modo: 'medidas-repetidas' }>;
export type CrossoverConfig = Extract<TrialSimulatorConfig, { modo: 'cruzado' }>;
export type UnitsConfig = Extract<TrialSimulatorConfig, { modo: 'unidades' }>;
export type NestedConfig = Extract<TrialSimulatorConfig, { modo: 'anidado' }>;
export type ControlConfig = Extract<TrialSimulatorConfig, { modo: 'control' }>;
