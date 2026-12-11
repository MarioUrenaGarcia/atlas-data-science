import { useCallback, useMemo } from 'react';
import { regressionData, TARGET_FUNCTIONS, type TargetFunctionId } from '../../../lib/ml/datasets.ts';
import { fitPolynomial, predict } from '../../../lib/ml/regression.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { interpolate, TARGET_LABELS, UNIT } from './common.ts';
import type { BiasVarianceConfig } from './schema.ts';

const GRID = 61;
const MAX_SETS = 200;
const SETS_PER_SECOND = 3;
const QUICK_SETS = 25;
const INITIAL_SETS = 5;
const SHOWN_FITS = 40;
const Y_DOMAIN: [number, number] = [-2, 2];
const GRID_X = Array.from({ length: GRID }, (_, i) => i / (GRID - 1));

interface DecompositionViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

/**
 * Many training sets from the same process, one fitted polynomial per set.
 * The average of the fits against the true function is the bias; the
 * spread of the fits around their average is the variance. Their sum plus
 * the noise is the expected test error, so lowering one term by changing
 * the degree raises the other.
 */
export function DecompositionView({ config, conceptId, title }: DecompositionViewProps) {
  const initial = config.valores ?? {};
  const target: TargetFunctionId = config.objetivo ?? 'seno';
  const f = TARGET_FUNCTIONS[target];
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('grado', 'Grado del polinomio', 'd', 0, 12, 1, initial.grado ?? 1, 0),
      num('n', 'Puntos por conjunto', 'n', 8, 60, 1, initial.n ?? 20, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.3, 2),
    ],
    [initial.grado, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const degree = Number(v.grado);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): number[] => {
      const data = regressionData(random, f, n, sigma);
      const fit = fitPolynomial(data.x, data.y, degree, UNIT);
      return GRID_X.map((x) => predict(fit, x));
    },
    [f, n, sigma, degree],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${target}|${degree}|${n}|${sigma}`, draw, {
    max: MAX_SETS,
    rate: SETS_PER_SECOND,
    initial: INITIAL_SETS,
  });
  const count = Math.max(1, samples.length);
  const meanFit = GRID_X.map((_, j) => samples.reduce((s, fit) => s + (fit[j] ?? 0), 0) / count);
  const biasSquared = GRID_X.reduce((s, x, j) => s + ((meanFit[j] ?? 0) - f(x)) ** 2, 0) / GRID;
  const variance =
    samples.length < 2
      ? 0
      : GRID_X.reduce(
          (s, _, j) =>
            s + samples.reduce((t, fit) => t + ((fit[j] ?? 0) - (meanFit[j] ?? 0)) ** 2, 0) / (samples.length - 1),
          0,
        ) / GRID;
  const noise = sigma * sigma;
  const total = biasSquared + variance + noise;
  const description =
    `${samples.length} conjuntos de ${n} puntos de ${TARGET_LABELS[target].label}, un polinomio de grado ${degree} por conjunto. ` +
    `Sesgo al cuadrado ${formatNumber(biasSquared, 4)}, varianza ${formatNumber(variance, 4)}, ruido ${formatNumber(noise, 4)}: error esperado ${formatNumber(total, 4)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_SETS} onClick={() => stepMany(QUICK_SETS)} />}
      readouts={[
        { label: 'Conjuntos de entrenamiento', value: String(samples.length) },
        { label: 'Sesgo² promedio en x', value: formatNumber(biasSquared, 4), color: DATA_COLORS.secondary },
        { label: 'Varianza promedio en x', value: formatNumber(variance, 4), color: DATA_COLORS.primary },
        { label: 'Ruido σ²', value: formatNumber(noise, 4) },
        { label: 'Error de prueba esperado', value: formatNumber(total, 4) },
      ]}
      legend={[
        { label: 'Ajustes de cada conjunto', color: DATA_COLORS.light, shape: 'line' as const },
        { label: 'Promedio de los ajustes', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Función verdadera', color: DATA_COLORS.text, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\mathbb{E}\\big[(Y - \\hat f(x))^2\\big] = \\underbrace{${formatNumber(biasSquared, 3)}}_{\\text{sesgo}^2} + \\underbrace{${formatNumber(variance, 3)}}_{\\text{varianza}} + \\underbrace{${formatNumber(noise, 3)}}_{\\sigma^2} = ${formatNumber(total, 3)}`}
      />
      <FunctionPlot
        xDomain={UNIT}
        yDomain={Y_DOMAIN}
        label={description}
        curves={[
          ...samples.slice(-SHOWN_FITS).map((fit) => ({
            f: interpolate(GRID_X, fit),
            color: DATA_COLORS.light,
            width: 1,
          })),
          { f, color: DATA_COLORS.text, dashed: true, width: 2 },
          { f: interpolate(GRID_X, meanFit), color: DATA_COLORS.secondary, width: 3 },
        ]}
      />
    </VizFrame>
  );
}
