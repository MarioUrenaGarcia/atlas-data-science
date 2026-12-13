import { z } from 'zod';

const MAX_STATES = 8;

const states = z.array(z.string().min(1).max(14)).min(2).max(MAX_STATES);
/** Transition weights by row; each row is normalized to sum one. */
const weights = z.array(z.array(z.number().min(0)));
const seed = z.number().int().nonnegative().optional();

/** Alternative chains on the same states, offered in a selector. */
const alternatives = z
  .array(z.object({ nombre: z.string().min(1), matriz: weights }).strict())
  .min(1)
  .max(4)
  .optional();

const chainFields = {
  estados: states,
  matriz: weights,
  /** Name of the main chain when alternatives are offered. */
  nombre: z.string().min(1).optional(),
  cadenas: alternatives,
  /** Node layout of the state diagram: around a circle or along a line for birth and death chains. */
  disposicion: z.enum(['circulo', 'linea']).optional(),
  semilla: seed,
};

type ChainLike = { estados: string[]; matriz: number[][]; cadenas?: { matriz: number[][] }[] };

function checkSquare(
  matrix: number[][],
  size: number,
  path: (string | number)[],
  ctx: z.RefinementCtx,
) {
  if (matrix.length !== size || matrix.some((row) => row.length !== size)) {
    ctx.addIssue({ code: 'custom', path, message: `la matriz debe ser de ${size} x ${size}` });
    return;
  }
  matrix.forEach((row, index) => {
    if (row.reduce((total, entry) => total + entry, 0) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: [...path, index],
        message: 'cada renglón necesita al menos un peso positivo',
      });
    }
  });
}

function checkChain(value: ChainLike, ctx: z.RefinementCtx) {
  const size = value.estados.length;
  checkSquare(value.matriz, size, ['matriz'], ctx);
  value.cadenas?.forEach((chain, index) =>
    checkSquare(chain.matriz, size, ['cadenas', index, 'matriz'], ctx),
  );
}

function checkState(index: number | undefined, size: number, path: string, ctx: z.RefinementCtx) {
  if (index !== undefined && index >= size) {
    ctx.addIssue({ code: 'custom', path: [path], message: 'el estado no existe' });
  }
}

/** Second-order kernel: weights of X_{n+1} given (X_{n-1}, X_n), indexed [previous][current][next]. */
const kernel = z.array(z.array(z.array(z.number().min(0))));

function checkKernel(value: number[][][], size: number, ctx: z.RefinementCtx) {
  const ok =
    value.length === size &&
    value.every(
      (plane) =>
        plane.length === size &&
        plane.every((row) => row.length === size && row.some((entry) => entry > 0)),
    );
  if (!ok) {
    ctx.addIssue({
      code: 'custom',
      path: ['nucleo'],
      message: `el núcleo debe ser de ${size} x ${size} x ${size} con renglones positivos`,
    });
  }
}

const stateIndex = z.number().int().min(0).optional();
const distribution = z.array(z.number().min(0)).optional();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('memoria'),
      ...chainFields,
      nucleo: kernel,
      pasos: z.number().int().min(200).max(50000).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      checkKernel(value.nucleo, value.estados.length, ctx);
    }),
  z
    .object({
      modo: z.literal('potencias'),
      ...chainFields,
      m: z.number().int().min(1).max(20).optional(),
      n: z.number().int().min(1).max(20).optional(),
    })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('distribucion'),
      ...chainFields,
      inicial: distribution,
      pasos: z.number().int().min(3).max(100).optional(),
      caminantes: z.number().int().min(50).max(2000).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      if (value.inicial && value.inicial.length !== value.estados.length) {
        ctx.addIssue({ code: 'custom', path: ['inicial'], message: 'longitud incorrecta' });
      }
    }),
  z
    .object({ modo: z.literal('clases'), ...chainFields })
    .strict()
    .superRefine(checkChain),
  z
    .object({ modo: z.literal('alcance'), ...chainFields })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('periodo'),
      ...chainFields,
      estado: stateIndex,
      pasos: z.number().int().min(6).max(80).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      checkState(value.estado, value.estados.length, 'estado', ctx);
    }),
  z
    .object({
      modo: z.literal('recurrencia'),
      ...chainFields,
      inicial: stateIndex,
      pasos: z.number().int().min(50).max(5000).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      checkState(value.inicial, value.estados.length, 'inicial', ctx);
    }),
  z
    .object({
      modo: z.literal('reflejada'),
      p: z.number().min(0.2).max(0.8).optional(),
      pasos: z.number().int().min(1000).max(200000).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('absorcion'),
      ...chainFields,
      vista: z.enum(['masa', 'probabilidades', 'tiempos', 'fundamental']),
      inicial: stateIndex,
      corridas: z.number().int().min(20).max(5000).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      checkState(value.inicial, value.estados.length, 'inicial', ctx);
    }),
  z
    .object({
      modo: z.literal('ergodico'),
      ...chainFields,
      /** Value f(i) of each state; the time average of f(X_n) is tracked. */
      valores: z.array(z.number()),
      /** Name of the quantity f, such as "costo diario". */
      magnitud: z.string().min(1).max(40).optional(),
      trayectorias: z.number().int().min(1).max(8).optional(),
      pasos: z.number().int().min(100).max(20000).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      if (value.valores.length !== value.estados.length) {
        ctx.addIssue({ code: 'custom', path: ['valores'], message: 'longitud incorrecta' });
      }
    }),
  z
    .object({
      modo: z.literal('convergencia'),
      ...chainFields,
      pasos: z.number().int().min(5).max(200).optional(),
    })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('mezcla'),
      /** "matriz" uses the given chain; "ciclo" is the lazy walk on a cycle of adjustable size. */
      cadena: z.enum(['matriz', 'ciclo']),
      estados: states.optional(),
      matriz: weights.optional(),
      nombre: z.string().min(1).optional(),
      cadenas: alternatives,
      tamano: z.number().int().min(3).max(40).optional(),
      pasos: z.number().int().min(10).max(2000).optional(),
      semilla: seed,
    })
    .strict()
    .superRefine((value, ctx) => {
      if (value.cadena === 'matriz') {
        if (!value.estados || !value.matriz) {
          ctx.addIssue({ code: 'custom', path: ['matriz'], message: 'falta la cadena' });
          return;
        }
        checkChain({ estados: value.estados, matriz: value.matriz, cadenas: value.cadenas }, ctx);
      }
    }),
  z
    .object({
      modo: z.literal('reversibilidad'),
      ...chainFields,
      pasos: z.number().int().min(500).max(100000).optional(),
    })
    .strict()
    .superRefine(checkChain),
  z
    .object({
      modo: z.literal('acoplamiento'),
      ...chainFields,
      x: stateIndex,
      y: stateIndex,
      corridas: z.number().int().min(20).max(3000).optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
      checkChain(value, ctx);
      checkState(value.x, value.estados.length, 'x', ctx);
      checkState(value.y, value.estados.length, 'y', ctx);
    }),
  z
    .object({
      modo: z.literal('orden-superior'),
      estados: z.array(z.string().min(1).max(10)).min(2).max(3),
      nucleo: kernel,
      pasos: z.number().int().min(200).max(50000).optional(),
      semilla: seed,
    })
    .strict()
    .superRefine((value, ctx) => checkKernel(value.nucleo, value.estados.length, ctx)),
]);

export type MarkovAnalysisConfig = z.infer<typeof parametersSchema>;
export type ModeConfig<M extends MarkovAnalysisConfig['modo']> = Extract<
  MarkovAnalysisConfig,
  { modo: M }
>;
