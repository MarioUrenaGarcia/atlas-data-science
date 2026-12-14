import type { CatalogExample } from '../examples.ts';

/** Catalog entries for the machine learning visualizations. */
export const ML_EXAMPLES: CatalogExample[] = [
  {
    component: 'BiasVarianceViz',
    title: 'Ajuste polinomial',
    params: { modo: 'ajuste', valores: { grado: 9 } },
  },
  {
    component: 'BiasVarianceViz',
    title: 'Curvas de error',
    params: { modo: 'curvas', valores: { promedio: 1 } },
  },
  { component: 'BiasVarianceViz', title: 'Dardos', params: { modo: 'dardos' } },
  {
    component: 'BiasVarianceViz',
    title: 'Descomposición',
    params: { modo: 'descomposicion', valores: { grado: 3 } },
  },
  {
    component: 'BiasVarianceViz',
    title: 'Doble descenso',
    params: { modo: 'doble-descenso', valores: { p: 30 } },
  },
  {
    component: 'BiasVarianceViz',
    title: 'Regularización',
    params: { modo: 'regularizacion', valores: { logLambda: -3 } },
  },
  { component: 'BiasVarianceViz', title: 'Pérdidas de regresión', params: { modo: 'perdidas' } },
  {
    component: 'BiasVarianceViz',
    title: 'Pérdidas de clasificación',
    params: { modo: 'perdidas', familia: 'clasificacion' },
  },
  {
    component: 'BiasVarianceViz',
    title: 'Riesgo empírico',
    params: { modo: 'riesgo-empirico', perdida: 'absoluta' },
  },
  { component: 'BiasVarianceViz', title: 'Sesgo inductivo', params: { modo: 'sesgo-inductivo' } },
  {
    component: 'LearningTheoryViz',
    title: 'Fragmentación con semiplanos',
    params: { modo: 'fragmentacion', valores: { etiquetado: 5 } },
  },
  {
    component: 'LearningTheoryViz',
    title: 'Cuatro puntos en cuadrado',
    params: {
      modo: 'fragmentacion',
      puntos: [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.75, 0.75],
        [0.25, 0.75],
      ],
      valores: { etiquetado: 10 },
    },
  },
  {
    component: 'LearningTheoryViz',
    title: 'Intervalos',
    params: {
      modo: 'fragmentacion',
      clase: 'intervalos',
      puntos: [
        [0.2, 0.5],
        [0.5, 0.5],
        [0.8, 0.5],
      ],
      valores: { etiquetado: 5 },
    },
  },
  { component: 'LearningTheoryViz', title: 'Aprendizaje PAC', params: { modo: 'pac' } },
  {
    component: 'LearningTheoryViz',
    title: 'Complejidad de Rademacher',
    params: { modo: 'rademacher', clase: 'intervalos' },
  },
  { component: 'LearningTheoryViz', title: 'Cotas de generalización', params: { modo: 'cotas' } },
  {
    component: 'LearningTheoryViz',
    title: 'No hay almuerzo gratis',
    params: { modo: 'no-almuerzo', valores: { objetivo: 6 } },
  },
  { component: 'LearningParadigms', title: 'Aprender de datos', params: { modo: 'aprender' } },
  {
    component: 'LearningParadigms',
    title: 'Aprendizaje supervisado',
    params: { modo: 'supervisado', datos: 'lunas' },
  },
  {
    component: 'LearningParadigms',
    title: 'Aprendizaje no supervisado',
    params: { modo: 'no-supervisado' },
  },
  {
    component: 'LearningParadigms',
    title: 'Aprendizaje semisupervisado',
    params: { modo: 'semisupervisado' },
  },
  {
    component: 'LearningParadigms',
    title: 'Aprendizaje autosupervisado',
    params: { modo: 'autosupervisado' },
  },
  {
    component: 'LearningParadigms',
    title: 'Aprendizaje por refuerzo',
    params: { modo: 'refuerzo' },
  },
  {
    component: 'LearningParadigms',
    title: 'Clasificación y regresión',
    params: { modo: 'clasificacion-regresion', tarea: 'clasificacion' },
  },
  {
    component: 'LearningParadigms',
    title: 'Discriminativo y generativo',
    params: { modo: 'discriminativo-generativo' },
  },
  {
    component: 'MetricThreshold',
    title: 'Umbral y matriz de confusión',
    params: { modo: 'umbral', metrica: 'f1' },
  },
  {
    component: 'MetricThreshold',
    title: 'Curva ROC',
    params: { modo: 'umbral', metrica: 'auc', vista: 'roc' },
  },
  {
    component: 'MetricThreshold',
    title: 'Curva precisión-recall',
    params: { modo: 'umbral', metrica: 'ap', vista: 'pr', valores: { prevalencia: 0.05 } },
  },
  {
    component: 'MetricThreshold',
    title: 'Calibración',
    params: { modo: 'calibracion', modelo: 'sobreconfiado' },
  },
  {
    component: 'MetricThreshold',
    title: 'Promedios de varias clases',
    params: { modo: 'multiclase' },
  },
  { component: 'MetricThreshold', title: 'Decisiones con costos', params: { modo: 'costos' } },
  { component: 'MetricThreshold', title: 'Ganancia y lift', params: { modo: 'ganancia' } },
  { component: 'MetricThreshold', title: 'Métricas de ranking', params: { modo: 'ranking' } },
  {
    component: 'MetricThreshold',
    title: 'Métricas de regresión',
    params: { modo: 'regresion', valores: { atipico: 30 } },
  },
  { component: 'CrossValidationViz', title: 'Retención', params: { modo: 'holdout' } },
  {
    component: 'CrossValidationViz',
    title: 'Validación cruzada k-fold',
    params: { modo: 'kfold' },
  },
  { component: 'CrossValidationViz', title: 'Dejando uno fuera', params: { modo: 'loo' } },
  { component: 'CrossValidationViz', title: 'Estratificada', params: { modo: 'estratificada' } },
  { component: 'CrossValidationViz', title: 'Por grupos', params: { modo: 'grupos' } },
  { component: 'CrossValidationViz', title: 'Anidada', params: { modo: 'anidada' } },
  {
    component: 'CrossValidationViz',
    title: 'Curvas de aprendizaje',
    params: { modo: 'aprendizaje' },
  },
  {
    component: 'CrossValidationViz',
    title: 'Curvas de validación',
    params: { modo: 'validacion' },
  },
  {
    component: 'CrossValidationViz',
    title: 'Comparación de modelos',
    params: { modo: 'comparacion' },
  },
  { component: 'HyperparameterSearch', title: 'Búsqueda en rejilla', params: { modo: 'rejilla' } },
  { component: 'HyperparameterSearch', title: 'Búsqueda aleatoria', params: { modo: 'aleatoria' } },
  {
    component: 'HyperparameterSearch',
    title: 'Optimización bayesiana',
    params: { modo: 'bayesiana' },
  },
  { component: 'HyperparameterSearch', title: 'Halving sucesivo', params: { modo: 'halving' } },
  { component: 'LinearClassifierLab', title: 'Perceptrón', params: { modo: 'perceptron' } },
  { component: 'LinearClassifierLab', title: 'Regresión logística', params: { modo: 'logistica' } },
  {
    component: 'LinearClassifierLab',
    title: 'Descenso de gradiente',
    params: { modo: 'gradiente' },
  },
  { component: 'LinearClassifierLab', title: 'Frontera lineal', params: { modo: 'frontera' } },
  { component: 'LinearClassifierLab', title: 'Softmax', params: { modo: 'softmax' } },
  {
    component: 'LinearClassifierLab',
    title: 'Uno contra uno',
    params: { modo: 'multiclase', estrategia: 'uno-contra-uno' },
  },
];
