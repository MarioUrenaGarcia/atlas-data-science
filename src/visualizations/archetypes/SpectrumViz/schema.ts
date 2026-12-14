import { z } from 'zod';

const seed = z.number().int().nonnegative().optional();
const wave = z
  .object({ ciclos: z.number().int().min(0).max(31), amplitud: z.number().min(0).max(2) })
  .strict();

export const parametersSchema = z.discriminatedUnion('modo', [
  z
    .object({
      modo: z.literal('dft'),
      ondas: z.array(wave).max(3).optional(),
      ruido: z.number().min(0).max(1).optional(),
      datos: z.array(z.number()).min(2).max(64).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('fft'),
      /** Data of length 4 or 8 for the butterfly diagram. */
      datos: z.array(z.number()).min(4).max(8).optional(),
      exponente: z.number().int().min(3).max(20).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('densidad-espectral'),
      ar: z.array(z.number().min(-1.9).max(1.9)).max(2).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('periodograma'),
      serie: z.enum(['ar2', 'anual']).optional(),
      n: z.number().int().min(60).max(1200).optional(),
      suavizado: z.number().int().min(0).max(10).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('wiener-khinchin'),
      proceso: z.enum(['ruido', 'ar1', 'ma1', 'propia']).optional(),
      coeficiente: z.number().min(-0.95).max(0.95).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('ventanas'),
      ventana: z.enum(['rectangular', 'hann', 'hamming']).optional(),
      ciclosDebil: z.number().int().min(12).max(30).optional(),
      amplitudDebil: z.number().min(0).max(0.5).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('aliasing'),
      frecuencia: z.number().min(0.05).max(3).optional(),
      muestreo: z.number().min(0.5).max(6).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('filtros'),
      tipo: z.enum(['pasa-bajas', 'pasa-altas', 'pasa-banda', 'promedio-movil']).optional(),
      bajo: z.number().min(0).max(0.5).optional(),
      alto: z.number().min(0).max(0.5).optional(),
      terminos: z.number().int().min(3).max(21).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('wavelets'),
      umbral: z.number().min(0).max(3).optional(),
      datos: z.array(z.number()).min(2).max(64).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('wavelet-continua'),
      senal: z.enum(['aceleracion', 'ciclo-intermedio']).optional(),
      semilla: seed,
    })
    .strict(),
  z
    .object({
      modo: z.literal('espectrograma'),
      senal: z.enum(['barrido', 'tonos']).optional(),
      ventana: z
        .union([z.literal(64), z.literal(128), z.literal(256), z.literal(512), z.literal(1024)])
        .optional(),
      salto: z.union([z.literal(64), z.literal(128), z.literal(256), z.literal(512)]).optional(),
      semilla: seed,
    })
    .strict(),
]);

export type SpectrumVizConfig = z.infer<typeof parametersSchema>;
