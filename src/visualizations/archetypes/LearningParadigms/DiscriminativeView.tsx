import { useCallback, useMemo } from 'react';
import {
  fitGaussianClasses,
  fitLogistic,
  gaussianPosterior,
  logisticProbability,
  type GaussianClassModel,
} from '../../../lib/ml/classifiers.ts';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import type { PlotScales } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { ClassPlane } from './ClassPlane.tsx';
import { PLANE_DOMAINS, planeData } from './planeData.ts';
import type { ParadigmsConfig } from './schema.ts';

const SEPARATION = 2.5;
const MAX_ROUNDS = 150;
const ROUNDS_PER_SECOND = 2;
const INITIAL_ROUNDS = 3;
const TEST_SIZE = 1000;
const TEST_SALT = 0x44d1;
const LOGISTIC_STEPS = 400;
const LOGISTIC_RATE = 0.5;
const ELLIPSE_POINTS = 48;

/** Line a x + b y + c = 0 drawn across the plotted area; the plot clips it. */
function BoundaryLine({ scales, a, b, c, color, dashed }: { scales: PlotScales; a: number; b: number; c: number; color: string; dashed?: boolean }) {
  const [x0, x1] = scales.x.domain() as [number, number];
  const [y0, y1] = scales.y.domain() as [number, number];
  let ends: [number, number][];
  if (Math.abs(b) > Math.abs(a)) {
    ends = [x0, x1].map((x) => [x, -(a * x + c) / b]);
  } else {
    ends = [y0, y1].map((y) => [-(b * y + c) / a, y]);
  }
  const [p, q] = ends;
  if (!p || !q) return null;
  return (
    <line
      x1={scales.x(p[0])}
      y1={scales.y(p[1])}
      x2={scales.x(q[0])}
      y2={scales.y(q[1])}
      stroke={color}
      strokeWidth={2.5}
      strokeDasharray={dashed ? '6 4' : undefined}
    />
  );
}

/** One standard deviation contour of the shared covariance around a mean. */
function ellipsePath(scales: PlotScales, model: GaussianClassModel, which: 0 | 1): string {
  const [a, b, c] = model.covariance;
  const trace = a + c;
  const det = a * c - b * b;
  const l1 = trace / 2 + Math.sqrt(Math.max(0, (trace * trace) / 4 - det));
  const l2 = trace / 2 - Math.sqrt(Math.max(0, (trace * trace) / 4 - det));
  const angle = Math.abs(b) < 1e-12 ? (a >= c ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  const m = model.means[which];
  return Array.from({ length: ELLIPSE_POINTS + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / ELLIPSE_POINTS;
    const u = Math.sqrt(Math.max(0, l1)) * Math.cos(t);
    const w = Math.sqrt(Math.max(0, l2)) * Math.sin(t);
    const x = m.x + u * Math.cos(angle) - w * Math.sin(angle);
    const y = m.y + u * Math.sin(angle) + w * Math.cos(angle);
    return `${i === 0 ? 'M' : 'L'}${scales.x(x)},${scales.y(y)}`;
  }).join(' ');
}

interface DiscriminativeViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Two ways of building a classifier from the same examples. The
 * generative model learns how each class produces its points (a normal
 * per class, drawn as ellipses) and applies Bayes' rule; the
 * discriminative model, logistic regression, learns only the boundary.
 * With few examples the generative assumptions help when they are right;
 * with many, both approach the Bayes optimal boundary.
 */
export function DiscriminativeView({ config, conceptId, title }: DiscriminativeViewProps) {
  const domain = PLANE_DOMAINS.gaussianas;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [num('dispersion', 'Desviación de cada clase', 's', 0.5, 2, 0.1, initial.dispersion ?? 1, 1)],
    [initial.dispersion],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const sd = Number(v.dispersion);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback((random: Random) => planeData('gaussianas', random, 2, sd), [sd]);
  const { samples, playback } = useSamples(seed, `dg|${sd}`, draw, {
    max: MAX_ROUNDS,
    rate: ROUNDS_PER_SECOND,
    initial: initial.pares ?? INITIAL_ROUNDS,
  });
  const train = useMemo(() => samples.flat(), [samples]);
  const test = useMemo(() => planeData('gaussianas', new Random((seed.seed ^ TEST_SALT) >>> 0), TEST_SIZE, sd), [seed.seed, sd]);
  const logistic = useMemo(() => fitLogistic(train, LOGISTIC_STEPS, LOGISTIC_RATE), [train]);
  const generative = useMemo(() => fitGaussianClasses(train), [train]);
  const errorOf = (classify: (p: { x: number; y: number }) => number) =>
    test.filter((p) => (classify(p) >= 0.5 ? 1 : 0) !== p.label).length / test.length;
  const logisticError = errorOf((p) => logisticProbability(logistic, p));
  const generativeError = errorOf((p) => gaussianPosterior(generative, p));
  // The classes are N((-d/2, -d/6), s^2 I) and N((d/2, d/6), s^2 I): the Bayes error is Phi(-Delta / 2).
  const delta = Math.hypot(SEPARATION, SEPARATION / 3) / sd;
  const bayesError = normal(0, 1).cdf(-delta / 2);
  const [a, b, c] = generative.covariance;
  const det = a * c - b * b;
  const diff = { x: generative.means[1].x - generative.means[0].x, y: generative.means[1].y - generative.means[0].y };
  const wg = { x: (c * diff.x - b * diff.y) / det, y: (-b * diff.x + a * diff.y) / det };
  const mid = { x: (generative.means[0].x + generative.means[1].x) / 2, y: (generative.means[0].y + generative.means[1].y) / 2 };
  const prior = Math.min(1 - 1e-9, Math.max(1e-9, generative.prior1));
  const cg = -(wg.x * mid.x + wg.y * mid.y) + Math.log(prior / (1 - prior));
  const description =
    `${train.length} ejemplos de entrenamiento. Error en ${TEST_SIZE} puntos nuevos: regresión logística ${formatProbability(logisticError)}, ` +
    `modelo generativo ${formatProbability(generativeError)}; el error de Bayes, el mínimo posible, es ${formatProbability(bayesError)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Ejemplos de entrenamiento', value: String(train.length) },
        { label: 'Error: discriminativo (logística)', value: formatProbability(logisticError), color: DATA_COLORS.tertiary },
        { label: 'Error: generativo (normales por clase)', value: formatProbability(generativeError), color: DATA_COLORS.quaternary },
        { label: 'Error de Bayes', value: formatProbability(bayesError) },
        { label: 'Parámetros que estima cada uno', value: 'logística 3, generativo 7' },
      ]}
      legend={[
        { label: 'Frontera discriminativa', color: DATA_COLORS.tertiary, shape: 'line' as const },
        { label: 'Frontera generativa y sus elipses', color: DATA_COLORS.quaternary, shape: 'line' as const },
        { label: 'Frontera de Bayes', color: DATA_COLORS.text, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{discriminativo: } P(y \\mid \\mathbf{x}) \\text{ directo},\\ \\text{error } ${formatNumber(logisticError, 3)};\\quad \\text{generativo: } p(\\mathbf{x} \\mid y) P(y),\\ \\text{error } ${formatNumber(generativeError, 3)};\\quad \\text{Bayes } ${formatNumber(bayesError, 3)}`}
      />
      <ClassPlane xDomain={domain.x} yDomain={domain.y} label={description} points={train}>
        {(scales) => (
          <g aria-hidden="true">
            <path d={ellipsePath(scales, generative, 0)} fill="none" stroke={DATA_COLORS.quaternary} strokeWidth={1.5} strokeOpacity={0.8} />
            <path d={ellipsePath(scales, generative, 1)} fill="none" stroke={DATA_COLORS.quaternary} strokeWidth={1.5} strokeOpacity={0.8} />
            <BoundaryLine scales={scales} a={SEPARATION} b={SEPARATION / 3} c={0} color={DATA_COLORS.text} dashed />
            <BoundaryLine scales={scales} a={logistic.w[1]} b={logistic.w[2]} c={logistic.w[0]} color={DATA_COLORS.tertiary} />
            <BoundaryLine scales={scales} a={wg.x} b={wg.y} c={cg} color={DATA_COLORS.quaternary} />
          </g>
        )}
      </ClassPlane>
    </VizFrame>
  );
}
