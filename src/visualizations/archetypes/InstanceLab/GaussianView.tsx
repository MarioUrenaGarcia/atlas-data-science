import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { LabeledPoint } from '../../../lib/ml/datasets.ts';
import {
  bayesErrorOnGrid,
  fitGaussianClassifier,
  gaussianPosteriors,
  gaussianPredict,
  type CovarianceKind,
  type GaussianClass,
} from '../../../lib/ml/naiveBayes.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassifierPlane } from '../LinearClassifierLab/ClassifierPlane.tsx';
import { planeDomain } from '../LinearClassifierLab/data.ts';
import styles from './InstanceLab.module.css';
import type { ModeConfig } from './schema.ts';

type Scenario = 'iguales' | 'distintas' | 'correlacionadas';

const SCENARIO_LABELS: Record<Scenario, string> = {
  iguales: 'Covarianzas iguales y esféricas',
  distintas: 'Covarianzas distintas',
  correlacionadas: 'Variables correlacionadas, misma covarianza',
};

const KIND_LABELS: Record<CovarianceKind, string> = {
  separada: 'QDA: una covarianza por clase',
  compartida: 'LDA: covarianza común',
  diagonal: 'Bayes ingenuo gaussiano: covarianza diagonal',
};

/** True class densities of each scenario, with equal priors. */
function trueClasses(scenario: Scenario): GaussianClass[] {
  switch (scenario) {
    case 'iguales':
      return [
        { mean: { x: -1.2, y: -0.4 }, covariance: [1, 0, 1], prior: 0.5 },
        { mean: { x: 1.2, y: 0.4 }, covariance: [1, 0, 1], prior: 0.5 },
      ];
    case 'distintas':
      return [
        { mean: { x: -1, y: 0 }, covariance: [0.4, 0, 0.4], prior: 0.5 },
        { mean: { x: 1, y: 0.3 }, covariance: [2.5, 0.6, 1.6], prior: 0.5 },
      ];
    case 'correlacionadas':
      return [
        { mean: { x: -0.8, y: 0.8 }, covariance: [1.5, 1.2, 1.5], prior: 0.5 },
        { mean: { x: 0.8, y: -0.8 }, covariance: [1.5, 1.2, 1.5], prior: 0.5 },
      ];
  }
}

/** Class model of a label, falling back to the first class. */
function pick(classes: readonly GaussianClass[], label: number): GaussianClass {
  const fallback: GaussianClass = { mean: { x: 0, y: 0 }, covariance: [1, 0, 1], prior: 0.5 };
  return classes[label] ?? classes[0] ?? fallback;
}

/** Draw from a bivariate normal through its Cholesky factor. */
function sampleClass(g: GaussianClass, label: number, random: Random): LabeledPoint {
  const [a, b, c] = g.covariance;
  const l11 = Math.sqrt(a);
  const l21 = b / l11;
  const l22 = Math.sqrt(Math.max(1e-12, c - l21 * l21));
  const z1 = random.normal();
  const z2 = random.normal();
  return { x: g.mean.x + l11 * z1, y: g.mean.y + l21 * z1 + l22 * z2, label };
}

/** Points of the ellipse at two standard deviations of a covariance [[a, b], [b, c]]. */
function ellipsePath(g: GaussianClass, x: (v: number) => number, y: (v: number) => number): string {
  const [a, b, c] = g.covariance;
  const trace = a + c;
  const gap = Math.sqrt(((a - c) / 2) ** 2 + b * b);
  const l1 = trace / 2 + gap;
  const l2 = Math.max(1e-9, trace / 2 - gap);
  const angle = Math.abs(b) < 1e-12 ? (a >= c ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  const steps = 64;
  return (
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (2 * Math.PI * i) / steps;
      const u = 2 * Math.sqrt(l1) * Math.cos(t);
      const v = 2 * Math.sqrt(l2) * Math.sin(t);
      const px = g.mean.x + u * Math.cos(angle) - v * Math.sin(angle);
      const py = g.mean.y + u * Math.sin(angle) + v * Math.cos(angle);
      return `${i === 0 ? 'M' : 'L'} ${x(px)} ${y(py)}`;
    }).join(' ') + ' Z'
  );
}

const STEP_LABELS = [
  'Datos',
  'Medias de cada clase',
  'Covarianzas estimadas',
  'Regiones de decisión',
];
const STEPS_PER_SECOND = 0.8;
const TEST_SIZE = 4000;
const GRID_CELLS = 140;

interface GaussianViewProps {
  config: ModeConfig<'gaussiano'>;
  title: string;
  seed: number;
}

/**
 * Generative classifiers with a normal per class. The animation estimates the
 * class means, then the covariances (drawn as ellipses at two standard
 * deviations) and finally the regions where each posterior is largest. With a
 * shared covariance (LDA) the boundary is a line; with one per class (QDA) it
 * is a conic; with diagonal covariances (naive Bayes) the ellipses are
 * aligned with the axes. The Bayes optimal rule uses the true densities.
 */
export function GaussianView({ config, title, seed: initialSeed }: GaussianViewProps) {
  const optimal = config.optimo ?? false;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'escenario',
        label: 'Escenario',
        options: (['iguales', 'distintas', 'correlacionadas'] as const).map((value) => ({
          value,
          label: SCENARIO_LABELS[value],
        })),
        default: config.escenario ?? 'distintas',
      },
      {
        type: 'select',
        key: 'covarianza',
        label: 'Modelo',
        options: (['separada', 'compartida', 'diagonal'] as const).map((value) => ({
          value,
          label: KIND_LABELS[value],
        })),
        default: config.covarianza ?? 'separada',
      },
      {
        type: 'number',
        key: 'puntos',
        label: 'Puntos',
        symbol: 'n',
        min: 20,
        max: 300,
        step: 10,
        default: config.puntos ?? 120,
      },
    ],
    [config.escenario, config.covarianza, config.puntos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const scenario = values.escenario as Scenario;
  const kind = values.covarianza as CovarianceKind;
  const count = Number(values.puntos);
  const seed = useSeed(initialSeed);

  const truth = useMemo(() => trueClasses(scenario), [scenario]);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, (_, i) => sampleClass(pick(truth, i % 2), i % 2, random));
  }, [seed.seed, count, truth]);
  const fitted = useMemo(() => fitGaussianClassifier(data, 2, kind), [data, kind]);
  const model = optimal ? truth : fitted;
  const domain = useMemo(() => planeDomain(data), [data]);
  const bayesError = useMemo(
    () =>
      bayesErrorOnGrid(
        truth,
        [domain.x[0] - 3, domain.x[1] + 3, domain.y[0] - 3, domain.y[1] + 3],
        GRID_CELLS,
      ),
    [truth, domain],
  );
  const testError = useMemo(() => {
    const random = new Random(seed.seed + 7);
    let errors = 0;
    for (let i = 0; i < TEST_SIZE; i += 1) {
      const p = sampleClass(pick(truth, i % 2), i % 2, random);
      if (gaussianPredict(model, p) !== p.label) errors += 1;
    }
    return errors / TEST_SIZE;
  }, [seed.seed, truth, model]);
  const trainError =
    data.filter((p) => gaussianPredict(model, p) !== p.label).length / Math.max(1, data.length);

  const { index, playback } = useStepTimeline({
    count: STEP_LABELS.length - 1,
    labels: STEP_LABELS,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${scenario}|${kind}|${count}|${optimal}`,
  });
  const f = (v: number, d = 3) => formatNumber(v, d);
  const name = optimal ? 'Clasificador de Bayes óptimo' : KIND_LABELS[kind];
  const errors = new Set(
    index >= 3 ? data.flatMap((p, i) => (gaussianPredict(model, p) === p.label ? [] : [i])) : [],
  );

  const header = optimal
    ? `\\hat{y}(\\mathbf{x}) = \\arg\\max_k\\, \\pi_k\\, f_k(\\mathbf{x}), \\qquad \\text{error de Bayes} = ${f(bayesError)}`
    : `P(Y = k \\mid \\mathbf{x}) \\propto \\pi_k\\, \\mathcal{N}(\\mathbf{x}; \\hat{\\boldsymbol{\\mu}}_k, \\hat{\\boldsymbol{\\Sigma}}_k), \\qquad \\text{error de prueba} = ${f(testError)} \\ \\text{vs Bayes } ${f(bayesError)}`;
  const description =
    `${name} en el escenario ${SCENARIO_LABELS[scenario].toLowerCase()}, paso: ${STEP_LABELS[index]?.toLowerCase()}. ` +
    `Error de entrenamiento ${f(trainError)}, error en ${TEST_SIZE} puntos nuevos ${f(testError)} y error de Bayes ${f(bayesError)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Paso', value: STEP_LABELS[index] ?? '' },
        {
          label: 'Modelo',
          value: optimal ? 'densidades verdaderas' : (KIND_LABELS[kind].split(':')[0] ?? ''),
        },
        { label: 'Error de entrenamiento', value: f(trainError), color: DATA_COLORS.secondary },
        { label: 'Error en datos nuevos', value: f(testError), color: DATA_COLORS.primary },
        {
          label: 'Error de Bayes (mínimo posible)',
          value: f(bayesError),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Clase 1', color: seriesColor(0), shape: 'circle' },
        { label: 'Clase 2', color: seriesColor(1), shape: 'circle' },
        { label: 'Elipse de dos desviaciones', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Media estimada', color: DATA_COLORS.text, shape: 'square' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>{name}</p>
      <ClassifierPlane
        points={data}
        domain={domain}
        region={index >= 3 ? (px, py) => gaussianPredict(model, { x: px, y: py }) : null}
        regionStrength={(px, py) => {
          const post = gaussianPosteriors(model, { x: px, y: py });
          return Math.abs((post[0] ?? 0) - (post[1] ?? 0));
        }}
        ringed={errors}
        label={description}
      >
        {({ x, y }) => (
          <g>
            {index >= 2 &&
              model.map((g, k) => (
                <path
                  key={`e${k}`}
                  d={ellipsePath(g, x, y)}
                  fill="none"
                  stroke={seriesColor(k)}
                  strokeWidth={2.5}
                />
              ))}
            {index >= 1 &&
              model.map((g, k) => (
                <rect
                  key={`m${k}`}
                  x={x(g.mean.x) - 6}
                  y={y(g.mean.y) - 6}
                  width={12}
                  height={12}
                  fill={seriesColor(k)}
                  stroke={DATA_COLORS.text}
                  strokeWidth={2}
                />
              ))}
          </g>
        )}
      </ClassifierPlane>
    </VizFrame>
  );
}
