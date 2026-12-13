import { z } from 'zod';

export const parametersSchema = z
  .object({
    pasos: z.number().int().min(4).max(200).optional(),
    nivel: z.number().int().min(1).max(20).optional(),
    caminatas: z.number().int().min(1).max(3000).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict()
  .refine((value) => (value.nivel ?? 3) <= (value.pasos ?? 20), {
    message: 'el nivel no puede superar el número de pasos',
    path: ['nivel'],
  });

export type ReflectionPrincipleConfig = z.infer<typeof parametersSchema>;
