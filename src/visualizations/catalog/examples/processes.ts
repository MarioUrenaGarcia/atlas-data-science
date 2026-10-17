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
];
