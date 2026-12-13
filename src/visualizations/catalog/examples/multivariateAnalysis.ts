import type { CatalogExample } from '../examples.ts';

/** Catalog entries for the multivariate analysis visualizations. */
export const MULTIVARIATE_ANALYSIS_EXAMPLES: CatalogExample[] = [
  {
    component: 'MultivariateDataViz',
    title: 'Vector de medias y covarianza',
    params: { modo: 'medias', n: 150, semilla: 1 },
  },
  {
    component: 'MultivariateDataViz',
    title: 'Distancia de Mahalanobis',
    params: { modo: 'mahalanobis', semilla: 1 },
  },
  {
    component: 'MultivariateDataViz',
    title: 'T cuadrada de Hotelling',
    params: { modo: 'hotelling', semilla: 1 },
  },
  {
    component: 'MultivariateDataViz',
    title: 'Componentes principales en 3D',
    params: { modo: 'pca', n: 150, semilla: 1 },
  },
  {
    component: 'MultivariateDataViz',
    title: 'Gráfico de sedimentación',
    params: {
      modo: 'sedimentacion',
      n: 120,
      semilla: 2,
      cargasModelo: [
        [0.9, 0.1],
        [0.8, 0.2],
        [0.7, 0],
        [0.1, 0.85],
        [0.2, 0.75],
      ],
    },
  },
  {
    component: 'MultivariateDataViz',
    title: 'Cargas y puntuaciones',
    params: {
      modo: 'cargas',
      n: 120,
      semilla: 2,
      cargasModelo: [
        [0.9, 0.1],
        [0.8, 0.2],
        [0.7, 0],
        [0.1, 0.85],
        [0.2, 0.75],
      ],
    },
  },
  {
    component: 'MultivariateDataViz',
    title: 'Biplot',
    params: {
      modo: 'biplot',
      n: 120,
      semilla: 2,
      cargasModelo: [
        [0.9, 0.1],
        [0.8, 0.2],
        [0.7, 0],
        [0.1, 0.85],
        [0.2, 0.75],
      ],
    },
  },
  {
    component: 'MultivariateDataViz',
    title: 'PCA mediante SVD',
    params: { modo: 'svd', semilla: 1 },
  },
];
