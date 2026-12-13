import { z } from 'zod';
import { STATE_MODEL_IDS } from '../../../lib/stochastic/particleFilter.ts';
import { SCENARIO_IDS } from './scenarios.ts';

const seed = z.number().int().nonnegative().optional();
const scenario = z.enum(SCENARIO_IDS).optional();
/** Number of observations T. */
const length = (min: number, max: number) => z.number().int().min(min).max(max).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('modelo'),
      escenario: scenario,
      pasos: length(10, 120),
      /** Whether the hidden states are drawn or only the observations. */
      mostrarEstados: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('forward-backward'),
      escenario: scenario,
      pasos: length(10, 120),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('viterbi'),
      escenario: scenario,
      pasos: length(8, 80),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('baum-welch'),
      escenario: scenario,
      pasos: length(50, 2000),
      iteraciones: z.number().int().min(5).max(200).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('particulas'),
      modeloEstado: z.enum(STATE_MODEL_IDS).optional(),
      particulas: z.number().int().min(10).max(2000).optional(),
      pasos: length(10, 100),
      /** Standard deviation of the process noise. */
      ruidoProceso: z.number().min(0.1).max(5).optional(),
      /** Standard deviation of the observation noise. */
      ruidoObservacion: z.number().min(0.1).max(5).optional(),
      remuestreo: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
]);

export type HMMVizConfig = z.infer<typeof parametersSchema>;
export type HMMMode = HMMVizConfig['modo'];
export type ModeConfig<M extends HMMMode> = Extract<HMMVizConfig, { modo: M }>;
