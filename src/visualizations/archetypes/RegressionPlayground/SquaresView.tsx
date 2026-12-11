import { useMemo } from 'react';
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
import { alignedRange, DEFAULT_NAMES, leastSquares, paddedDomain, sumOfSquares, toPairs, type LineFit } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const STEPS = 40;
const STEPS_PER_SECOND = 8;
const f2 = (x: number) => formatNumber(x, 2);

interface SquaresViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * Least squares made visible: every residual of a candidate line is the
 * side of a square, and the criterion is the total area. The sliders set
 * the candidate line; the reproduction moves it in a straight path in
 * (intercept, slope) to the least squares line, and the total area can be
 * seen falling to its minimum, which no other line reaches.
 */
export function SquaresView({ config, title }: SquaresViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const pairs = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const best = useMemo<LineFit>(() => leastSquares(pairs) ?? { intercept: 0, slope: 0 }, [pairs]);
  const xDomain = useMemo(() => paddedDomain(pairs.map((p) => p.x)), [pairs]);
  const yDomain = useMemo(() => paddedDomain(pairs.map((p) => p.y), 0.35), [pairs]);
  const initial = config.valores ?? {};
  const slopeRange = Math.max(1, Math.abs(best.slope) * 2.5);
  const interceptRange = Math.max(1, Math.abs(best.intercept) * 2 + (yDomain[1] - yDomain[0]));
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('ordenada', 'Ordenada al origen de la recta candidata', 'b₀', ...alignedRange(best.intercept - interceptRange, best.intercept + interceptRange, 1), 0.01, initial.ordenada ?? Math.round(best.intercept + interceptRange / 4), 1),
      num('pendiente', 'Pendiente de la recta candidata', 'b₁', ...alignedRange(best.slope - slopeRange, best.slope + slopeRange, 1), 0.05, initial.pendiente ?? Math.round((best.slope - slopeRange / 3) * 20) / 20, 2),
    ],
    [best, interceptRange, slopeRange, initial.ordenada, initial.pendiente],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const candidate: LineFit = { intercept: Number(v.ordenada), slope: Number(v.pendiente) };
  // Progress along the straight path from the candidate to the least squares line.
  const [progress, setProgress] = useResettableState(`${candidate.intercept}|${candidate.slope}`, () => 0);
  const playback = usePlayback({
    step: () => setProgress((p) => Math.min(STEPS, p + 1)),
    reset: () => setProgress(() => 0),
    rate: STEPS_PER_SECOND,
    done: progress >= STEPS,
    autoplay: false,
  });
  const t = progress / STEPS;
  const line: LineFit = {
    intercept: candidate.intercept + t * (best.intercept - candidate.intercept),
    slope: candidate.slope + t * (best.slope - candidate.slope),
  };
  const area = sumOfSquares(pairs, line);
  const minimum = sumOfSquares(pairs, best);
  const description =
    `Recta ${f2(line.intercept)} + ${f2(line.slope)} x: la suma de los cuadrados de los ${pairs.length} residuos es ${f2(area)}. ` +
    `La recta de mínimos cuadrados, ${f2(best.intercept)} + ${f2(best.slope)} x, deja ${f2(minimum)}, el valor más pequeño posible.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Suma de cuadrados de la recta actual', value: f2(area), color: DATA_COLORS.secondary },
        { label: 'Mínimo (mínimos cuadrados)', value: f2(minimum), color: DATA_COLORS.tertiary },
        { label: 'Exceso sobre el mínimo', value: f2(area - minimum) },
        { label: 'Recta actual', value: `${f2(line.intercept)} + ${f2(line.slope)} x` },
        { label: 'Recta de mínimos cuadrados', value: `${f2(best.intercept)} + ${f2(best.slope)} x` },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta actual y cuadrados de sus residuos', color: DATA_COLORS.secondary },
        { label: 'Recta de mínimos cuadrados', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
      ]}
      description={description}
      dataTable={{
        caption: 'Residuos de la recta actual',
        columns: [names.x, names.y, 'residuo', 'cuadrado'],
        rows: pairs.map((p) => {
          const r = p.y - line.intercept - line.slope * p.x;
          return [f2(p.x), f2(p.y), f2(r), f2(r * r)];
        }),
      }}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`S(${f2(line.intercept)},\\ ${f2(line.slope)}) = \\sum_{i=1}^{${pairs.length}} (y_i - b_0 - b_1 x_i)^2 = ${f2(area)},\\qquad \\min S = ${f2(minimum)}`}
      />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        aspect={0.7}
        xLabel={names.x}
        label={description}
        curves={[
          { f: (x) => best.intercept + best.slope * x, color: DATA_COLORS.tertiary, width: 1.5, dashed: true },
          { f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.secondary, width: 2.5 },
        ]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((p, i) => {
              const fitted = line.intercept + line.slope * p.x;
              const side = Math.abs(y(p.y) - y(fitted));
              // The square sits on the residual segment, toward the right, with the residual as its side in screen units.
              return (
                <g key={i}>
                  <rect
                    x={x(p.x)}
                    y={Math.min(y(p.y), y(fitted))}
                    width={side}
                    height={side}
                    fill={DATA_COLORS.secondary}
                    fillOpacity={0.18}
                    stroke={DATA_COLORS.secondary}
                    strokeOpacity={0.6}
                  />
                  <line x1={x(p.x)} x2={x(p.x)} y1={y(p.y)} y2={y(fitted)} stroke={DATA_COLORS.secondary} strokeWidth={1.5} />
                  <circle cx={x(p.x)} cy={y(p.y)} r={5.5} fill={DATA_COLORS.primary} stroke="var(--color-surface)" strokeWidth={1.5} />
                </g>
              );
            })}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
