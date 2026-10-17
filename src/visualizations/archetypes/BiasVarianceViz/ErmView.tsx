import { useMemo } from 'react';
import {
  constantMinimizer,
  empiricalRiskConstant,
  type RegressionLossId,
} from '../../../lib/ml/losses.ts';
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
import type { BiasVarianceConfig } from './schema.ts';

const DEFAULT_DATA = [12, 14, 15, 15, 17, 18, 20, 21];
const STEPS_PER_SECOND = 4;
const MAX_STEPS = 120;
const LOSS_IDS: RegressionLossId[] = ['cuadratica', 'absoluta', 'huber'];
const LOSS_LABELS: Record<RegressionLossId, string> = {
  cuadratica: 'cuadrática',
  absoluta: 'absoluta',
  huber: 'Huber',
};
const MINIMIZER_LABELS: Record<RegressionLossId, string> = {
  cuadratica: 'la media',
  absoluta: 'la mediana',
  huber: 'el estimador de Huber',
};

/** Derivative of the empirical risk of a constant, a subgradient for the absolute loss. */
function riskSlope(id: RegressionLossId, y: readonly number[], c: number, delta: number): number {
  const n = Math.max(1, y.length);
  return (
    y.reduce((s, value) => {
      const r = value - c;
      if (id === 'cuadratica') return s - 2 * r;
      if (id === 'absoluta') return s - Math.sign(r);
      return s - Math.max(-delta, Math.min(delta, r));
    }, 0) / n
  );
}

interface ErmViewProps {
  config: BiasVarianceConfig;
  title: string;
}

/**
 * Empirical risk minimization in its simplest form: predict every case
 * with one constant c and choose the c with the smallest average loss on
 * the data. The risk curve is drawn over c and gradient descent walks
 * down it. The squared loss lands on the mean, pulled by an outlier; the
 * absolute loss lands on a median, which ignores how far the outlier is.
 */
export function ErmView({ config, title }: ErmViewProps) {
  const initial = config.valores ?? {};
  const base = config.datos ?? DEFAULT_DATA;
  const lowest = Math.min(...base);
  const highest = Math.max(...base);
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'perdida',
        label: 'Función de pérdida',
        options: LOSS_IDS.map((id) => ({ value: id, label: LOSS_LABELS[id] })),
        default: config.perdida ?? 'cuadratica',
      },
      num('atipico', 'Valor del dato atípico', 'y*', lowest, highest + 70, 1, initial.atipico ?? highest + 40, 0),
      num('inicio', 'Valor inicial de c', 'c₀', lowest - 5, highest + 70, 1, initial.inicio ?? lowest - 5, 0),
      num('delta', 'Umbral de Huber', 'δ', 0.5, 10, 0.5, initial.delta ?? 3, 1),
    ],
    [config.perdida, lowest, highest, initial.atipico, initial.inicio, initial.delta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const loss = v.perdida as RegressionLossId;
  const delta = Number(v.delta);
  const y = useMemo(() => [...base, Number(v.atipico)], [base, v.atipico]);
  const minimizer = constantMinimizer(loss, y, delta);
  const span = Math.max(...y) - Math.min(...y) || 1;
  const domain: [number, number] = [Math.min(...y, Number(v.inicio)) - 3, Math.max(...y) + 3];
  const key = `${loss}|${v.atipico}|${v.inicio}|${delta}`;
  const [state, update] = useResettableState(key, () => ({ c: Number(v.inicio), steps: 0, path: [Number(v.inicio)] }));
  const step = () =>
    update((previous) => {
      // The squared loss has a Lipschitz gradient, so a fixed step of one
      // quarter converges; the other losses use a decaying step.
      const rate = loss === 'cuadratica' ? 0.25 : (0.25 * span) / Math.sqrt(previous.steps + 1);
      const c = previous.c - rate * riskSlope(loss, y, previous.c, delta);
      return { c, steps: previous.steps + 1, path: [...previous.path, c] };
    });
  const converged = Math.abs(state.c - minimizer) < 0.01 || state.steps >= MAX_STEPS;
  const playback = usePlayback({
    step,
    reset: () => update(() => ({ c: Number(v.inicio), steps: 0, path: [Number(v.inicio)] })),
    rate: STEPS_PER_SECOND,
    done: converged,
    autoplay: false,
  });
  const risk = (c: number) => empiricalRiskConstant(loss, y, c, delta);
  const riskTop = Math.max(risk(domain[0]), risk(domain[1]));
  const mean = constantMinimizer('cuadratica', y);
  const median = constantMinimizer('absoluta', y);
  const description =
    `Pérdida ${LOSS_LABELS[loss]} sobre ${y.length} datos con un atípico en ${formatNumber(Number(v.atipico), 0)}. ` +
    `Tras ${state.steps} pasos de descenso, c = ${formatNumber(state.c, 2)} con riesgo empírico ${formatNumber(risk(state.c), 3)}; ` +
    `el minimizador es ${MINIMIZER_LABELS[loss]}, ${formatNumber(minimizer, 2)}. Media ${formatNumber(mean, 2)} y mediana ${formatNumber(median, 2)}.`;
  const lossTex =
    loss === 'cuadratica' ? '(y_i - c)^2' : loss === 'absoluta' ? '|y_i - c|' : 'L_{\\delta}(y_i - c)';

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{
        ...parameters,
        values: v,
        disabled: loss === 'huber' ? [] : ['delta'],
      }}
      readouts={[
        { label: 'c actual', value: formatNumber(state.c, 2), color: DATA_COLORS.secondary },
        { label: 'Riesgo empírico en c', value: formatNumber(risk(state.c), 3) },
        { label: 'Pasos de descenso', value: String(state.steps) },
        { label: `Minimizador (${MINIMIZER_LABELS[loss]})`, value: formatNumber(minimizer, 2), color: DATA_COLORS.primary },
        { label: 'Media de los datos', value: formatNumber(mean, 2) },
        { label: 'Mediana de los datos', value: formatNumber(median, 2) },
      ]}
      legend={[
        { label: 'Riesgo empírico R̂(c)', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Datos', color: DATA_COLORS.text, shape: 'circle' as const },
        { label: 'Camino del descenso', color: DATA_COLORS.secondary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat R(c) = \\frac{1}{${y.length}}\\sum_{i=1}^{${y.length}} ${lossTex},\\quad c = ${formatNumber(state.c, 2)},\\quad \\hat R(c) = ${formatNumber(risk(state.c), 3)},\\quad \\hat c = ${formatNumber(minimizer, 2)}`}
      />
      <FunctionPlot
        xDomain={domain}
        yDomain={[-0.08 * riskTop, riskTop * 1.05]}
        xLabel="constante c"
        label={description}
        curves={[{ f: risk, color: DATA_COLORS.primary, width: 2.5 }]}
      >
        {({ x, y: yScale }) => (
          <g aria-hidden="true">
            {y.map((value, i) => (
              <circle key={i} cx={x(value)} cy={yScale(-0.04 * riskTop)} r={4} fill={DATA_COLORS.text} fillOpacity={0.7} />
            ))}
            <line
              x1={x(minimizer)}
              x2={x(minimizer)}
              y1={yScale(0)}
              y2={yScale(riskTop)}
              stroke={DATA_COLORS.primary}
              strokeDasharray="4 3"
            />
            {state.path.slice(-30).map((c, i, list) => (
              <circle
                key={i}
                cx={x(c)}
                cy={yScale(risk(c))}
                r={i === list.length - 1 ? 6 : 3}
                fill={DATA_COLORS.secondary}
                fillOpacity={i === list.length - 1 ? 1 : 0.5}
              />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
