import { z } from 'zod';
import { OFFSPRING_IDS } from '../../../lib/stochastic/branching.ts';

const common = {
  ley: z.enum(OFFSPRING_IDS).optional(),
  /** Mean number of children m. */
  media: z.number().min(0.2).max(3).optional(),
  generaciones: z.number().int().min(3).max(40).optional(),
  semilla: z.number().int().nonnegative().optional(),
};

export const parametersSchema = z.discriminatedUnion('modo', [
  z.object({ modo: z.literal('arbol'), ...common }).strict(),
  z
    .object({
      modo: z.literal('extincion'),
      ...common,
      familias: z.number().int().min(50).max(5000).optional(),
    })
    .strict(),
]);

export type GaltonWatsonConfig = z.infer<typeof parametersSchema>;
