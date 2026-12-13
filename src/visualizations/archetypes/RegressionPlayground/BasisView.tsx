import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { truncatedPowerBasis } from '../../../lib/regression/extensions.ts';
import { ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { curvedTruth, legendreBasis } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const X_RANGE: [number, number] = [0, 10];
const MAX_DEGREE = 10;
const MAX_KNOTS = 12;
const TEST_POINTS = 1000;
/** Mixed into the seed so the test sample is independent of the training one. */
const TEST_SALT = 0x7e57;
const STEPS_PER_SECOND = 1;
const f3 = (x: number) => formatNumber(x, 3);

interface BasisViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  kind: 'polinomial' | 'splines';
}

/**
 * Linear regression on a basis of functions of x: powers of x for a
 * polynomial, or cubic pieces joined at knots for a regression spline. The
 * model stays linear in the coefficients, so least squares still applies.
 * The reproduction raises the degree or the number of knots one step at a
 * time; the training error always falls, while the error on new data
 * falls and then rises once the curve starts to follow the noise.
 */
export function BasisView({ config, conceptId, title, kind }: BasisViewProps) {
  const names = { x: config.nombres?.x ?? 'x', y: config.nombres?.y ?? 'y' };
  const polynomial = kind === 'polinomial';
  const maxComplexity = polynomial ? MAX_DEGREE : MAX_KNOTS;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('complejidad', polynomial ? 'Grado del polinomio' : 'Número de nodos', polynomial ? 'd' : 'K', polynomial ? 1 : 0, maxComplexity, 1, initial.complejidad ?? (polynomial ? 3 : 4), 0),
      num('n', 'Número de observaciones', 'n', 15, 200, 1, initial.n ?? 40, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.2, 4, 0.1, initial.ruido ?? 1.5, 1),
    ],
    [polynomial, maxComplexity, initial.complejidad, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const target = Number(v.complejidad);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const train = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => {
      const x = random.uniform(...X_RANGE);
      return { x, y: curvedTruth(x) + random.normal(0, sigma) };
    });
  }, [seed.seed, n, sigma]);
  const test = useMemo(() => {
    const random = new Random((seed.seed ^ TEST_SALT) >>> 0);
    return Array.from({ length: TEST_POINTS }, () => {
      const x = random.uniform(...X_RANGE);
      return { x, y: curvedTruth(x) + random.normal(0, sigma) };
    });
  }, [seed.seed, sigma]);
  const minimum = polynomial ? 1 : 0;
  const { index, playback } = useStepTimeline({
    count: target - minimum,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${sigma}|${target}`,
    autoplay: false,
    startAtEnd: true,
  });
  const complexity = minimum + index;
  // Splines use x rescaled to [0, 1]; polynomials use Legendre polynomials on [-1, 1], which span
  // the same functions as the powers of x but keep the normal equations well conditioned at degree 10.
  const scale = (x: number) => (x - X_RANGE[0]) / (X_RANGE[1] - X_RANGE[0]);
  const knots = useMemo(() => Array.from({ length: complexity }, (_, k) => (k + 1) / (complexity + 1)), [complexity]);
  const basis = (x: number) => (polynomial ? legendreBasis(2 * scale(x) - 1, complexity) : truncatedPowerBasis(scale(x), knots, 3));
  const fit = ols(train.map((p) => basis(p.x)), train.map((p) => p.y), true);
  const predict = (x: number) => basis(x).reduce((s, b, j) => s + b * (fit?.coefficients[j] ?? 0), 0);
  const mse = (data: readonly { x: number; y: number }[]) => data.reduce((s, p) => s + (p.y - predict(p.x)) ** 2, 0) / data.length;
  const trainError = fit ? mse(train) : NaN;
  const testError = fit ? mse(test) : NaN;
  const coefficients = fit?.coefficients.length ?? 0;
  const ys = train.map((p) => p.y);
  const yDomain: [number, number] = [Math.min(...ys) - 3, Math.max(...ys) + 3];
  const label = polynomial ? `grado ${complexity}` : `${complexity} nodos`;
  const description = fit
    ? `${polynomial ? 'Polinomio' : 'Spline cúbico'} de ${label}, con ${coefficients} coeficientes ajustados a ${n} observaciones. ` +
      `Error cuadrático medio de entrenamiento ${f3(trainError)} y en ${TEST_POINTS} datos nuevos ${f3(testError)}; el ruido solo aporta ${f3(sigma * sigma)}.`
    : `Con ${coefficients} coeficientes y ${n} observaciones el ajuste no tiene solución única.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: polynomial ? 'Grado' : 'Nodos', value: String(complexity) },
        { label: 'Coeficientes', value: String(coefficients) },
        { label: 'Error de entrenamiento', value: fit ? f3(trainError) : 'no definido', color: DATA_COLORS.primary },
        { label: 'Error en datos nuevos', value: fit ? f3(testError) : 'no definido', color: DATA_COLORS.secondary },
        { label: 'Piso del ruido σ²', value: f3(sigma * sigma) },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Curva ajustada', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Curva verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
        ...(polynomial ? [] : [{ label: 'Nodos', color: DATA_COLORS.muted, shape: 'dashed' as const }]),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          polynomial
            ? `\\hat{y} = \\sum_{k=0}^{${complexity}} b_k\\,x^k,\\qquad \\text{ECM}_{\\text{ent}} = ${f3(trainError)},\\ \\text{ECM}_{\\text{nuevos}} = ${f3(testError)}`
            : `\\hat{y} = \\sum_{k=0}^{3} b_k x^k + \\sum_{j=1}^{${complexity}} c_j (x - \\kappa_j)_+^3,\\qquad \\text{ECM}_{\\text{nuevos}} = ${f3(testError)}`
        }
      />
      <FunctionPlot
        xDomain={X_RANGE}
        yDomain={yDomain}
        aspect={0.6}
        xLabel={names.x}
        label={description}
        curves={[
          { f: curvedTruth, color: DATA_COLORS.tertiary, width: 1.5, dashed: true },
          ...(fit ? [{ f: predict, color: DATA_COLORS.secondary, width: 2.5 }] : []),
        ]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {!polynomial &&
              knots.map((k) => {
                const position = X_RANGE[0] + k * (X_RANGE[1] - X_RANGE[0]);
                return <line key={k} x1={x(position)} x2={x(position)} y1={y(yDomain[0])} y2={y(yDomain[1])} stroke={DATA_COLORS.muted} strokeDasharray="3 4" />;
              })}
            {train.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={3.5} fill={DATA_COLORS.primary} fillOpacity={0.75} />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
