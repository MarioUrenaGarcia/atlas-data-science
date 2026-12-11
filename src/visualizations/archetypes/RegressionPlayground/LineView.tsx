import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { alignedRange, DEFAULT_NAMES, leastSquares, paddedDomain, toPairs, type Pair } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const POINTS_PER_SECOND = 1.5;
const QUERY_STEP = 0.5;
const f2 = (x: number) => formatNumber(x, 2);

interface LineViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * The regression line of y on x through a cloud of observations. The
 * reproduction adds the observations one at a time and refits the line,
 * so the line can be seen settling as data accumulate. The points can be
 * dragged, and the dashed guide reads the predicted response at any x.
 */
export function LineView({ config, title }: LineViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const original = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const xDomain = useMemo(() => paddedDomain(original.map((p) => p.x)), [original]);
  const yDomain = useMemo(() => paddedDomain(original.map((p) => p.y), 0.25), [original]);
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => {
      const [low, high] = alignedRange(xDomain[0], xDomain[1], QUERY_STEP);
      return [num('consulta', `Valor de ${names.x} para predecir`, 'x₀', low, high, QUERY_STEP, initial.consulta ?? (low + high) / 2, 1)];
    },
    [names.x, xDomain, initial.consulta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const query = Number(v.consulta);
  const [points, setPoints] = useState<Pair[]>(original);
  const [shown, setShown] = useResettableState(`${original.length}`, () => original.length);
  const visible = points.slice(0, Math.min(shown, points.length));
  const playback = usePlayback({
    step: () => setShown((s) => Math.min(points.length, s + 1)),
    reset: () => setShown(() => 2),
    rate: POINTS_PER_SECOND,
    done: shown >= points.length,
    autoplay: false,
  });
  const line = leastSquares(visible);
  const prediction = line ? line.intercept + line.slope * query : NaN;
  const mx = visible.reduce((s, p) => s + p.x, 0) / Math.max(1, visible.length);
  const my = visible.reduce((s, p) => s + p.y, 0) / Math.max(1, visible.length);
  const description = line
    ? `Recta de regresión con ${visible.length} observaciones: ${names.y} = ${f2(line.intercept)} + ${f2(line.slope)} por unidad de ${names.x}. ` +
      `Pasa por el centro de los datos (${f2(mx)}, ${f2(my)}). Para ${f2(query)} predice ${f2(prediction)}.`
    : 'Hacen falta al menos dos observaciones con valores distintos de x para trazar la recta.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Observaciones', value: `${visible.length} de ${points.length}` },
        { label: 'Pendiente', value: line ? f2(line.slope) : 'no definida', color: DATA_COLORS.secondary },
        { label: 'Ordenada al origen', value: line ? f2(line.intercept) : 'no definida' },
        { label: `Predicción en x₀ = ${f2(query)}`, value: line ? f2(prediction) : 'no definida', color: DATA_COLORS.tertiary },
        { label: 'Centro de los datos', value: `(${f2(mx)}, ${f2(my)})` },
      ]}
      legend={[
        { label: 'Observaciones (se pueden arrastrar)', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta de regresión', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Centro (x̄, ȳ)', color: DATA_COLORS.text, shape: 'circle' as const },
        { label: 'Predicción en x₀', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
      ]}
      description={description}
      dataTable={{
        caption: 'Observaciones',
        columns: [names.x, names.y],
        rows: visible.map((p) => [f2(p.x), f2(p.y)]),
      }}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          line
            ? `\\hat{y} = ${f2(line.intercept)} + ${f2(line.slope)}\\,x,\\qquad \\hat{y}(${f2(query)}) = ${f2(prediction)}`
            : `\\hat{y} = \\hat\\beta_0 + \\hat\\beta_1 x`
        }
      />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        xLabel={names.x}
        label={description}
        interactive
        curves={line ? [{ f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.secondary, width: 2.5 }] : []}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {(scales) => (
          <>
            {line && (
              <g aria-hidden="true">
                <line x1={scales.x(query)} x2={scales.x(query)} y1={scales.y(yDomain[0])} y2={scales.y(prediction)} stroke={DATA_COLORS.tertiary} strokeDasharray="5 4" strokeWidth={1.5} />
                <line x1={scales.x(xDomain[0])} x2={scales.x(query)} y1={scales.y(prediction)} y2={scales.y(prediction)} stroke={DATA_COLORS.tertiary} strokeDasharray="5 4" strokeWidth={1.5} />
                <circle cx={scales.x(query)} cy={scales.y(prediction)} r={5} fill={DATA_COLORS.tertiary} />
                <circle cx={scales.x(mx)} cy={scales.y(my)} r={5} fill={DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={1.5} />
              </g>
            )}
            {visible.map((p, i) => (
              <DraggablePoint
                key={i}
                x={scales.x(p.x)}
                y={scales.y(p.y)}
                radius={7}
                color={DATA_COLORS.primary}
                label={`Observación ${i + 1}`}
                valueText={`${names.x} ${f2(p.x)}, ${names.y} ${f2(p.y)}`}
                onDrag={(px, py) =>
                  setPoints((list) =>
                    list.map((q, k) =>
                      k === i
                        ? {
                            x: Math.min(xDomain[1], Math.max(xDomain[0], scales.x.invert(px))),
                            y: Math.min(yDomain[1], Math.max(yDomain[0], scales.y.invert(py))),
                          }
                        : q,
                    ),
                  )
                }
              />
            ))}
          </>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
