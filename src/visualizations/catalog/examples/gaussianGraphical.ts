import type { CatalogExample } from '../examples.ts';

/** Catalog entries for Gaussian processes and probabilistic graphical models. */
export const GAUSSIAN_GRAPHICAL_EXAMPLES: CatalogExample[] = [
  {
    component: 'GaussianProcessViz',
    title: 'Regresión con procesos gaussianos',
    params: {
      modo: 'regresion',
      puntos: [
        [-4, -0.8],
        [-2.5, 0.6],
        [-1, 0.9],
        [0.5, -0.2],
        [2, -1],
        [3.5, 0.4],
      ],
    },
  },
  {
    component: 'GaussianProcessViz',
    title: 'Funciones de covarianza',
    params: { modo: 'covarianza', nucleo: 'rbf' },
  },
  {
    component: 'GaussianProcessViz',
    title: 'Hiperparámetros',
    params: {
      modo: 'hiperparametros',
      puntos: [
        [-4, -0.8],
        [-2.5, 0.6],
        [-1, 0.9],
        [0.5, -0.2],
        [2, -1],
        [3.5, 0.4],
      ],
      ruido: 0.05,
    },
  },
  {
    component: 'GaussianProcessViz',
    title: 'Clasificación con procesos gaussianos',
    params: {
      modo: 'clasificacion',
      puntos: [
        [-4, -1],
        [3.5, 1],
        [-2.5, -1],
        [2, 1],
        [-1, -1],
        [0.8, 1],
      ],
    },
  },
  {
    component: 'GaussianProcessViz',
    title: 'Procesos gaussianos dispersos',
    params: { modo: 'dispersos' },
  },
  {
    component: 'GraphicalModelViz',
    title: 'Factorización',
    params: { modo: 'factorizacion', red: 'aspersor' },
  },
  {
    component: 'GraphicalModelViz',
    title: 'Red bayesiana',
    params: { modo: 'red', red: 'aspersor', evidencias: [{ pasto: 1 }, { pasto: 1, aspersor: 1 }] },
  },
  {
    component: 'GraphicalModelViz',
    title: 'd-separación',
    params: {
      modo: 'dseparacion',
      x: 'aspersor',
      y: 'lluvia',
      condiciones: [[], ['nublado'], ['nublado', 'pasto']],
    },
  },
  {
    component: 'GraphicalModelViz',
    title: 'Campo aleatorio de Markov',
    params: { modo: 'mrf', grafo: 'cadena' },
  },
  {
    component: 'GraphicalModelViz',
    title: 'CRF de cadena',
    params: {
      modo: 'crf',
      palabras: ['el', 'perro', 'corre', 'rápido'],
      puntajes: [
        [1, 0],
        [1.2, 0.4],
        [0.2, 1],
        [0.6, 0.5],
      ],
      etiquetas: ['N', 'V'],
    },
  },
  {
    component: 'GraphicalModelViz',
    title: 'Propagación de creencias',
    params: { modo: 'propagacion', grafo: 'cadena' },
  },
  {
    component: 'GraphicalModelViz',
    title: 'Eliminación de variables',
    params: {
      modo: 'eliminacion',
      red: 'aspersor',
      consulta: 'lluvia',
      evidencia: { pasto: 1 },
      orden: ['nublado', 'aspersor'],
    },
  },
];
