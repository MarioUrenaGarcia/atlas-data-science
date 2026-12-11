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
];
