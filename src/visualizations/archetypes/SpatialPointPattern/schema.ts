import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
/** Expected number of points in the whole square window. */
const expected = z.number().min(10).max(600).optional();

export const INTENSITY_SHAPES = ['gradiente', 'foco', 'franjas'] as const;
export type IntensityShape = (typeof INTENSITY_SHAPES)[number];

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('poisson'),
      puntos: expected,
      celdas: z.number().int().min(2).max(8).optional(),
      semilla: seed,
    })
    .strict(),
  z.object({ modo: z.literal('patrones'), puntos: expected, semilla: seed }).strict(),
  z
    .object({
      modo: z.literal('intensidad'),
      forma: z.enum(INTENSITY_SHAPES).optional(),
      puntos: expected,
      /** Cells per side used to count the accepted points; 0 or absent hides the grid. */
      celdas: z.number().int().min(2).max(8).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('cox'),
      puntos: expected,
      /** Number of random intensity bumps per realization. */
      focos: z.number().int().min(1).max(10).optional(),
      realizaciones: z.number().int().min(20).max(400).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type SpatialPointConfig = z.infer<typeof parametersSchema>;
