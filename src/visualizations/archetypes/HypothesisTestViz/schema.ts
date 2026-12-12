import { z } from 'zod';

export const ALTERNATIVES = ['dos-colas', 'mayor', 'menor'] as const;

const tails = z.enum(ALTERNATIVES).optional();
const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('potencia'),
      efecto: z.number().min(-1.5).max(1.5).optional(),
      n: z.number().int().min(1).max(200).optional(),
      alfa: z.number().min(0.005).max(0.2).optional(),
      colas: tails,
      verdad: z.enum(['nula', 'alternativa']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('curva-potencia'),
      n: z.number().int().min(2).max(200).optional(),
      alfa: z.number().min(0.005).max(0.2).optional(),
      colas: tails,
    })
    .strict(),
  z
    .object({
      modo: z.literal('valor-p'),
      efecto: z.number().min(-1).max(1).optional(),
      n: z.number().int().min(1).max(200).optional(),
      colas: tails,
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('dualidad'),
      n: z.number().int().min(2).max(200).optional(),
      mu: z.number().optional(),
      sigma: z.number().positive().optional(),
      nivel: z.number().min(0.5).max(0.99).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('equivalencia'),
      diferencia: z.number().min(-3).max(3).optional(),
      margen: z.number().min(0.1).max(3).optional(),
      n: z.number().int().min(3).max(400).optional(),
      sigma: z.number().positive().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('efecto'),
      d: z.number().min(0).max(3).optional(),
      n: z.number().int().min(3).max(200).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('trinidad'),
      n: z.number().int().min(5).max(200).optional(),
      exitos: z.number().int().min(0).max(200).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('wilks'),
      n: z.number().int().min(1).max(200).optional(),
      lambda: z.number().min(0.2).max(10).optional(),
      grupos: z.number().int().min(1).max(5).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('neyman-pearson'),
      delta: z.number().min(0.05).max(2).optional(),
      n: z.number().int().min(1).max(100).optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('t'),
      prueba: z.enum(['una-muestra', 'dos-muestras', 'welch', 'pareada']).optional(),
      n1: z.number().int().min(3).max(100).optional(),
      n2: z.number().int().min(3).max(100).optional(),
      diferencia: z.number().min(-3).max(3).optional(),
      sigma1: z.number().min(0.5).max(5).optional(),
      sigma2: z.number().min(0.5).max(5).optional(),
      correlacion: z.number().min(0).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('conteos'),
      prueba: z.enum(['bondad', 'independencia', 'proporciones', 'fisher', 'mcnemar']),
      n: z.number().int().min(4).max(600).optional(),
      efecto: z.number().min(0).max(0.6).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('normalidad'),
      poblacion: z
        .enum(['normal', 'colas-pesadas', 'asimetrica', 'uniforme', 'bimodal'])
        .optional(),
      n: z.number().int().min(5).max(300).optional(),
      resaltar: z
        .enum([
          'shapiro-wilk',
          'kolmogorov-smirnov',
          'lilliefors',
          'anderson-darling',
          'jarque-bera',
        ])
        .optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('varianzas'),
      grupos: z.number().int().min(2).max(5).optional(),
      n: z.number().int().min(5).max(100).optional(),
      razon: z.number().min(1).max(4).optional(),
      poblacion: z.enum(['normal', 'colas-pesadas', 'asimetrica']).optional(),
      resaltar: z.enum(['f', 'levene', 'bartlett']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('replicacion'),
      escenario: z.enum(['p-hacking', 'senderos', 'replicacion']),
      resultados: z.number().int().min(1).max(10).optional(),
      nMaximo: z.number().int().min(10).max(200).optional(),
      parada: z.boolean().optional(),
      previa: z.number().min(0.05).max(0.9).optional(),
      efecto: z.number().min(0.1).max(1.5).optional(),
      n: z.number().int().min(5).max(200).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('practica'),
      d: z.number().min(0).max(0.5).optional(),
      relevante: z.number().min(0.05).max(1).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type HypothesisTestVizConfig = z.infer<typeof parametersSchema>;
