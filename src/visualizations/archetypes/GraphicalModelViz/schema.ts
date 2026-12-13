import { z } from 'zod';

const network = z.enum(['aspersor', 'diagnostico']);
const evidence = z.record(z.string(), z.union([z.literal(0), z.literal(1)]));
const field = z.enum(['cadena', 'ciclo']);

export const parametersSchema = z.discriminatedUnion('modo', [
  z.object({ modo: z.literal('factorizacion'), red: network }).strict(),
  z
    .object({
      modo: z.literal('red'),
      red: network,
      evidencias: z.array(evidence).min(1).max(6),
    })
    .strict(),
  z
    .object({
      modo: z.literal('dseparacion'),
      x: z.string(),
      y: z.string(),
      condiciones: z.array(z.array(z.string())).min(1).max(6),
    })
    .strict(),
  z
    .object({
      modo: z.literal('mrf'),
      grafo: field,
      acoplamiento: z.number().min(-2).max(2).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('crf'),
      palabras: z.array(z.string().min(1).max(10)).min(2).max(6),
      puntajes: z
        .array(z.tuple([z.number(), z.number()]))
        .min(2)
        .max(6),
      etiquetas: z.tuple([z.string(), z.string()]),
    })
    .strict(),
  z
    .object({
      modo: z.literal('propagacion'),
      grafo: field,
      acoplamiento: z.number().min(-2).max(2).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('eliminacion'),
      red: network,
      consulta: z.string(),
      evidencia: evidence,
      orden: z.array(z.string()).min(1).max(4),
    })
    .strict(),
]);

export type GraphicalModelConfig = z.infer<typeof parametersSchema>;
