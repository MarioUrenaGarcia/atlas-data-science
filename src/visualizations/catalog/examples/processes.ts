import type { CatalogExample } from '../examples.ts';

/** Catalog entries for the stochastic process visualizations. */
export const PROCESS_EXAMPLES: CatalogExample[] = [
  { component: 'ProcessFoundations', title: 'Proceso como familia', params: { modo: 'familia' } },
  { component: 'ProcessFoundations', title: 'Galería de procesos', params: { modo: 'galeria' } },
  { component: 'ProcessFoundations', title: 'Realizaciones', params: { modo: 'realizacion' } },
  {
    component: 'ProcessFoundations',
    title: 'Distribuciones finito-dimensionales',
    params: { modo: 'finito-dimensional' },
  },
  { component: 'ProcessFoundations', title: 'Filtración', params: { modo: 'filtracion' } },
  { component: 'ProcessFoundations', title: 'Tiempo de paro', params: { modo: 'tiempo-de-paro' } },
  {
    component: 'ProcessFoundations',
    title: 'Regla que mira el futuro',
    params: { modo: 'tiempo-de-paro', regla: 'momento-del-maximo', contraejemplo: true },
  },
  {
    component: 'ProcessFoundations',
    title: 'Estacionariedad débil sin estricta',
    params: { modo: 'estacionariedad', proceso: 'alternante', s: 4, t: 5 },
  },
  { component: 'ProcessFoundations', title: 'Incrementos', params: { modo: 'incrementos' } },
  {
    component: 'ProcessFoundations',
    title: 'Procesos gaussianos',
    params: { modo: 'gaussiano', nucleo: 'exponencial' },
  },
  { component: 'RandomWalkLab', title: 'Caminantes', params: { modo: 'particula' } },
  { component: 'RandomWalkLab', title: 'Caminata asimétrica', params: { modo: 'sesgo' } },
  { component: 'RandomWalkLab', title: 'Pólya', params: { modo: 'recurrencia', pasos: 1000 } },
  { component: 'RandomWalkLab', title: 'Arcoseno', params: { modo: 'arcoseno' } },
  { component: 'RandomWalkLab', title: 'Primera llegada', params: { modo: 'primera-llegada' } },
  { component: 'RandomWalkLab', title: 'Ruina como proceso', params: { modo: 'ruina', p: 0.47 } },
  {
    component: 'RandomWalkLab',
    title: 'Caminata en 3D',
    params: { modo: 'dimensiones', dimension: 3 },
  },
  { component: 'RandomWalkLab', title: 'Caminata en un grafo', params: { modo: 'grafo' } },
  { component: 'ReflectionPrinciple', title: 'Principio de reflexión', params: {} },
  {
    component: 'ReflectionPrinciple',
    title: 'Una caminata reflejada',
    params: { caminatas: 1, pasos: 16, nivel: 2 },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Memoria',
    params: {
      modo: 'memoria',
      estados: ['Sol', 'Nube', 'Lluvia'],
      matriz: [
        [0.7, 0.2, 0.1],
        [0.3, 0.4, 0.3],
        [0.2, 0.3, 0.5],
      ],
      nucleo: [
        [
          [0.9, 0.05, 0.05],
          [0.3, 0.4, 0.3],
          [0.2, 0.3, 0.5],
        ],
        [
          [0.5, 0.4, 0.1],
          [0.1, 0.8, 0.1],
          [0.2, 0.3, 0.5],
        ],
        [
          [0.7, 0.2, 0.1],
          [0.3, 0.4, 0.3],
          [0.05, 0.05, 0.9],
        ],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Potencias',
    params: {
      modo: 'potencias',
      estados: ['Sol', 'Nube', 'Lluvia'],
      matriz: [
        [0.7, 0.2, 0.1],
        [0.3, 0.4, 0.3],
        [0.2, 0.3, 0.5],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Distribución en n pasos',
    params: {
      modo: 'distribucion',
      estados: ['Sol', 'Nube', 'Lluvia'],
      matriz: [
        [0.7, 0.2, 0.1],
        [0.3, 0.4, 0.3],
        [0.2, 0.3, 0.5],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Clases',
    params: {
      modo: 'clases',
      estados: ['A', 'B', 'C', 'D', 'E'],
      matriz: [
        [0.5, 0.5, 0, 0, 0],
        [0.3, 0.3, 0.4, 0, 0],
        [0, 0, 0.6, 0.4, 0],
        [0, 0, 0.5, 0.5, 0],
        [0.2, 0, 0, 0.3, 0.5],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Alcance',
    params: {
      modo: 'alcance',
      estados: ['A', 'B', 'C', 'D'],
      matriz: [
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0.5, 0, 0, 0.5],
        [0, 0, 0, 1],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Periodo',
    params: {
      modo: 'periodo',
      estados: ['A', 'B', 'C', 'D'],
      matriz: [
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1],
        [1, 0, 0, 0],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Recurrencia',
    params: {
      modo: 'recurrencia',
      estados: ['A', 'B', 'C', 'D'],
      matriz: [
        [0.5, 0.5, 0, 0],
        [0.2, 0.3, 0.5, 0],
        [0, 0, 0.4, 0.6],
        [0, 0, 0.7, 0.3],
      ],
    },
  },
  { component: 'MarkovAnalysis', title: 'Caminata reflejada', params: { modo: 'reflejada' } },
  {
    component: 'MarkovAnalysis',
    title: 'Absorción',
    params: {
      modo: 'absorcion',
      vista: 'probabilidades',
      estados: ['0', '1', '2', '3', '4'],
      matriz: [
        [1, 0, 0, 0, 0],
        [0.5, 0, 0.5, 0, 0],
        [0, 0.5, 0, 0.5, 0],
        [0, 0, 0.5, 0, 0.5],
        [0, 0, 0, 0, 1],
      ],
      inicial: 2,
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Ergódico',
    params: {
      modo: 'ergodico',
      estados: ['Sol', 'Nube', 'Lluvia'],
      matriz: [
        [0.7, 0.2, 0.1],
        [0.3, 0.4, 0.3],
        [0.2, 0.3, 0.5],
      ],
      valores: [10, 20, 50],
      magnitud: 'costo diario',
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Convergencia',
    params: {
      modo: 'convergencia',
      estados: ['Sol', 'Nube', 'Lluvia'],
      matriz: [
        [0.7, 0.2, 0.1],
        [0.3, 0.4, 0.3],
        [0.2, 0.3, 0.5],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Mezcla en el ciclo',
    params: { modo: 'mezcla', cadena: 'ciclo' },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Reversibilidad',
    params: {
      modo: 'reversibilidad',
      estados: ['A', 'B', 'C'],
      matriz: [
        [0.1, 0.8, 0.1],
        [0.1, 0.1, 0.8],
        [0.8, 0.1, 0.1],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Acoplamiento',
    params: {
      modo: 'acoplamiento',
      estados: ['Sol', 'Nube', 'Lluvia'],
      matriz: [
        [0.7, 0.2, 0.1],
        [0.3, 0.4, 0.3],
        [0.2, 0.3, 0.5],
      ],
    },
  },
  {
    component: 'MarkovAnalysis',
    title: 'Orden superior',
    params: {
      modo: 'orden-superior',
      estados: ['Sol', 'Lluvia'],
      nucleo: [
        [
          [0.9, 0.1],
          [0.4, 0.6],
        ],
        [
          [0.6, 0.4],
          [0.2, 0.8],
        ],
      ],
    },
  },
  {
    component: 'PageRank',
    title: 'PageRank',
    params: {
      paginas: ['Inicio', 'Blog', 'Tienda', 'Ayuda', 'Contacto', 'Foro'],
      enlaces: [[1, 2, 3], [0, 5], [0, 3], [0], [0, 3], [1, 3]],
    },
  },
  { component: 'EhrenfestUrns', title: 'Urnas de Ehrenfest', params: {} },
  { component: 'WrightFisher', title: 'Wright-Fisher', params: {} },
];
