import type { CatalogExample } from '../examples.ts';

const ICE_CREAM: [number, number][] = [
  [18, 120],
  [21, 150],
  [24, 165],
  [27, 200],
  [30, 215],
];
const ICE_CREAM_NAMES = { x: 'temperatura máxima (°C)', y: 'helados vendidos' };

/** Catalog entries for the regression visualizations. */
export const REGRESSION_EXAMPLES: CatalogExample[] = [
  { component: 'RegressionPlayground', title: 'Recta de regresión', params: { modo: 'recta', puntos: ICE_CREAM, nombres: ICE_CREAM_NAMES, valores: { consulta: 25 } } },
  { component: 'RegressionPlayground', title: 'Cuadrados de los residuos', params: { modo: 'cuadrados', puntos: ICE_CREAM, nombres: ICE_CREAM_NAMES } },
  { component: 'RegressionPlayground', title: 'Residuos', params: { modo: 'residuos', puntos: ICE_CREAM, nombres: ICE_CREAM_NAMES } },
  { component: 'RegressionPlayground', title: 'Sumas de cuadrados', params: { modo: 'sumas', puntos: ICE_CREAM, nombres: ICE_CREAM_NAMES } },
  { component: 'RegressionPlayground', title: 'R cuadrada', params: { modo: 'r2' } },
  { component: 'RegressionPlayground', title: 'Interpretación de coeficientes', params: { modo: 'interpretacion', puntos: ICE_CREAM, nombres: ICE_CREAM_NAMES } },
  { component: 'RegressionPlayground', title: 'Inferencia sobre la pendiente', params: { modo: 'inferencia' } },
  { component: 'RegressionPlayground', title: 'Bandas de confianza y predicción', params: { modo: 'bandas' } },
  { component: 'RegressionPlayground', title: 'Regresión a la media', params: { modo: 'regresion-a-la-media' } },
  { component: 'RegressionPlayground', title: 'Supuestos: heterocedasticidad', params: { modo: 'supuestos', violacion: 'heterocedasticidad' } },
];
