import { useMemo } from 'react';
import { classificationLoss, regressionLoss } from '../../../lib/ml/losses.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { BiasVarianceConfig } from './schema.ts';

const STEP = 0.1;
const MARGIN_RANGE: [number, number] = [-2, 3];
const RESIDUAL_RANGE: [number, number] = [-3, 3];
const STEPS_PER_SECOND = 6;
/** Width in pixels the marker label needs to the right of the marker line. */
const MARKER_LABEL_ROOM = 60;

interface LossCurve {
  label: string;
  color: string;
  f: (t: number) => number;
  dashed?: boolean;
}

interface LossesViewProps {
  config: BiasVarianceConfig;
  title: string;
}

/**
 * Loss functions side by side. For regression they are functions of the
 * residual: the square punishes large errors most, the absolute value
 * grows linearly, Huber is quadratic near zero and linear beyond delta.
 * For classification they are functions of the margin y f(x): the 0-1
 * loss counts mistakes and the hinge, logistic and exponential losses are
 * convex upper bounds of it that an optimizer can follow.
 */
export function LossesView({ config, title }: LossesViewProps) {
  const initial = config.valores ?? {};
  const classification = config.familia === 'clasificacion';
  const range = classification ? MARGIN_RANGE : RESIDUAL_RANGE;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num(
        'punto',
        classification ? 'Margen m = y f(x)' : 'Residuo r = y - ŷ',
        classification ? 'm' : 'r',
        range[0],
        range[1],
        STEP,
        initial.punto ?? (classification ? -0.5 : 1.5),
        1,
      ),
      ...(classification ? [] : [num('delta', 'Umbral de Huber', 'δ', 0.2, 2.5, 0.1, initial.delta ?? 1, 1)]),
    ],
    [classification, range, initial.punto, initial.delta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const t = Number(v.punto);
  const delta = Number(v.delta ?? 1);
  const curves: LossCurve[] = classification
    ? [
        { label: 'Cero-uno', color: DATA_COLORS.text, f: (m) => classificationLoss('cero-uno', m) },
        { label: 'Bisagra', color: DATA_COLORS.primary, f: (m) => classificationLoss('bisagra', m) },
        { label: 'Logística (base 2)', color: DATA_COLORS.secondary, f: (m) => classificationLoss('logistica', m) },
        { label: 'Exponencial', color: DATA_COLORS.tertiary, f: (m) => classificationLoss('exponencial', m), dashed: true },
      ]
    : [
        { label: 'Cuadrática', color: DATA_COLORS.primary, f: (r) => regressionLoss('cuadratica', r) },
        { label: 'Absoluta', color: DATA_COLORS.secondary, f: (r) => regressionLoss('absoluta', r) },
        { label: `Huber con δ = ${formatNumber(delta, 1)}`, color: DATA_COLORS.tertiary, f: (r) => regressionLoss('huber', r, delta) },
      ];
  const playback = usePlayback({
    step: () => parameters.set('punto', Math.min(range[1], Number((t + STEP).toFixed(4)))),
    reset: () => parameters.set('punto', range[0]),
    rate: STEPS_PER_SECOND,
    done: t >= range[1] - 1e-9,
    autoplay: false,
  });
  const values = curves.map((c) => ({ label: c.label, value: c.f(t), color: c.color }));
  const symbol = classification ? 'm' : 'r';
  const description = classification
    ? `Pérdidas de clasificación en el margen m = ${formatNumber(t, 1)}: ${values.map((x) => `${x.label} ${formatNumber(x.value, 3)}`).join(', ')}. ${t > 0 ? 'El punto está bien clasificado.' : 'El punto está mal clasificado o sobre la frontera.'}`
    : `Pérdidas de regresión en el residuo r = ${formatNumber(t, 1)}: ${values.map((x) => `${x.label} ${formatNumber(x.value, 3)}`).join(', ')}.`;
  const formula = classification
    ? `m = ${formatNumber(t, 1)}:\\ \\mathbf{1}\\{m \\le 0\\} = ${formatNumber(values[0]?.value ?? 0, 0)},\\ \\max(0, 1 - m) = ${formatNumber(values[1]?.value ?? 0, 3)},\\ \\log_2(1 + e^{-m}) = ${formatNumber(values[2]?.value ?? 0, 3)},\\ e^{-m} = ${formatNumber(values[3]?.value ?? 0, 3)}`
    : `r = ${formatNumber(t, 1)}:\\ r^2 = ${formatNumber(values[0]?.value ?? 0, 3)},\\ |r| = ${formatNumber(values[1]?.value ?? 0, 3)},\\ L_{\\delta}(r) = ${formatNumber(values[2]?.value ?? 0, 3)}`;
  const yMax = classification ? 4 : 5;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={values.map((x) => ({ label: x.label, value: formatNumber(x.value, 3), color: x.color }))}
      legend={curves.map((c) => ({ label: c.label, color: c.color, shape: c.dashed ? ('dashed' as const) : ('line' as const) }))}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={formula} />
      <FunctionPlot
        xDomain={range}
        yDomain={[0, yMax]}
        xLabel={classification ? 'margen m = y f(x)' : 'residuo r = y - ŷ'}
        label={description}
        curves={curves.map((c) => ({
          f: c.f,
          color: c.color,
          width: 2.5,
          dashed: c.dashed,
          ...(c.label === 'Cero-uno' ? { breaks: [0] } : {}),
        }))}
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            <line
              x1={x(t)}
              x2={x(t)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={DATA_COLORS.muted}
              strokeDasharray="4 3"
            />
            {values.map((item) => (
              <circle key={item.label} cx={x(t)} cy={y(Math.min(yMax, item.value))} r={5} fill={item.color} stroke="var(--color-surface)" strokeWidth={1.5} />
            ))}
            <text
              x={x(t) + (x(t) > box.inner.left + box.inner.width - MARKER_LABEL_ROOM ? -6 : 6)}
              y={box.inner.top + 14}
              fontSize={12}
              textAnchor={x(t) > box.inner.left + box.inner.width - MARKER_LABEL_ROOM ? 'end' : 'start'}
              fill="var(--color-text-muted)"
            >
              {`${symbol} = ${formatNumber(t, 1)}`}
            </text>
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
