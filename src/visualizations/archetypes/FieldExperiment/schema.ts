import { z } from 'zod';

export const FIELD_DESIGNS = [
  'dca',
  'bloques',
  'cuadrado-latino',
  'sistematico',
  'parcelas-divididas',
] as const;

const text = z.string().min(1);

const treatment = z.object({ nombre: text, efecto: z.number() }).strict();

export const parametersSchema = z
  .object({
    diseno: z.enum(FIELD_DESIGNS),
    /** Designs offered in a selector. */
    disenos: z.array(z.enum(FIELD_DESIGNS)).min(2).max(4).optional(),
    filas: z.number().int().min(2).max(10),
    columnas: z.number().int().min(2).max(12),
    tratamientos: z.array(treatment).min(2).max(6),
    /** Subplot factor for split-plot designs. */
    subtratamientos: z.array(treatment).min(2).max(4).optional(),
    /** Fertility change from the first to the last row and column. */
    gradiente: z.object({ filas: z.number(), columnas: z.number() }).strict(),
    ruido: z.number().nonnegative(),
    /** Extra variation shared by the plots of each whole plot in split-plot designs. */
    ruidoParcela: z.number().nonnegative().optional(),
    base: z.number(),
    /** Number of plots actually used per treatment; shows a replication slider. */
    replicas: z.number().int().min(1).max(30).optional(),
    repeticiones: z.number().int().min(1).max(2000).optional(),
    /** Design whose estimates are overlaid for comparison. */
    comparar: z.enum(FIELD_DESIGNS).optional(),
    variable: text,
    unidad: z.string().optional(),
    nombreUnidad: text,
    /** Names of the blocks (rows) when they are meaningful, such as days or batches. */
    nombreBloque: z.string().optional(),
    nombreColumna: z.string().optional(),
    semilla: z.number().int().nonnegative().optional(),
  })
  .strict()
  .superRefine((config, context) => {
    const t = config.tratamientos.length;
    const usesLatin =
      config.diseno === 'cuadrado-latino' || config.disenos?.includes('cuadrado-latino');
    if (usesLatin && (config.filas !== t || config.columnas !== t)) {
      context.addIssue({
        code: 'custom',
        path: ['filas'],
        message: 'el cuadrado latino necesita filas = columnas = tratamientos',
      });
    }
    const usesBlocks =
      config.diseno === 'bloques' ||
      config.disenos?.includes('bloques') ||
      config.comparar === 'bloques';
    if (usesBlocks && config.columnas % t !== 0) {
      context.addIssue({
        code: 'custom',
        path: ['columnas'],
        message: 'en bloques las columnas deben ser múltiplo de los tratamientos',
      });
    }
    if (config.diseno === 'parcelas-divididas') {
      const s = config.subtratamientos?.length ?? 0;
      if (s === 0 || config.columnas !== t * s) {
        context.addIssue({
          code: 'custom',
          path: ['columnas'],
          message: 'parcelas divididas: columnas = tratamientos × subtratamientos',
        });
      }
    }
    if (config.replicas !== undefined && config.replicas * t > config.filas * config.columnas) {
      context.addIssue({
        code: 'custom',
        path: ['replicas'],
        message: 'más réplicas que parcelas',
      });
    }
  });

export type FieldExperimentConfig = z.infer<typeof parametersSchema>;
