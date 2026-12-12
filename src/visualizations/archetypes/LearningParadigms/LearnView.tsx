import { useCallback, useMemo, useState } from 'react';
import { TARGET_FUNCTIONS, type TargetFunctionId } from '../../../lib/ml/datasets.ts';
import { fitPolynomial, meanSquaredError, predict } from '../../../lib/ml/regression.ts';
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
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { interpolate, splitData, UNIT } from '../BiasVarianceViz/common.ts';
import { Dots } from '../BiasVarianceViz/Dots.tsx';
import type { ParadigmsConfig } from './schema.ts';

const MAX_POINTS = 100;
const POINTS_PER_SECOND = 3;
const INITIAL_POINTS = 4;
const Y_DOMAIN: [number, number] = [-2, 2];

interface Sample {
  x: number;
  y: number;
}

interface LearnViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Learning from data in its plainest form: an unknown process produces
 * noisy examples one at a time, a model of fixed form is refitted after
 * each one, and its error on examples it has never seen falls toward the
 * noise level. The second view is the learning curve of that error.
 */
export function LearnView({ config, conceptId, title }: LearnViewProps) {
  const initial = config.valores ?? {};
  const target: TargetFunctionId = config.objetivo ?? 'seno';
  const f = TARGET_FUNCTIONS[target];
  const [view, setView] = useState<string>('ajuste');
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('grado', 'Grado del modelo', 'd', 1, 8, 1, initial.grado ?? 3, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.25, 2),
      { type: 'toggle' as const, key: 'verdad', label: 'Mostrar la función desconocida', default: (initial.verdad ?? 1) === 1 },
    ],
    [initial.grado, initial.ruido, initial.verdad],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const degree = Number(v.grado);
  const sigma = Number(v.ruido);
  const showTruth = Boolean(v.verdad);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback((random: Random): Sample => {
    const x = random.uniform();
    return { x, y: f(x) + random.normal(0, sigma) };
  }, [f, sigma]);
  const { samples, playback } = useSamples(seed, `${target}|${sigma}`, draw, {
    max: MAX_POINTS,
    rate: POINTS_PER_SECOND,
    initial: INITIAL_POINTS,
  });
  const test = useMemo(() => splitData(seed.seed, target, 1, sigma).test, [seed.seed, target, sigma]);
  const fitFor = useCallback(
    (count: number) => {
      const used = samples.slice(0, count);
      return fitPolynomial(used.map((s) => s.x), used.map((s) => s.y), degree, UNIT);
    },
    [samples, degree],
  );
  const fit = fitFor(samples.length);
  const testError = meanSquaredError((x) => predict(fit, x), test.x, test.y);
  const history = useMemo(() => {
    const sizes: number[] = [];
    const errors: number[] = [];
    for (let count = Math.min(samples.length, degree + 2); count <= samples.length; count += 1) {
      const candidate = fitFor(count);
      sizes.push(count);
      errors.push(meanSquaredError((x) => predict(candidate, x), test.x, test.y));
    }
    return { sizes, errors };
  }, [samples.length, degree, fitFor, test]);
  const description =
    `${samples.length} ejemplos de un proceso desconocido con ruido σ = ${formatNumber(sigma, 2)}. ` +
    `El polinomio de grado ${degree} ajustado tiene error ${formatNumber(testError, 3)} en datos que no vio; el ruido solo ya aporta ${formatNumber(sigma * sigma, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      views={{
        options: [
          { value: 'ajuste', label: 'Ejemplos y modelo' },
          { value: 'curva', label: 'Curva de aprendizaje' },
        ],
        value: view,
        onChange: setView,
      }}
      readouts={[
        { label: 'Ejemplos vistos', value: String(samples.length) },
        { label: 'Error en datos nuevos', value: formatNumber(testError, 3), color: DATA_COLORS.secondary },
        { label: 'Piso del ruido σ²', value: formatNumber(sigma * sigma, 3) },
        { label: 'Parámetros del modelo', value: String(degree + 1) },
      ]}
      legend={
        view === 'ajuste'
          ? [
              { label: 'Ejemplos', color: DATA_COLORS.primary, shape: 'circle' as const },
              { label: 'Modelo aprendido', color: DATA_COLORS.secondary, shape: 'line' as const },
              ...(showTruth ? [{ label: 'Función desconocida', color: DATA_COLORS.text, shape: 'dashed' as const }] : []),
            ]
          : [
              { label: 'Error en datos nuevos', color: DATA_COLORS.secondary, shape: 'line' as const },
              { label: 'Piso del ruido', color: DATA_COLORS.muted, shape: 'dashed' as const },
            ]
      }
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\mathcal{D} = \\{(x_i, y_i)\\}_{i=1}^{${samples.length}} \\;\\longmapsto\\; \\hat f(x) = \\sum_{j=0}^{${degree}} w_j P_j(x),\\quad \\widehat{\\text{ECM}}_{\\text{nuevos}} = ${formatNumber(testError, 3)}`}
      />
      {view === 'ajuste' ? (
        <FunctionPlot
          xDomain={UNIT}
          yDomain={Y_DOMAIN}
          label={description}
          curves={[
            ...(showTruth ? [{ f, color: DATA_COLORS.text, dashed: true, width: 1.5 }] : []),
            { f: (x: number) => predict(fit, x), color: DATA_COLORS.secondary, width: 2.5 },
          ]}
        >
          {(scales) => (
            <Dots scales={scales} data={{ x: samples.map((s) => s.x), y: samples.map((s) => s.y) }} color={DATA_COLORS.primary} />
          )}
        </FunctionPlot>
      ) : (
        <FunctionPlot
          xDomain={[INITIAL_POINTS, MAX_POINTS]}
          yDomain={[0, Math.max(4 * sigma * sigma, 0.6)]}
          xLabel="número de ejemplos"
          label={description}
          curves={[
            { f: () => sigma * sigma, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
            ...(history.sizes.length > 1
              ? [{ f: interpolate(history.sizes, history.errors), color: DATA_COLORS.secondary, width: 2.5, from: history.sizes[0], to: history.sizes[history.sizes.length - 1] }]
              : []),
          ]}
        />
      )}
    </VizFrame>
  );
}
