import { z } from 'zod';

export const PROCEDURES = [
  'ninguno',
  'bonferroni',
  'sidak',
  'holm',
  'hochberg',
  'benjamini-hochberg',
  'benjamini-yekutieli',
] as const;

export const SIMULTANEOUS_METHODS = [
  'sin-ajuste',
  'bonferroni',
  'tukey',
  'scheffe',
  'dunnett',
] as const;

const seed = z.number().int().nonnegative().optional();
const alpha = z.number().min(0.01).max(0.2).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('cuadricula'),
      pruebas: z.number().int().min(2).max(100).optional(),
      nulas: z.number().min(0).max(1).optional(),
      efecto: z.number().min(0).max(5).optional(),
      alfa: alpha,
      procedimiento: z.enum(PROCEDURES).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ordenados'),
      pruebas: z.number().int().min(4).max(60).optional(),
      nulas: z.number().min(0).max(1).optional(),
      efecto: z.number().min(0).max(5).optional(),
      alfa: alpha,
      procedimiento: z.enum(PROCEDURES).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('qvalores'),
      pruebas: z.number().int().min(100).max(2000).optional(),
      nulas: z.number().min(0).max(1).optional(),
      efecto: z.number().min(0).max(5).optional(),
      alfa: alpha,
      lambda: z.number().min(0.1).max(0.9).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('simultaneos'),
      grupos: z.number().int().min(3).max(7).optional(),
      n: z.number().int().min(3).max(60).optional(),
      diferencia: z.number().min(0).max(3).optional(),
      alfa: alpha,
      metodo: z.enum(SIMULTANEOUS_METHODS).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type MultipleTestingGridConfig = z.infer<typeof parametersSchema>;
