import { z } from 'zod';

export const parametersSchema = z
  .object({
    paginas: z.array(z.string().min(1).max(12)).min(3).max(9),
    /** Outgoing links of each page, as indices of the target pages. */
    enlaces: z.array(z.array(z.number().int().min(0))),
    amortiguamiento: z.number().min(0).max(1).optional(),
    editable: z.boolean().optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const size = value.paginas.length;
    if (value.enlaces.length !== size) {
      ctx.addIssue({
        code: 'custom',
        path: ['enlaces'],
        message: `se esperan ${size} listas de enlaces`,
      });
    }
    value.enlaces.forEach((targets, i) =>
      targets.forEach((j, k) => {
        if (j >= size || j === i) {
          ctx.addIssue({ code: 'custom', path: ['enlaces', i, k], message: 'enlace inválido' });
        }
      }),
    );
  });

export type PageRankConfig = z.infer<typeof parametersSchema>;
