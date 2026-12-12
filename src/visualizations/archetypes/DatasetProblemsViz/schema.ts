import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();

export const RESAMPLE_METHODS = [
  'ninguno',
  'submuestreo',
  'sobremuestreo',
  'smote',
  'pesos',
] as const;
export const SPLIT_KINDS = ['particion', 'estratificada', 'grupos'] as const;
export const SHIFT_KINDS = ['covariables', 'etiquetas', 'concepto'] as const;
export const SHIFT_TYPE_KINDS = ['ninguno', 'covariables', 'etiquetas', 'concepto'] as const;

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('desbalance'),
      /** Share of the minority class. */
      proporcion: z.number().min(0.01).max(0.5).optional(),
      separacion: z.number().min(0.5).max(4).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('remuestreo'),
      metodo: z.enum(RESAMPLE_METHODS),
      proporcion: z.number().min(0.02).max(0.5).optional(),
      /** Weight of the minority class when the method is "pesos". */
      peso: z.number().min(1).max(30).optional(),
      vecinos: z.number().int().min(1).max(10).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('fuga'),
      conFuga: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('particion'),
      tipo: z.enum(SPLIT_KINDS),
      prueba: z.number().min(0.05).max(0.5).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cambio'),
      tipo: z.enum(SHIFT_KINDS),
      intensidad: z.number().min(0).max(3).optional(),
      corregir: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('tipos'),
      cambio: z.enum(SHIFT_TYPE_KINDS),
      intensidad: z.number().min(0).max(3).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('deteccion'),
      desplazamiento: z.number().min(0).max(2).optional(),
      escala: z.number().min(0.5).max(2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('sesgo'),
      fuerza: z.number().min(0).max(4).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type DatasetProblemsConfig = z.infer<typeof parametersSchema>;
export type ResampleMethod = (typeof RESAMPLE_METHODS)[number];
export type SplitKind = (typeof SPLIT_KINDS)[number];
export type ShiftKind = (typeof SHIFT_KINDS)[number];
export type ShiftTypeKind = (typeof SHIFT_TYPE_KINDS)[number];
