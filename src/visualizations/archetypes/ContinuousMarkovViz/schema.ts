import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const states = z.array(z.string().min(1).max(14)).min(2).max(7);
/** Off-diagonal transition rates q_ij; the diagonal is ignored and recomputed. */
const rates = z.array(z.array(z.number().min(0)));
const horizon = z.number().min(1).max(2000).optional();

export const HOLDING_LAW_IDS = ['exponencial', 'constante', 'uniforme', 'gamma'] as const;
export type HoldingLawId = (typeof HOLDING_LAW_IDS)[number];

function checkSquare(matrix: number[][], size: number, path: string, ctx: z.RefinementCtx) {
  if (matrix.length !== size || matrix.some((row) => row.length !== size)) {
    ctx.addIssue({
      code: 'custom',
      path: [path],
      message: `la matriz debe ser de ${size} x ${size}`,
    });
  }
}

function checkIndex(index: number | undefined, size: number, path: string, ctx: z.RefinementCtx) {
  if (index !== undefined && index >= size) {
    ctx.addIssue({ code: 'custom', path: [path], message: 'el estado no existe' });
  }
}

const chain = {
  estados: states,
  tasas: rates,
  inicial: z.number().int().min(0).optional(),
  semilla: seed,
};

type ChainLike = { estados: string[]; tasas: number[][]; inicial?: number };

function checkChain(value: ChainLike, ctx: z.RefinementCtx) {
  checkSquare(value.tasas, value.estados.length, 'tasas', ctx);
  checkIndex(value.inicial, value.estados.length, 'inicial', ctx);
}

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({ modo: z.literal('trayectoria'), ...chain, horizonte: horizon })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('relojes'),
      ...chain,
      carreras: z.number().int().min(20).max(5000).optional(),
    })
    .strict()
    .superRefine(checkChain),
  z
    .object({ modo: z.literal('permanencia'), ...chain, horizonte: horizon })
    .strict()
    .superRefine(checkChain),
  z
    .object({ modo: z.literal('embebida'), ...chain, horizonte: horizon })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('kolmogorov'),
      ...chain,
      horizonte: horizon,
      corridas: z.number().int().min(20).max(3000).optional(),
    })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('nacimiento-muerte'),
      estados: states,
      /** Birth rates lambda_n, one per state (the last one is ignored). */
      nacimientos: z.array(z.number().min(0)).min(2).max(7),
      /** Death rates mu_n, one per state (the first one is ignored). */
      muertes: z.array(z.number().min(0)).min(2).max(7),
      inicial: z.number().int().min(0).optional(),
      horizonte: horizon,
      semilla: seed,
    })
    .strict()
    .superRefine((value, ctx) => {
      const size = value.estados.length;
      if (value.nacimientos.length !== size || value.muertes.length !== size) {
        ctx.addIssue({
          code: 'custom',
          path: ['nacimientos'],
          message: `se esperan ${size} tasas`,
        });
      }
      checkIndex(value.inicial, size, 'inicial', ctx);
    }),
  z
    .object({
      modo: z.literal('semi-markov'),
      estados: states,
      /** Transition matrix of the embedded jump chain (weights by row, zero diagonal). */
      saltos: rates,
      /** Holding time law of each state and its mean. */
      permanencias: z.array(
        z.object({ ley: z.enum(HOLDING_LAW_IDS), media: z.number().min(0.05).max(50) }).strict(),
      ),
      inicial: z.number().int().min(0).optional(),
      horizonte: horizon,
      semilla: seed,
    })
    .strict()
    .superRefine((value, ctx) => {
      checkSquare(value.saltos, value.estados.length, 'saltos', ctx);
      if (value.permanencias.length !== value.estados.length) {
        ctx.addIssue({ code: 'custom', path: ['permanencias'], message: 'una ley por estado' });
      }
      checkIndex(value.inicial, value.estados.length, 'inicial', ctx);
    }),
]);

export type ContinuousMarkovConfig = z.infer<typeof parametersSchema>;
export type ModeConfig<M extends ContinuousMarkovConfig['modo']> = Extract<
  ContinuousMarkovConfig,
  { modo: M }
>;
