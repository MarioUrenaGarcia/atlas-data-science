import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { designMatrix, hatMatrix, leverages, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { alignedRange, DEFAULT_NAMES, paddedDomain, toPairs } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const STEPS = 24;
const STEPS_PER_SECOND = 6;
const X_STEP = 0.5;
/** Margin of the slider range, in units of the spread of x, so the last point can move far out. */
const RANGE_PAD = 2;
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

interface HatViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * The hat matrix H = X (X^T X)^(-1) X^T, which turns the observed responses
 * into the fitted ones. Its diagonal entry h_ii, the leverage, says how
 * much observation i pulls the fitted value at its own x. The last
 * observation can be moved along x with the control; the reproduction
 * carries it from the mean of the others to the chosen place, and its
 * leverage grows from about 1/n toward 1.
 */
export function HatView({ config, title }: HatViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const base = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const others = base.slice(0, -1);
  const last = base[base.length - 1] ?? { x: 0, y: 0 };
  const xRange = alignedRange(...paddedDomain(base.map((p) => p.x), RANGE_PAD), X_STEP);
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [num('posicion', `Valor de ${names.x} de la última observación`, 'xₙ', xRange[0], xRange[1], X_STEP, initial.posicion ?? last.x, 1)],
    [names.x, xRange, initial.posicion, last.x],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const target = Number(v.posicion);
  const center = others.reduce((s, p) => s + p.x, 0) / Math.max(1, others.length);
  const [step, setStep] = useResettableState(`${target}`, () => STEPS);
  const playback = usePlayback({
    step: () => setStep((s) => Math.min(STEPS, s + 1)),
    reset: () => setStep(() => 0),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
    autoplay: false,
  });
  const moving = center + ((target - center) * step) / STEPS;
  const pairs = [...others, { x: moving, y: last.y }];
  const x = designMatrix([pairs.map((p) => p.x)]);
  const fit = ols(x, pairs.map((p) => p.y));
  const h = fit ? leverages(x, fit.xtxInverse) : pairs.map(() => 0);
  const hat = fit ? hatMatrix(x, fit.xtxInverse) : [];
  const n = pairs.length;
  const lastLeverage = h[n - 1] ?? 0;
  const yDomain = paddedDomain(base.map((p) => p.y), 0.3);
  const description =
    `Con la última observación en ${names.x} = ${f2(moving)}, su apalancamiento es ${f3(lastLeverage)}; el promedio de los ${n} apalancamientos es ${f3(2 / n)} = p/n. ` +
    `Su valor ajustado depende de su propia respuesta con peso ${f3(lastLeverage)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: `${names.x} de la última observación`, value: f2(moving) },
        { label: 'Apalancamiento de la última, hₙₙ', value: f3(lastLeverage), color: DATA_COLORS.secondary },
        { label: 'Apalancamiento promedio, p/n', value: f3(2 / n) },
        { label: 'Traza de H (suma de la diagonal)', value: f3(h.reduce((s, value) => s + value, 0)) },
        { label: 'Pendiente ajustada', value: fit ? f2(fit.coefficients[1] ?? 0) : 'no definida' },
      ]}
      legend={[
        { label: 'Observaciones, de tamaño según su apalancamiento', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Observación que se mueve', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.text, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`h_{nn} = \\frac{1}{n} + \\frac{(x_n - \\bar{x})^2}{S_{xx}} = ${f3(lastLeverage)},\\qquad \\operatorname{tr}(\\mathbf{H}) = p = 2`}
      />
      <FunctionPlot
        xDomain={xRange}
        yDomain={yDomain}
        aspect={0.55}
        xLabel={names.x}
        label={description}
        curves={fit ? [{ f: (t) => (fit.coefficients[0] ?? 0) + (fit.coefficients[1] ?? 0) * t, color: DATA_COLORS.text, width: 2 }] : []}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x: sx, y: sy }) => (
          <g aria-hidden="true">
            {pairs.map((p, i) => (
              <g key={i}>
                <circle cx={sx(p.x)} cy={sy(p.y)} r={4 + 14 * Math.sqrt(h[i] ?? 0)} fill={i === n - 1 ? DATA_COLORS.secondary : DATA_COLORS.primary} fillOpacity={0.55} stroke="var(--color-surface)" />
                <text x={sx(p.x)} y={sy(p.y) - 8 - 14 * Math.sqrt(h[i] ?? 0)} fontSize={11} textAnchor="middle" fill="var(--color-text-muted)">
                  {f2(h[i] ?? 0)}
                </text>
              </g>
            ))}
          </g>
        )}
      </FunctionPlot>
      <MatrixDisplay
        label="Matriz sombrero H; la diagonal son los apalancamientos"
        name="H"
        matrix={hat}
        format={(value) => formatNumber(value, 2)}
        heat={{ max: 1 }}
        cellState={(row, column) => (row === column ? 'active' : undefined)}
      />
    </VizFrame>
  );
}
