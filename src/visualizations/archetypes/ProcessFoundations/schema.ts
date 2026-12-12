import { z } from 'zod';
import {
  FD_PROCESS_IDS,
  INCREMENT_PROCESS_IDS,
  STATIONARITY_PROCESS_IDS,
  TOY_PROCESS_IDS,
} from '../../../lib/stochastic/examples.ts';
import { STOPPING_RULE_IDS } from '../../../lib/stochastic/foundations.ts';
import { KERNEL_IDS } from '../../../lib/stochastic/gaussianProcess.ts';

export const FILTRATION_EVENT_IDS = [
  'primer-sol',
  'regreso-al-cero',
  'tercer-sol',
  'toca-el-dos',
  'tres-soles',
] as const;

export type FiltrationEventId = (typeof FILTRATION_EVENT_IDS)[number];

const seed = z.number().int().nonnegative().optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('familia'),
      proceso: z.enum(TOY_PROCESS_IDS).optional(),
      /** Time of the vertical cut, as a fraction of the horizon. */
      corte: z.number().min(0).max(1).optional(),
      realizaciones: z.number().int().min(5).max(400).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('galeria'),
      procesos: z.array(z.enum(TOY_PROCESS_IDS)).min(1).max(4).optional(),
      trayectorias: z.number().int().min(1).max(12).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('realizacion'),
      pasos: z.number().int().min(3).max(40).optional(),
      realizaciones: z.number().int().min(1).max(300).optional(),
      p: z.number().min(0.05).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('finito-dimensional'),
      procesos: z.array(z.enum(FD_PROCESS_IDS)).min(1).max(2).optional(),
      s: z.number().min(0.05).max(1).optional(),
      t: z.number().min(0.05).max(1).optional(),
      realizaciones: z.number().int().min(10).max(600).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('filtracion'),
      evento: z.enum(FILTRATION_EVENT_IDS).optional(),
      /** Outcome omega, as its sequence of S (heads) and A (tails). */
      resultado: z
        .string()
        .regex(/^[SA]{4}$/)
        .optional(),
    })
    .strict(),
  z
    .object({
      modo: z.literal('tiempo-de-paro'),
      regla: z.enum(STOPPING_RULE_IDS).optional(),
      pasos: z.number().int().min(6).max(12).optional(),
      nivel: z.number().int().min(1).max(5).optional(),
      contraejemplo: z.boolean().optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('estacionariedad'),
      proceso: z.enum(STATIONARITY_PROCESS_IDS).optional(),
      trayectorias: z.number().int().min(20).max(500).optional(),
      pasos: z.number().int().min(20).max(80).optional(),
      s: z.number().int().min(0).max(80).optional(),
      t: z.number().int().min(0).max(80).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('incrementos'),
      proceso: z.enum(INCREMENT_PROCESS_IDS).optional(),
      inicio1: z.number().min(0).max(1.8).optional(),
      inicio2: z.number().min(0).max(1.8).optional(),
      largo: z.number().min(0.1).max(1).optional(),
      realizaciones: z.number().int().min(10).max(600).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('gaussiano'),
      nucleo: z.enum(KERNEL_IDS).optional(),
      escala: z.number().min(0.05).max(2).optional(),
      muestras: z.number().int().min(1).max(30).optional(),
      s: z.number().min(0).max(1).optional(),
      t: z.number().min(0).max(1).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type ProcessFoundationsConfig = z.infer<typeof parametersSchema>;
