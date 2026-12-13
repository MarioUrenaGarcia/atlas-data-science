import type { CatalogExample } from '../examples.ts';

/** Catalog entries for learning with few or imperfect labels and other paradigms. */
export const ML_PARADIGM_EXAMPLES: CatalogExample[] = [
  {
    component: 'SemiSupervisedViz',
    title: 'Autoentrenamiento',
    params: { modo: 'autoentrenamiento', conjunto: 'lunas', etiquetados: 3 },
  },
  {
    component: 'SemiSupervisedViz',
    title: 'Propagación de etiquetas',
    params: { modo: 'propagacion', conjunto: 'lunas', etiquetados: 2 },
  },
  {
    component: 'SemiSupervisedViz',
    title: 'Co-entrenamiento',
    params: { modo: 'coentrenamiento', conjunto: 'diagonal', etiquetados: 2 },
  },
  {
    component: 'SemiSupervisedViz',
    title: 'Aprendizaje activo',
    params: { modo: 'activo', conjunto: 'anillos', puntos: 200 },
  },
  {
    component: 'SemiSupervisedViz',
    title: 'Supervisión débil',
    params: { modo: 'supervision-debil', conjunto: 'manchas', puntos: 160 },
  },
];
