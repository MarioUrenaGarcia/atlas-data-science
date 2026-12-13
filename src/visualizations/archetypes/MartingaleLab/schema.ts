import { z } from 'zod';
import { BOUNDED_GAME_IDS, FAIR_GAME_IDS } from '../../../lib/stochastic/martingales.ts';

const seed = z.number().int().nonnegative().optional();
const paths = (max: number) => z.number().int().min(1).max(max).optional();
const steps = (min: number, max: number) => z.number().int().min(min).max(max).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('juego-justo'),
      juego: z.enum(FAIR_GAME_IDS).optional(),
      /** Initial fortune M_0. */
      inicial: z.number().min(-50).max(100).optional(),
      trayectorias: paths(400),
      pasos: steps(10, 400),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('sub-super'),
      /** Probability that each step goes up. */
      p: z.number().min(0.3).max(0.7).optional(),
      trayectorias: paths(400),
      pasos: steps(10, 400),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('doob'),
      fuente: z.enum(['baraja', 'volados']),
      /** Red cards in a deck of 52. */
      rojas: z.number().int().min(1).max(51).optional(),
      /** Number of tosses N. */
      volados: z.number().int().min(5).max(200).optional(),
      /** Head probability of each toss. */
      p: z.number().min(0.05).max(0.95).optional(),
      trayectorias: paths(200),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('paro-opcional'),
      regla: z.enum(['tiempo-fijo', 'barreras', 'ganar-uno']),
      /** Upper barrier a > 0. */
      a: z.number().int().min(1).max(30).optional(),
      /** Lower barrier -b < 0. */
      b: z.number().int().min(1).max(30).optional(),
      /** Fixed stopping time. */
      tiempo: z.number().int().min(1).max(400).optional(),
      horizonte: steps(20, 2000),
      trayectorias: paths(400),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('maximal'),
      desigualdad: z.enum(['maximal', 'l2']).optional(),
      /** Level lambda of the maximal inequality. */
      lambda: z.number().int().min(1).max(60).optional(),
      pasos: steps(10, 1000),
      trayectorias: paths(400),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('polya'),
      rojas: z.number().int().min(1).max(20).optional(),
      azules: z.number().int().min(1).max(20).optional(),
      extracciones: steps(10, 2000),
      urnas: paths(400),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('azuma'),
      juego: z.enum(BOUNDED_GAME_IDS).optional(),
      /** Threshold t of the tail probability. */
      t: z.number().min(1).max(60).optional(),
      pasos: steps(10, 1000),
      trayectorias: paths(1000),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('doblar'),
      capital: z.number().int().min(10).max(5000).optional(),
      apuestaBase: z.number().int().min(1).max(50).optional(),
      /** Table limit; 0 means no limit. */
      limite: z.number().int().min(0).max(5000).optional(),
      p: z.number().min(0.3).max(0.6).optional(),
      rondas: steps(10, 2000),
      jugadores: paths(400),
      semilla: seed,
    })
    .strict(),
]);

export type MartingaleLabConfig = z.infer<typeof parametersSchema>;
export type MartingaleMode = MartingaleLabConfig['modo'];
export type ModeConfig<M extends MartingaleMode> = Extract<MartingaleLabConfig, { modo: M }>;
