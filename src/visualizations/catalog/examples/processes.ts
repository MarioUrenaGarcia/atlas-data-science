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
  { component: 'PointProcessTimeline', title: 'Proceso de Poisson', params: { modo: 'poisson' } },
  {
    component: 'PointProcessTimeline',
    title: 'Tiempos entre llegadas',
    params: { modo: 'entre-llegadas' },
  },
  { component: 'PointProcessTimeline', title: 'Superposición', params: { modo: 'superposicion' } },
  {
    component: 'PointProcessTimeline',
    title: 'Descomposición',
    params: { modo: 'superposicion', operacion: 'separar' },
  },
  {
    component: 'PointProcessTimeline',
    title: 'Poisson no homogéneo',
    params: { modo: 'no-homogeneo' },
  },
  { component: 'PointProcessTimeline', title: 'Poisson compuesto', params: { modo: 'compuesto' } },
  { component: 'PointProcessTimeline', title: 'Renovación', params: { modo: 'renovacion' } },
  {
    component: 'PointProcessTimeline',
    title: 'Paradoja de la inspección',
    params: { modo: 'inspeccion' },
  },
  { component: 'PointProcessTimeline', title: 'Hawkes', params: { modo: 'hawkes' } },
  {
    component: 'ContinuousMarkovViz',
    title: 'Cadena de tiempo continuo',
    params: {
      modo: 'trayectoria',
      estados: ['Operando', 'Falla', 'Reparación'],
      tasas: [
        [0, 0.2, 0],
        [0, 0, 1],
        [0.5, 0, 0],
      ],
    },
  },
  {
    component: 'ContinuousMarkovViz',
    title: 'Relojes en competencia',
    params: {
      modo: 'relojes',
      estados: ['Disponible', 'En llamada', 'Descanso'],
      tasas: [
        [0, 2, 0.5],
        [3, 0, 0],
        [4, 0, 0],
      ],
    },
  },
  {
    component: 'ContinuousMarkovViz',
    title: 'Permanencias',
    params: {
      modo: 'permanencia',
      estados: ['Despejado', 'Nublado', 'Lluvia'],
      tasas: [
        [0, 0.5, 0.1],
        [0.6, 0, 0.4],
        [0.5, 1.5, 0],
      ],
      inicial: 2,
    },
  },
  {
    component: 'ContinuousMarkovViz',
    title: 'Cadena embebida',
    params: {
      modo: 'embebida',
      estados: ['Aeropuerto', 'Centro', 'Suburbios'],
      tasas: [
        [0, 0.8, 0.2],
        [1, 0, 3],
        [0.5, 1.5, 0],
      ],
    },
  },
  {
    component: 'ContinuousMarkovViz',
    title: 'Ecuaciones de Kolmogorov',
    params: {
      modo: 'kolmogorov',
      estados: ['Básico', 'Premium', 'Pausa'],
      tasas: [
        [0, 0.3, 0.2],
        [0.4, 0, 0.1],
        [1, 0, 0],
      ],
      horizonte: 8,
    },
  },
  {
    component: 'ContinuousMarkovViz',
    title: 'Nacimiento y muerte',
    params: {
      modo: 'nacimiento-muerte',
      estados: ['0', '1', '2', '3', '4', '5'],
      nacimientos: [3, 3, 3, 3, 3, 0],
      muertes: [0, 2, 2, 2, 2, 2],
    },
  },
  {
    component: 'ContinuousMarkovViz',
    title: 'Semi-Markov',
    params: {
      modo: 'semi-markov',
      estados: ['Activo', 'Reposo', 'Carga'],
      saltos: [
        [0, 0.8, 0.2],
        [0.9, 0, 0.1],
        [1, 0, 0],
      ],
      permanencias: [
        { ley: 'gamma', media: 0.5 },
        { ley: 'uniforme', media: 2 },
        { ley: 'constante', media: 1.5 },
      ],
    },
  },
  { component: 'GaltonWatson', title: 'Árbol de Galton-Watson', params: { modo: 'arbol' } },
  { component: 'GaltonWatson', title: 'Extinción como punto fijo', params: { modo: 'extincion' } },
  { component: 'SpatialPointPattern', title: 'Poisson espacial', params: { modo: 'poisson' } },
  { component: 'SpatialPointPattern', title: 'Patrones de puntos', params: { modo: 'patrones' } },
  {
    component: 'SpatialPointPattern',
    title: 'Función de intensidad',
    params: { modo: 'intensidad' },
  },
  { component: 'SpatialPointPattern', title: 'Proceso de Cox', params: { modo: 'cox' } },
  { component: 'RandomField', title: 'Campo aleatorio gaussiano', params: {} },
  { component: 'IsingModel', title: 'Modelo de Ising', params: {} },
  { component: 'QueueSimulator', title: 'Notación de Kendall', params: { modo: 'kendall' } },
  { component: 'QueueSimulator', title: 'Cola M/M/1', params: { modo: 'mm1' } },
  { component: 'QueueSimulator', title: 'Cola M/M/c', params: { modo: 'mmc', servidores: 3 } },
  { component: 'QueueSimulator', title: 'Cola M/M/infinito', params: { modo: 'mminf' } },
  { component: 'QueueSimulator', title: 'Cola M/G/1', params: { modo: 'mg1', servicio: 'H' } },
  { component: 'QueueSimulator', title: 'Ley de Little', params: { modo: 'little' } },
  { component: 'QueueSimulator', title: 'Estabilidad', params: { modo: 'estabilidad' } },
  {
    component: 'QueueSimulator',
    title: 'Red de Jackson',
    params: { modo: 'jackson', red: 'clinica' },
  },
  { component: 'SimulationLab', title: 'Eventos discretos', params: { modo: 'eventos' } },
  {
    component: 'SimulationLab',
    title: 'Gillespie',
    params: { modo: 'gillespie', sistema: 'epidemia', escala: 200 },
  },
  { component: 'SimulationLab', title: 'Variables antitéticas', params: { modo: 'antiteticas' } },
  { component: 'SimulationLab', title: 'Variable de control', params: { modo: 'control' } },
  {
    component: 'SimulationLab',
    title: 'Muestreo estratificado',
    params: { modo: 'estratificado' },
  },
  { component: 'SimulationLab', title: 'Análisis de salida', params: { modo: 'salida' } },
  { component: 'MartingaleLab', title: 'Juego justo', params: { modo: 'juego-justo' } },
  {
    component: 'MartingaleLab',
    title: 'Juego justo multiplicativo',
    params: { modo: 'juego-justo', juego: 'multiplicativo' },
  },
  { component: 'MartingaleLab', title: 'Submartingala', params: { modo: 'sub-super', p: 0.55 } },
  {
    component: 'MartingaleLab',
    title: 'Martingala de Doob',
    params: { modo: 'doob', fuente: 'baraja' },
  },
  {
    component: 'MartingaleLab',
    title: 'Paro opcional con barreras',
    params: { modo: 'paro-opcional', regla: 'barreras' },
  },
  {
    component: 'MartingaleLab',
    title: 'Parar al ir ganando uno',
    params: { modo: 'paro-opcional', regla: 'ganar-uno' },
  },
  { component: 'MartingaleLab', title: 'Desigualdad maximal', params: { modo: 'maximal' } },
  { component: 'MartingaleLab', title: 'Urna de Polya', params: { modo: 'polya' } },
  { component: 'MartingaleLab', title: 'Azuma-Hoeffding', params: { modo: 'azuma' } },
  { component: 'MartingaleLab', title: 'Estrategia de doblar', params: { modo: 'doblar' } },
  { component: 'HMMViz', title: 'Modelo oculto de Markov', params: { modo: 'modelo' } },
  { component: 'HMMViz', title: 'Forward-backward', params: { modo: 'forward-backward' } },
  { component: 'HMMViz', title: 'Viterbi', params: { modo: 'viterbi' } },
  { component: 'HMMViz', title: 'Baum-Welch', params: { modo: 'baum-welch' } },
  { component: 'HMMViz', title: 'Filtro de partículas', params: { modo: 'particulas' } },
  { component: 'BrownianLimit', title: 'Caminata que se refina', params: { modo: 'refinamiento' } },
  {
    component: 'BrownianLimit',
    title: 'Principio de invariancia',
    params: { modo: 'distribucion', pasos: 'exponencial' },
  },
  {
    component: 'BrownianLab',
    title: 'Acercamientos a una trayectoria',
    params: { modo: 'propiedades' },
  },
  { component: 'BrownianLab', title: 'Variación cuadrática', params: { modo: 'variacion' } },
  { component: 'BrownianLab', title: 'Tiempo de primer paso', params: { modo: 'primer-paso' } },
];
