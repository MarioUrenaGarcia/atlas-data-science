import { useMemo, useState } from 'react';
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
import { interpolate, splitData, UNIT } from './common.ts';
import { Dots } from './Dots.tsx';
import type { BiasVarianceConfig } from './schema.ts';

const LOG_MIN = -8;
const LOG_MAX = 2;
const LOG_STEP = 0.25;
const STEPS_PER_SECOND = 3;
const Y_FIT: [number, number] = [-2, 2];

interface RegularizationViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

/**
 * A flexible polynomial with a ridge penalty lambda |w|^2. Small lambda
 * leaves the wiggles of overfitting; large lambda flattens the fit toward
 * a constant. The test error against log lambda has its own U: the penalty
 * is a continuous knob of capacity, unlike the discrete degree.
 */
export function RegularizationView({ config, conceptId, title }: RegularizationViewProps) {
  const initial = config.valores ?? {};
  const target: TargetFunctionId = config.objetivo ?? 'seno';
  const [view, setView] = useState<string>(config.vista ?? 'ajuste');
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('logLambda', 'Penalización (log₁₀ λ)', 'log λ', LOG_MIN, LOG_MAX, LOG_STEP, initial.logLambda ?? -8, 2),
      num('grado', 'Grado del polinomio', 'd', 3, 15, 1, initial.grado ?? 12, 0),
      num('n', 'Puntos de entrenamiento', 'n', 8, 60, 1, initial.n ?? 15, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.3, 2),
    ],
    [initial.logLambda, initial.grado, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const logLambda = Number(v.logLambda);
  const lambda = 10 ** logLambda;
  const degree = Number(v.grado);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => splitData(seed.seed, target, n, sigma), [seed.seed, target, n, sigma]);
  const path = useMemo(() => {
    const logs: number[] = [];
    const train: number[] = [];
    const test: number[] = [];
    for (let k = LOG_MIN; k <= LOG_MAX + 1e-9; k += LOG_STEP) {
      const fit = fitPolynomial(data.train.x, data.train.y, degree, UNIT, 10 ** k);
      const f = (x: number) => predict(fit, x);
      logs.push(k);
      train.push(meanSquaredError(f, data.train.x, data.train.y));
      test.push(meanSquaredError(f, data.test.x, data.test.y));
    }
    return { logs, train, test };
  }, [data, degree]);
  const fit = useMemo(
    () => fitPolynomial(data.train.x, data.train.y, degree, UNIT, lambda),
    [data, degree, lambda],
  );
  const curve = (x: number) => predict(fit, x);
  const trainError = meanSquaredError(curve, data.train.x, data.train.y);
  const testError = meanSquaredError(curve, data.test.x, data.test.y);
  const weightNorm = Math.hypot(...fit.weights.slice(1));
  const bestIndex = path.test.indexOf(Math.min(...path.test));
  const bestLog = path.logs[bestIndex] ?? 0;
  const yMax = Math.max(1.2 * (path.test[path.test.length - 1] ?? 1), 3 * Math.min(...path.test));
  const playback = usePlayback({
    step: () => parameters.set('logLambda', Math.min(LOG_MAX, logLambda + LOG_STEP)),
    reset: () => parameters.set('logLambda', LOG_MIN),
    rate: STEPS_PER_SECOND,
    done: logLambda >= LOG_MAX,
    autoplay: false,
  });
  const description =
    `Polinomio de grado ${degree} con λ = 10^${formatNumber(logLambda, 2)} sobre ${n} puntos. ` +
    `Error de entrenamiento ${formatNumber(trainError, 3)}, de prueba ${formatNumber(testError, 3)}; norma de los coeficientes ${formatNumber(weightNorm, 2)}. ` +
    `El menor error de prueba se logra con log₁₀ λ = ${formatNumber(bestLog, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      views={{
        options: [
          { value: 'ajuste', label: 'Ajuste penalizado' },
          { value: 'curva', label: 'Error contra λ' },
        ],
        value: view,
        onChange: setView,
      }}
      readouts={[
        { label: 'λ', value: formatNumber(lambda, 6) },
        { label: 'ECM de entrenamiento', value: formatNumber(trainError, 3), color: DATA_COLORS.primary },
        { label: 'ECM de prueba', value: formatNumber(testError, 3), color: DATA_COLORS.secondary },
        { label: 'Norma ‖w‖ sin la constante', value: formatNumber(weightNorm, 2) },
        { label: 'Mejor log₁₀ λ en prueba', value: formatNumber(bestLog, 2) },
      ]}
      legend={
        view === 'ajuste'
          ? [
              { label: 'Entrenamiento', color: DATA_COLORS.primary },
              { label: 'Función verdadera', color: DATA_COLORS.text, shape: 'dashed' as const },
              { label: 'Ajuste penalizado', color: DATA_COLORS.secondary, shape: 'line' as const },
            ]
          : [
              { label: 'Error de entrenamiento', color: DATA_COLORS.primary, shape: 'line' as const },
              { label: 'Error de prueba', color: DATA_COLORS.secondary, shape: 'line' as const },
            ]
      }
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat{\\mathbf{w}} = \\arg\\min_{\\mathbf{w}} \\sum_{i=1}^{${n}} (y_i - \\hat f(x_i))^2 + \\lambda \\sum_{j \\ge 1} w_j^2,\\quad \\lambda = ${formatNumber(lambda, 6)},\\quad \\lVert \\hat{\\mathbf{w}} \\rVert = ${formatNumber(weightNorm, 2)}`}
      />
      {view === 'ajuste' ? (
        <FunctionPlot
          xDomain={UNIT}
          yDomain={Y_FIT}
          label={description}
          curves={[
            { f: TARGET_FUNCTIONS[target], color: DATA_COLORS.text, dashed: true, width: 1.5 },
            { f: curve, color: DATA_COLORS.secondary, width: 2.5 },
          ]}
        >
          {(scales) => <Dots scales={scales} data={data.train} color={DATA_COLORS.primary} />}
        </FunctionPlot>
      ) : (
        <FunctionPlot
          xDomain={[LOG_MIN, LOG_MAX]}
          yDomain={[0, yMax]}
          xLabel="log₁₀ λ"
          label={description}
          curves={[
            { f: interpolate(path.logs, path.train), color: DATA_COLORS.primary, width: 2.5 },
            { f: interpolate(path.logs, path.test), color: DATA_COLORS.secondary, width: 2.5 },
          ]}
        >
          {({ x, box }) => (
            <line
              aria-hidden="true"
              x1={x(logLambda)}
              x2={x(logLambda)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={DATA_COLORS.text}
              strokeDasharray="4 3"
            />
          )}
        </FunctionPlot>
      )}
    </VizFrame>
  );
}
