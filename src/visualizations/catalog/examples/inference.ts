import type { CatalogExample } from '../examples.ts';

export const INFERENCE_EXAMPLES: CatalogExample[] = [
  {
    component: 'SamplingLab',
    title: 'Error estándar',
    params: { modo: 'error-estandar', poblacion: 'exponencial' },
  },
  {
    component: 'SamplingLab',
    title: 'Cochran',
    params: { modo: 'cochran', poblacion: 'normal', n: 8 },
  },
  {
    component: 'SamplingLab',
    title: 'Pivote t',
    params: { modo: 'pivote', poblacion: 'normal', n: 5 },
  },
  {
    component: 'EstimatorLab',
    title: 'Diana',
    params: { modo: 'diana', sesgo: 0.6, dispersion: 0.5 },
  },
  { component: 'EstimatorLab', title: 'Cuatro dianas', params: { modo: 'diana', cuatro: true } },
  {
    component: 'EstimatorLab',
    title: 'Comparar estimadores',
    params: { modo: 'comparar', problema: 'maximo-uniforme', n: 8 },
  },
  {
    component: 'EstimatorLab',
    title: 'Consistencia',
    params: { modo: 'consistencia', problema: 'media-normal', estimadores: ['media', 'primero'] },
  },
  { component: 'EstimatorLab', title: 'Compromiso', params: { modo: 'compromiso' } },
  { component: 'SufficiencyLab', title: 'Suficiencia', params: { modo: 'suficiencia', n: 4 } },
  {
    component: 'SufficiencyLab',
    title: 'Factorización',
    params: {
      modo: 'factorizacion',
      muestras: [
        [1, 2, 3],
        [0, 2, 4],
        [2, 3, 4],
      ],
    },
  },
  { component: 'SufficiencyLab', title: 'Rao-Blackwell', params: { modo: 'rao-blackwell' } },
  { component: 'SufficiencyLab', title: 'Completitud', params: { modo: 'completitud' } },
  { component: 'SufficiencyLab', title: 'Ancilar y Basu', params: { modo: 'ancilar' } },
  {
    component: 'LikelihoodLab',
    title: 'Verosimilitud',
    params: { modo: 'verosimilitud', modelo: 'bernoulli' },
  },
  { component: 'LikelihoodLab', title: 'Score', params: { modo: 'score', modelo: 'poisson' } },
  {
    component: 'LikelihoodLab',
    title: 'Información',
    params: { modo: 'informacion', modelo: 'exponencial' },
  },
  {
    component: 'LikelihoodLab',
    title: 'Cramér-Rao',
    params: { modo: 'cramer-rao', modelo: 'exponencial' },
  },
  {
    component: 'LikelihoodLab',
    title: 'Asintótica',
    params: { modo: 'asintotica', modelo: 'exponencial', n: 5 },
  },
  {
    component: 'LikelihoodLab',
    title: 'Invariancia',
    params: { modo: 'invariancia', modelo: 'bernoulli', transformacion: 'momios' },
  },
  { component: 'LikelihoodLab', title: 'Newton', params: { modo: 'newton', inicio: 6 } },
  { component: 'LikelihoodLab', title: 'EM', params: { modo: 'em' } },
  { component: 'LikelihoodLab', title: 'Momentos', params: { modo: 'momentos' } },
  { component: 'LikelihoodLab', title: 'Perfil', params: { modo: 'perfil' } },
  { component: 'LikelihoodLab', title: 'Cuasi', params: { modo: 'cuasi' } },
  { component: 'EstimatingEquationsLab', title: 'M-estimador', params: { modo: 'm-estimador' } },
  { component: 'EstimatingEquationsLab', title: 'GMM', params: { modo: 'gmm', dispersion: 3 } },
  { component: 'ShrinkageLab', title: 'James-Stein', params: { modo: 'james-stein' } },
  { component: 'ShrinkageLab', title: 'Riesgo de Stein', params: { modo: 'riesgo' } },
  { component: 'ShrinkageLab', title: 'Contracción', params: { modo: 'contraccion' } },
];
