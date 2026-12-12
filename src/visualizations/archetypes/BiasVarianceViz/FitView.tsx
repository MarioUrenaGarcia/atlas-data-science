import { useMemo } from 'react';
import { TARGET_FUNCTIONS, type TargetFunctionId } from '../../../lib/ml/datasets.ts';
import { fitPolynomial, meanSquaredError, predict } from '../../../lib/ml/regression.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { splitData, TARGET_LABELS, UNIT } from './common.ts';
import { Dots } from './Dots.tsx';
import type { BiasVarianceConfig } from './schema.ts';

const MAX_DEGREE = 15;
const DEGREES_PER_SECOND = 1.2;
const Y_DOMAIN: [number, number] = [-2, 2];

interface FitViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

/**
 * Polynomial of degree d fitted by least squares to noisy samples of a
 * known function. Low degrees miss the shape (underfitting), high degrees
 * chase the noise (overfitting): the training error keeps falling while
 * the error on fresh data rises. Optional ridge penalty tames the high
 * degrees. Playback raises the degree one step at a time.
 */
export function FitView({ config, conceptId, title }: FitViewProps) {
  const initial = config.valores ?? {};
  const target: TargetFunctionId = config.objetivo ?? 'seno';
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('grado', 'Grado del polinomio', 'd', 0, MAX_DEGREE, 1, initial.grado ?? 3, 0),
      num('n', 'Puntos de entrenamiento', 'n', 5, 60, 1, initial.n ?? 15, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.3, 2),
      num('logLambda', 'Penalización ridge (log₁₀ λ; -8 es casi nula)', 'log λ', -8, 1, 0.5, initial.logLambda ?? -8, 1),
    ],
    [initial.grado, initial.n, initial.ruido, initial.logLambda],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const degree = Number(v.grado);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const lambda = Number(v.logLambda) <= -8 ? 0 : 10 ** Number(v.logLambda);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => splitData(seed.seed, target, n, sigma), [seed.seed, target, n, sigma]);
  const fit = useMemo(
    () => fitPolynomial(data.train.x, data.train.y, degree, UNIT, lambda),
    [data, degree, lambda],
  );
  const curve = (x: number) => predict(fit, x);
  const trainError = meanSquaredError(curve, data.train.x, data.train.y);
  const testError = meanSquaredError(curve, data.test.x, data.test.y);
  const playback = usePlayback({
    step: () => parameters.set('grado', Math.min(MAX_DEGREE, degree + 1)),
    reset: () => parameters.set('grado', 0),
    rate: DEGREES_PER_SECOND,
    done: degree >= MAX_DEGREE,
    autoplay: false,
  });
  // The degree with the lowest test error on this data set anchors the diagnosis.
  const bestDegree = useMemo(() => {
    let best = 0;
    let bestError = Infinity;
    for (let d = 0; d <= MAX_DEGREE; d += 1) {
      const candidate = fitPolynomial(data.train.x, data.train.y, d, UNIT, lambda);
      const error = meanSquaredError((x) => predict(candidate, x), data.test.x, data.test.y);
      if (error < bestError - 1e-12) {
        best = d;
        bestError = error;
      }
    }
    return best;
  }, [data, lambda]);
  const regime =
    degree < bestDegree
      ? 'subajuste: más simple que el mejor grado'
      : degree > bestDegree
        ? 'sobreajuste: más flexible que el mejor grado'
        : 'el mejor grado en prueba';
  const description =
    `Polinomio de grado ${degree} ajustado a ${n} puntos de ${TARGET_LABELS[target].label} con ruido σ = ${formatNumber(sigma, 2)}` +
    `${lambda > 0 ? ` y λ = ${formatNumber(lambda, 4)}` : ''}. Error cuadrático medio de entrenamiento ${formatNumber(trainError, 3)} y de prueba ${formatNumber(testError, 3)}: ${regime}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Parámetros d + 1', value: String(degree + 1) },
        { label: 'ECM de entrenamiento', value: formatNumber(trainError, 3), color: DATA_COLORS.primary },
        { label: 'ECM de prueba', value: formatNumber(testError, 3), color: DATA_COLORS.secondary },
        { label: 'Brecha prueba menos entrenamiento', value: formatNumber(testError - trainError, 3) },
        { label: 'Ruido irreducible σ²', value: formatNumber(sigma * sigma, 3) },
        { label: 'Mejor grado en prueba', value: String(bestDegree) },
        { label: 'Diagnóstico', value: regime },
      ]}
      legend={[
        { label: 'Entrenamiento', color: DATA_COLORS.primary },
        { label: 'Prueba', color: DATA_COLORS.light },
        { label: 'Función verdadera', color: DATA_COLORS.text, shape: 'dashed' as const },
        { label: 'Polinomio ajustado', color: DATA_COLORS.secondary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat f(x) = \\sum_{j=0}^{${degree}} w_j P_j(x),\\quad \\widehat{\\text{ECM}}_{\\text{ent}} = ${formatNumber(trainError, 3)},\\quad \\widehat{\\text{ECM}}_{\\text{prueba}} = ${formatNumber(testError, 3)}`}
      />
      <FunctionPlot
        xDomain={UNIT}
        yDomain={Y_DOMAIN}
        label={description}
        curves={[
          { f: TARGET_FUNCTIONS[target], color: DATA_COLORS.text, dashed: true, width: 1.5 },
          { f: curve, color: DATA_COLORS.secondary, width: 2.5 },
        ]}
        background={(scales) => (
          <Dots scales={scales} data={data.test} color={DATA_COLORS.light} radius={2} opacity={0.5} />
        )}
      >
        {(scales) => <Dots scales={scales} data={data.train} color={DATA_COLORS.primary} />}
      </FunctionPlot>
    </VizFrame>
  );
}
