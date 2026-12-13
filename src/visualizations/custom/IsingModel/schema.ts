import { z } from 'zod';

export const parametersSchema = z
  .object({
    tamano: z.number().int().min(16).max(128).optional(),
    temperatura: z.number().min(0.5).max(5).optional(),
    campo: z.number().min(-1).max(1).optional(),
    dinamica: z.enum(['metropolis', 'gibbs']).optional(),
    inicial: z.enum(['aleatorio', 'arriba']).optional(),
    barridos: z.number().int().min(50).max(5000).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type IsingConfig = z.infer<typeof parametersSchema>;
