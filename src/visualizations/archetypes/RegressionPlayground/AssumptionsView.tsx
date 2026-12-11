import { useMemo } from 'react';
import { standardNormalQuantile } from '../../../lib/distributions/special.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { breuschPagan, durbinWatson } from '../../../lib/regression/diagnostics.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { DEFAULT_NAMES, leastSquares, type Pair } from './common.ts';
import type { RegressionConfig, Violation } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const POINTS_PER_SECOND = 10;
const START_POINTS = 10;
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

const VIOLATION_LABELS: Record<Violation, string> = {
  ninguna: 'ninguna: se cumplen los supuestos',
  curvatura: 'relación curva',
  heterocedasticidad: 'varianza que crece con x',
  'colas-pesadas': 'errores con colas pesadas',
  dependencia: 'errores correlacionados en el tiempo',
};

/** Data that satisfy the linear model or break exactly one of its assumptions. */
function generate(violation: Violation, n: number, strength: number, seed: number): Pair[] {
  const random = new Random(seed);
  let previous = 0;
  return Array.from({ length: n }, (_, i) => {
    const x = (10 * (i + 0.5)) / n;
    let error = random.normal(0, 1);
    let mean = 2 + 0.8 * x;
    switch (violation) {
      case 'curvatura':
        mean += strength * 0.15 * (x - 5) ** 2;
        break;
      case 'heterocedasticidad':
        error *= 0.3 + strength * 0.3 * x;
        break;
      case 'colas-pesadas':
        // A Student t with 2 degrees of freedom: a normal divided by the root of a scaled chi squared.
        error /= Math.sqrt(random.chiSquare(2) / 2) ** Math.min(1, strength);
        break;
      case 'dependencia':
        error = Math.min(0.95, 0.3 * strength) * previous + error;
        previous = error;
        break;
      case 'ninguna':
        break;
    }
    return { x, y: mean + error };
  });
}

interface AssumptionsViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * The assumptions of the linear model and how each failure shows in the
 * residuals: a curve in the residual plot for nonlinearity, a funnel for
 * changing variance, points far off the line in the normal quantile plot
 * for heavy tails, and long runs of the same sign for correlated errors.
 * The reproduction adds the observations in order.
 */
export function AssumptionsView({ config, conceptId, title }: AssumptionsViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'violacion',
        label: 'Supuesto que se rompe',
        options: (Object.keys(VIOLATION_LABELS) as Violation[]).map((value) => ({ value, label: VIOLATION_LABELS[value] })),
        default: config.violacion ?? 'ninguna',
      },
      num('intensidad', 'Intensidad de la violación', 'k', 0, 3, 0.1, initial.intensidad ?? 2, 1),
      num('n', 'Número de observaciones', 'n', 20, 200, 10, initial.n ?? 80, 0),
    ],
    [config.violacion, initial.intensidad, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const violation = v.violacion as Violation;
  const strength = Number(v.intensidad);
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const all = useMemo(() => generate(violation, n, strength, seed.seed), [violation, n, strength, seed.seed]);
  const [count, setCount] = useResettableState(`${violation}|${n}|${strength}|${seed.seed}`, () => n);
  const playback = usePlayback({
    step: () => setCount((c) => Math.min(n, c + 1)),
    reset: () => setCount(() => START_POINTS),
    rate: POINTS_PER_SECOND,
    done: count >= n,
    autoplay: false,
  });
  const pairs = all.slice(0, count);
  const line = leastSquares(pairs) ?? { intercept: 0, slope: 0 };
  const fitted = pairs.map((p) => line.intercept + line.slope * p.x);
  const residuals = pairs.map((p, i) => p.y - (fitted[i] ?? 0));
  const s = Math.sqrt(residuals.reduce((t, e) => t + e * e, 0) / Math.max(1, residuals.length - 2));
  const standardized = residuals.map((e) => e / (s || 1));
  const sorted = [...standardized].sort((a, b) => a - b);
  const qq = sorted.map((value, i) => ({ theoretical: standardNormalQuantile((i + 0.625) / (sorted.length + 0.25)), value }));
  const bp = breuschPagan([pairs.map((p) => p.x)], residuals);
  const dw = durbinWatson(residuals);
  const rMax = Math.max(3, ...standardized.map(Math.abs)) * 1.1;
  const yValues = all.map((p) => p.y);
  const yDomain: [number, number] = [Math.min(...yValues) - 1, Math.max(...yValues) + 1];
  const description =
    `${count} observaciones con ${VIOLATION_LABELS[violation]}. Prueba de Breusch-Pagan: valor p ${f3(bp.pValue)}; Durbin-Watson ${f2(dw)}; ` +
    `residuo estandarizado más extremo ${f2(Math.max(...standardized.map(Math.abs)))}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Observaciones', value: `${count} de ${n}` },
        { label: 'Breusch-Pagan, valor p', value: f3(bp.pValue), color: DATA_COLORS.secondary },
        { label: 'Durbin-Watson (cerca de 2 sin correlación)', value: f2(dw), color: DATA_COLORS.tertiary },
        { label: 'Residuo estandarizado más extremo', value: f2(Math.max(...standardized.map(Math.abs))) },
      ]}
      legend={[
        { label: 'Observaciones y residuos', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Referencia: residuo 0 o recta normal', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={`Y_i = \\beta_0 + \\beta_1 x_i + \\varepsilon_i,\\quad \\varepsilon_i \\overset{\\text{iid}}{\\sim} \\mathcal{N}(0, \\sigma^2);\\qquad \\text{BP: } p = ${f3(bp.pValue)},\\ \\text{DW} = ${f2(dw)}`} />
      <FunctionPlot
        xDomain={[0, 10]}
        yDomain={yDomain}
        aspect={0.42}
        minHeight={180}
        xLabel={names.x}
        label={description}
        curves={[{ f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.secondary, width: 2.2 }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={3} fill={DATA_COLORS.primary} fillOpacity={0.8} />
            ))}
          </g>
        )}
      </FunctionPlot>
      <FunctionPlot
        xDomain={[0, 10]}
        yDomain={[-rMax, rMax]}
        aspect={0.32}
        minHeight={150}
        xLabel={names.x}
        label={`Residuos estandarizados contra ${names.x}`}
        curves={[{ f: () => 0, color: DATA_COLORS.muted, width: 1.2, dashed: true }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text="residuo" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <polyline points={pairs.map((p, i) => `${x(p.x)},${y(standardized[i] ?? 0)}`).join(' ')} fill="none" stroke={DATA_COLORS.grid} />
            {pairs.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(standardized[i] ?? 0)} r={3} fill={(standardized[i] ?? 0) >= 0 ? DATA_COLORS.primary : DATA_COLORS.negative} />
            ))}
          </g>
        )}
      </FunctionPlot>
      <FunctionPlot
        xDomain={[-3, 3]}
        yDomain={[-rMax, rMax]}
        aspect={0.32}
        minHeight={150}
        xLabel="cuantil normal teórico"
        label="Gráfico de cuantiles normales de los residuos estandarizados"
        curves={[{ f: (t) => t, color: DATA_COLORS.muted, width: 1.2, dashed: true }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text="residuo" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {qq.map((q, i) => (
              <circle key={i} cx={x(q.theoretical)} cy={y(q.value)} r={3} fill={DATA_COLORS.tertiary} />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
