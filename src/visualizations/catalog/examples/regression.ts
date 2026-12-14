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
  { component: 'RegressionPlayground', title: 'Plano de regresión', params: { modo: 'plano' } },
  { component: 'RegressionPlayground', title: 'Superficie de la suma de cuadrados', params: { modo: 'superficie', puntos: ICE_CREAM } },
  { component: 'RegressionPlayground', title: 'Proyección sobre el espacio columna', params: { modo: 'proyeccion' } },
  { component: 'RegressionPlayground', title: 'Matriz sombrero', params: { modo: 'sombrero', puntos: ICE_CREAM, nombres: ICE_CREAM_NAMES } },
  { component: 'RegressionPlayground', title: 'Teorema de Gauss-Markov', params: { modo: 'gauss-markov' } },
  { component: 'RegressionPlayground', title: 'R cuadrada ajustada', params: { modo: 'r2-ajustada' } },
  { component: 'RegressionPlayground', title: 'Prueba F parcial', params: { modo: 'prueba-f', prueba: 'parcial' } },
  { component: 'RegularizationGeometry', title: 'Sobreajuste en regresión', params: { modo: 'sobreajuste' } },
  { component: 'RegularizationGeometry', title: 'Ridge en el plano', params: { modo: 'ridge' } },
  { component: 'RegularizationGeometry', title: 'Lasso en el plano', params: { modo: 'lasso' } },
  { component: 'RegularizationGeometry', title: 'Elastic net en el plano', params: { modo: 'elastic-net' } },
  { component: 'RegularizationGeometry', title: 'Rombo contra disco', params: { modo: 'geometria' } },
  { component: 'RegularizationGeometry', title: 'Trayectoria de regularización', params: { modo: 'trayectoria', penalizacion: 'lasso' } },
];
