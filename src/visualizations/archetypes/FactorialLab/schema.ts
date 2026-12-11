import { z } from 'zod';

const text = z.string().min(1);

const factor = z
  .object({
    nombre: text,
    /** Names of the low and high levels (or of every level in interaction plots). */
    niveles: z.array(text).min(2).max(3),
  })
  .strict();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('interaccion'),
      factorA: factor,
      factorB: factor,
      /** Cell means, one row per level of A and one column per level of B. */
      medias: z.array(z.array(z.number()).min(2).max(3)).min(2).max(3),
      /** Adds a slider that scales the interaction part of the cell means. */
      ajustarInteraccion: z.boolean().optional(),
      variable: text,
      unidad: z.string().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('cubo'),
      factores: z.array(factor).length(3),
      /** Responses in standard order: A changes fastest, then B, then C. */
      respuestas: z.array(z.number()).length(8),
      variable: text,
      unidad: z.string().optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('fraccionado'),
      k: z.number().int().min(3).max(7),
      /** Generator sets offered, each like ["D=ABC"]; the first is shown initially. */
      generadores: z
        .array(
          z
            .array(z.string().regex(/^[A-H]=-?[A-H]+$/))
            .min(1)
            .max(4),
        )
        .min(1)
        .max(3),
      nombresFactores: z.array(text).min(3).max(7).optional(),
      /** True effects (half of the change from -1 to +1) of the model that generates the responses. */
      modelo: z.record(z.string().regex(/^[A-H]+$/), z.number()),
      media: z.number(),
      ruido: z.number().nonnegative().optional(),
      variable: text,
      unidad: z.string().optional(),
      semilla: z.number().int().nonnegative().optional(),
    })
    .strict(),
]);

export type FactorialLabConfig = z.infer<typeof parametersSchema>;
export type InteractionConfig = Extract<FactorialLabConfig, { modo: 'interaccion' }>;
export type CubeConfig = Extract<FactorialLabConfig, { modo: 'cubo' }>;
export type FractionConfig = Extract<FactorialLabConfig, { modo: 'fraccionado' }>;
