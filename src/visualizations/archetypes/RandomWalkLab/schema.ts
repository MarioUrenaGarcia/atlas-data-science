import { z } from 'zod';

export const WALK_GRAPH_IDS = ['camino', 'estrella', 'ciclo', 'red-social'] as const;
export type WalkGraphId = (typeof WALK_GRAPH_IDS)[number];

const seed = z.number().int().nonnegative().optional();
const probability = z.number().min(0.05).max(0.95).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('particula'),
      p: probability,
      pasos: z.number().int().min(4).max(200).optional(),
      caminantes: z.number().int().min(20).max(2000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('sesgo'),
      p: probability,
      pasos: z.number().int().min(20).max(500).optional(),
      trayectorias: z.number().int().min(5).max(300).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('recurrencia'),
      pasos: z.number().int().min(50).max(4000).optional(),
      caminantes: z.number().int().min(50).max(1000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('arcoseno'),
      /** Number of steps, an even number. */
      pasos: z.number().int().min(10).max(1000).multipleOf(2).optional(),
      caminatas: z.number().int().min(50).max(5000).optional(),
      estadistico: z.enum(['tiempo-positivo', 'ultimo-cero']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('primera-llegada'),
      nivel: z.number().int().min(1).max(10).optional(),
      p: probability,
      horizonte: z.number().int().min(20).max(1000).optional(),
      caminantes: z.number().int().min(50).max(3000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ruina'),
      capital: z.number().int().min(1).max(29).optional(),
      meta: z.number().int().min(2).max(30).optional(),
      p: probability,
      jugadores: z.number().int().min(20).max(2000).optional(),
      semilla: seed,
    })
    .strict()
    .refine((value) => (value.capital ?? 5) < (value.meta ?? 10), {
      message: 'el capital inicial debe ser menor que la meta',
      path: ['capital'],
    }),
  z
    .object({
      modo: z.literal('dimensiones'),
      dimension: z.union([z.literal(2), z.literal(3)]).optional(),
      pasos: z.number().int().min(100).max(20000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('grafo'),
      grafo: z.enum(WALK_GRAPH_IDS).optional(),
      inicial: z.number().int().min(0).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type RandomWalkLabConfig = z.infer<typeof parametersSchema>;
