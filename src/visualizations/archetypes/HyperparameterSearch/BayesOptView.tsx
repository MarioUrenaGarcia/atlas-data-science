import { useMemo } from 'react';
import { expectedImprovement, gaussianProcess1d } from '../../../lib/ml/validation.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { HyperparameterConfig } from './schema.ts';

const GRID = 201;
const MAX_EVALUATIONS = 15;
const STEPS_PER_SECOND = 0.8;
const START: number[] = [0.1, 0.9];
const GRID_X = Array.from({ length: GRID }, (_, i) => i / (GRID - 1));
const f3 = (x: number) => formatNumber(x, 3);

/**
 * Validation error against a hyperparameter scaled to [0, 1]: a broad
 * shallow minimum near 0.25, a narrow deep one near 0.72 and some ripple.
 * Expensive to evaluate in the story, cheap here.
 */
function objective(x: number): number {
  return (
    0.6 -
    0.25 * Math.exp(-((x - 0.72) ** 2) / (2 * 0.05 ** 2)) -
    0.12 * Math.exp(-((x - 0.25) ** 2) / (2 * 0.08 ** 2)) +
    0.03 * Math.sin(15 * x)
  );
}

/**
 * Gaussian process surrogate of the evaluations so far and the expected
 * improvement over the grid. The process is fitted to standardized values
 * so its default signal scale of 1 fits any spread of errors.
 */
function surrogate(xs: number[], lengthScale: number) {
  const ys = xs.map(objective);
  const best = Math.min(...ys);
  const mu = ys.reduce((s, y) => s + y, 0) / ys.length;
  const spread = Math.max(0.05, Math.sqrt(ys.reduce((s, y) => s + (y - mu) ** 2, 0) / ys.length));
  const gp = gaussianProcess1d(xs, ys.map((y) => (y - mu) / spread), lengthScale);
  const mean = (x: number) => mu + spread * gp.mean(x);
  const sd = (x: number) => spread * gp.sd(x);
  const ei = GRID_X.map((x) => expectedImprovement(mean(x), sd(x), best));
  const next = GRID_X[ei.indexOf(Math.max(...ei))] ?? 0.5;
  return { mean, sd, ei, next };
}

/** The starting points followed by `steps` proposals, so a figure can open partway through the search. */
function runSearch(lengthScale: number, steps: number): number[] {
  const xs = START.slice();
  for (let i = 0; i < steps; i++) xs.push(surrogate(xs, lengthScale).next);
  return xs;
}

interface BayesOptViewProps {
  config: HyperparameterConfig;
  title: string;
}

/**
 * Bayesian optimization: each evaluation of the validation error is
 * expensive, so a Gaussian process surrogate summarizes what has been
 * learned (mean and uncertainty), and the next point is the one with the
 * largest expected improvement, which balances trying near the best value
 * so far against exploring where the surrogate is unsure.
 */
export function BayesOptView({ config, title }: BayesOptViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('escala', 'Escala de longitud del proceso gaussiano', 'ℓ', 0.02, 0.4, 0.01, initial.escala ?? 0.1, 2),
      { type: 'toggle' as const, key: 'verdad', label: 'Mostrar la función verdadera', default: (initial.verdad ?? 1) === 1 },
    ],
    [initial.escala, initial.verdad],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const lengthScale = Number(v.escala);
  const showTruth = Boolean(v.verdad);
  const presteps = Math.max(0, Math.min(MAX_EVALUATIONS - START.length, Math.round(initial.pasos ?? 0)));
  const [xs, update] = useResettableState(`${lengthScale}`, () => runSearch(lengthScale, presteps));
  const ys = xs.map(objective);
  const best = Math.min(...ys);
  const model = useMemo(() => surrogate(xs, lengthScale), [xs, lengthScale]);
  const playback = usePlayback({
    step: () => update((list) => [...list, model.next]),
    reset: () => update(() => START.slice()),
    rate: STEPS_PER_SECOND,
    done: xs.length >= MAX_EVALUATIONS,
    autoplay: false,
  });
  const bestX = xs[ys.indexOf(best)] ?? 0;
  const eiMax = Math.max(1e-9, ...model.ei);
  const description =
    `${xs.length} evaluaciones. Mejor error encontrado ${f3(best)} en ${formatNumber(bestX, 3)}; el mínimo verdadero es cercano a ${f3(objective(0.72))} en 0.72. ` +
    `La siguiente evaluación propuesta, donde la mejora esperada es mayor, está en ${formatNumber(model.next, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Evaluaciones', value: `${xs.length} de ${MAX_EVALUATIONS}` },
        { label: 'Mejor error encontrado', value: f3(best), color: DATA_COLORS.secondary },
        { label: 'En el valor', value: formatNumber(bestX, 3) },
        { label: 'Siguiente punto propuesto', value: formatNumber(model.next, 3), color: DATA_COLORS.tertiary },
        { label: 'Mejora esperada máxima', value: f3(Math.max(...model.ei)) },
      ]}
      legend={[
        { label: 'Media del modelo sustituto', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Banda de dos desviaciones', color: DATA_COLORS.light },
        { label: 'Evaluaciones hechas', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Mejora esperada (abajo)', color: DATA_COLORS.tertiary, shape: 'line' as const },
        ...(showTruth ? [{ label: 'Función verdadera', color: DATA_COLORS.text, shape: 'dashed' as const }] : []),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{EI}(x) = (y^{*} - \\mu(x))\\,\\Phi(z) + \\sigma(x)\\,\\varphi(z),\\quad z = \\frac{y^{*} - \\mu(x)}{\\sigma(x)},\\quad y^{*} = ${f3(best)},\\quad x_{\\text{sig}} = ${formatNumber(model.next, 3)}`}
      />
      <FunctionPlot
        xDomain={[0, 1]}
        yDomain={[0.15, 0.85]}
        xLabel="hiperparámetro (escala 0 a 1)"
        label={description}
        curves={[
          ...(showTruth ? [{ f: objective, color: DATA_COLORS.text, dashed: true, width: 1.5 }] : []),
          { f: model.mean, color: DATA_COLORS.primary, width: 2.5 },
        ]}
        background={({ x, y }) => {
          const upper = GRID_X.map((g) => `${x(g)},${y(model.mean(g) + 2 * model.sd(g))}`);
          const lower = GRID_X.slice().reverse().map((g) => `${x(g)},${y(model.mean(g) - 2 * model.sd(g))}`);
          return <polygon aria-hidden="true" points={[...upper, ...lower].join(' ')} fill={DATA_COLORS.light} fillOpacity={0.35} />;
        }}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <polyline
              points={GRID_X.map((g, i) => `${x(g)},${y(0.15 + 0.12 * ((model.ei[i] ?? 0) / eiMax))}`).join(' ')}
              fill="none"
              stroke={DATA_COLORS.tertiary}
              strokeWidth={2}
            />
            <line x1={x(model.next)} x2={x(model.next)} y1={y(0.15)} y2={y(0.85)} stroke={DATA_COLORS.tertiary} strokeDasharray="4 3" />
            {xs.map((p, i) => (
              <circle key={i} cx={x(p)} cy={y(ys[i] ?? 0)} r={i === xs.length - 1 && i >= START.length ? 7 : 5} fill={DATA_COLORS.secondary} stroke="var(--color-surface)" strokeWidth={1.5} />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
