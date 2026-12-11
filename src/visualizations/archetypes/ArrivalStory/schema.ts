import { z } from 'zod';

const preset = z
  .object({
    nombre: z.string().min(1).max(40),
    descripcion: z.string().min(1).max(320),
    tasa: z.number().gt(0).max(60),
  })
  .strict();

export const parametersSchema = z
  .object({
    /** espera: time between arrivals and its exponential density. */
    modo: z.literal('espera'),
    /** Arrivals per time unit, λ. */
    tasa: z.number().gt(0).max(60),
    /** Time unit shown on the axes, such as "min". */
    unidad: z.string().min(1).max(12).optional(),
    /** Name of the place on the shop sign. */
    lugar: z.string().min(1).max(24).optional(),
    /** Singular noun for whoever arrives ("cliente", "llamada"). */
    sujeto: z.string().min(1).max(20).optional(),
    /** Arrivals simulated before the animation ends. */
    llegadas: z.number().int().min(20).max(2000).optional(),
    casos: z.array(preset).max(6).optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict();

export type ArrivalStoryConfig = z.infer<typeof parametersSchema>;
export type ArrivalPreset = z.infer<typeof preset>;
