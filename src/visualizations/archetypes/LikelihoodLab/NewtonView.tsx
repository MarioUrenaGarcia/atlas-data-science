import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  cauchyDerivatives,
  cauchyLogLikelihood,
  newtonStep,
} from '../../../lib/inference/likelihood.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { polyline } from './models.ts';

const MAX_ITERATIONS = 12;
const STEPS_PER_SECOND = 1.5;
const TOLERANCE = 1e-6;
/** Iterates beyond this distance are treated as divergent. */
const ESCAPE = 60;
const PLOT_LIMIT = 12;
const GRID_POINTS = 400;
const PARABOLA_HALF_WIDTH = 3;

interface NewtonViewProps {
  title: string;
  data: number[];
  start: number;
}

/**
 * Newton-Raphson on the log-likelihood of a Cauchy location. Each step
 * replaces the curve by its second order Taylor parabola at the current
 * point and jumps to the vertex of that parabola. Near a maximum the
 * parabola opens downward and the method converges fast; where the curve is
 * convex the parabola opens upward and the step goes the wrong way.
 */
export function NewtonView({ title, data: d0, start: s0 }: NewtonViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'start',
        label: 'Valor inicial',
        symbol: 'θ₀',
        min: -10,
        max: 10,
        step: 0.1,
        default: s0,
        digits: 1,
      },
    ],
    [s0],
  );
  const parameters = useParameters(definitions);
  const start = Number(parameters.values.start);
  const data = d0;
  const iterates = useMemo(() => {
    const out = [start];
    let current = start;
    for (let k = 0; k < MAX_ITERATIONS; k += 1) {
      const next = newtonStep(data, current);
      out.push(next);
      if (Math.abs(next - current) < TOLERANCE || Math.abs(next) > ESCAPE) break;
      current = next;
    }
    return out;
  }, [data, start]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [k, setK] = useResettableState<number>(`${start}|${run}`, () =>
    reducedMotion ? iterates.length - 1 : 0,
  );
  const playback = usePlayback({
    step: () => setK((v) => Math.min(iterates.length - 1, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: k >= iterates.length - 1,
  });
  const current = iterates[k] ?? start;
  const next = iterates[k + 1];
  const { d1, d2 } = cauchyDerivatives(data, current);
  const level = cauchyLogLikelihood(data, current);
  const grid = useMemo(
    () =>
      Array.from(
        { length: GRID_POINTS + 1 },
        (_, i) => -PLOT_LIMIT + (2 * PLOT_LIMIT * i) / GRID_POINTS,
      ),
    [],
  );
  const curve = grid.map((t) => cauchyLogLikelihood(data, t));
  const yMin = Math.min(...curve);
  const yMax = Math.max(...curve);
  const pad = (yMax - yMin) * 0.15;
  const parabolaXs = grid.filter((t) => Math.abs(t - current) <= PARABOLA_HALF_WIDTH);
  const parabola = parabolaXs.map(
    (t) => level + d1 * (t - current) + 0.5 * d2 * (t - current) ** 2,
  );
  const diverged = Math.abs(iterates[iterates.length - 1] ?? 0) > ESCAPE;
  const converged = !diverged && iterates.length < MAX_ITERATIONS + 1;
  const finished = k >= iterates.length - 1;
  const status = !finished
    ? d2 < 0
      ? 'la parábola abre hacia abajo y el paso sube'
      : 'la parábola abre hacia arriba y el paso se aleja del máximo'
    : diverged
      ? 'el método diverge'
      : converged
        ? `converge a ${formatNumber(current, 4)}, ${d2 < 0 ? 'un máximo local' : 'un punto que no es máximo'}`
        : 'no converge en las iteraciones disponibles';
  const header =
    next === undefined
      ? `\\theta_{${k}} = ${formatNumber(current, 4)},\\quad \\ell'(\\theta_{${k}}) = ${formatNumber(d1, 4)},\\quad \\ell''(\\theta_{${k}}) = ${formatNumber(d2, 4)}`
      : `\\theta_{${k + 1}} = \\theta_{${k}} - \\frac{\\ell'(\\theta_{${k}})}{\\ell''(\\theta_{${k}})} = ${formatNumber(current, 4)} - \\frac{${formatNumber(d1, 4)}}{${formatNumber(d2, 4)}} = ${formatNumber(next, 4)}`;
  const description =
    `Newton-Raphson sobre la log-verosimilitud de una Cauchy con datos ${data.map((v) => formatNumber(v, 2)).join(', ')}, ` +
    `iniciando en ${formatNumber(start, 1)}. Iteración ${k}: ${formatNumber(current, 4)}; ${status}.`;
  const clip = (v: number) => Math.max(-PLOT_LIMIT, Math.min(PLOT_LIMIT, v));

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Iteración', value: String(k) },
        { label: 'Valor actual', value: formatNumber(current, 4), color: DATA_COLORS.tertiary },
        { label: 'Log-verosimilitud', value: formatNumber(level, 4) },
        { label: "Primera derivada ℓ'", value: formatNumber(d1, 4) },
        { label: "Segunda derivada ℓ''", value: formatNumber(d2, 4) },
      ]}
      legend={[
        { label: 'Log-verosimilitud de Cauchy', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Parábola de Taylor en el punto actual',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
        { label: 'Iteraciones', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Datos', color: DATA_COLORS.muted, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 20, bottom: 46, left: 64 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([-PLOT_LIMIT, PLOT_LIMIT])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([yMin - pad, yMax + pad])
            .range([box.inner.top + box.inner.height, box.inner.top])
            .clamp(true);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="ℓ(θ)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="Localización θ"
              />
              <g aria-hidden="true">
                {data.map((v, i) => (
                  <line
                    key={`${v}-${i}`}
                    x1={x(v)}
                    x2={x(v)}
                    y1={box.inner.top + box.inner.height}
                    y2={box.inner.top + box.inner.height - 10}
                    stroke={DATA_COLORS.muted}
                    strokeWidth={2}
                  />
                ))}
                <polyline
                  points={polyline(grid, curve, x, y)}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
                <polyline
                  points={polyline(parabolaXs, parabola, x, y)}
                  fill="none"
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                {iterates.slice(0, k + 1).map((t, i) => (
                  <circle
                    key={i}
                    cx={x(clip(t))}
                    cy={y(cauchyLogLikelihood(data, t))}
                    r={i === k ? 7 : 4}
                    fill={DATA_COLORS.tertiary}
                    opacity={i === k ? 1 : 0.5}
                  />
                ))}
                {next !== undefined && (
                  <line
                    x1={x(clip(current))}
                    x2={x(clip(next))}
                    y1={y(level)}
                    y2={y(level)}
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={2}
                    strokeDasharray="3 3"
                  />
                )}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
