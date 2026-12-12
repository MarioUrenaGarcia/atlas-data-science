import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Model } from '../../../lib/inference/likelihood.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import {
  clampedMle,
  MODEL_NAMES,
  polyline,
  relevantDomain,
  THETA_RANGE,
  THETA_SYMBOL,
} from './models.ts';

const GRID_POINTS = 300;
const SWEEP_STEPS = 60;
const STEPS_PER_SECOND = 8;
/** Lowest relative log-likelihood drawn. */
const LOG_FLOOR = -12;
/** Half width of the drawn tangent, as a fraction of the domain. */
const TANGENT_HALF_WIDTH = 0.12;
const PANEL_GAP = 30;
/** Largest change of the log-likelihood along each half of the tangent. */
const TANGENT_RISE = 3;
/** Extra room on each side of the plausible region. */
const DOMAIN_PAD = 0.1;
/** The domain stops before the curve reaches the drawing floor, so no flat clipped segment appears. */
const DOMAIN_FLOOR = -9;

interface ScoreViewProps {
  title: string;
  model: Model;
  theta: number;
  n: number;
  seed: SeedState;
}

/**
 * A point sweeps the parameter axis. Above, the tangent to the
 * log-likelihood at that point; below, the score, which is the slope of that
 * tangent. The score is positive left of the maximum, negative right of it
 * and zero exactly at the maximum likelihood estimate.
 */
export function ScoreView({ title, model, theta: t0, n: n0, seed }: ScoreViewProps) {
  const range = THETA_RANGE[model.id];
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'theta',
        label: 'Parámetro verdadero',
        symbol: THETA_SYMBOL[model.id],
        ...range,
        default: t0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 2,
        max: 200,
        step: 1,
        default: n0,
      },
    ],
    [model.id, range, t0, n0],
  );
  const parameters = useParameters(definitions);
  const theta = Number(parameters.values.theta);
  const n = Number(parameters.values.n);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => model.sample(theta, random));
  }, [seed.seed, model, theta, n]);
  const [lo, hi] = useMemo(
    () => relevantDomain(model, data, DOMAIN_FLOOR, DOMAIN_PAD),
    [model, data],
  );
  const grid = useMemo(
    () => Array.from({ length: GRID_POINTS + 1 }, (_, i) => lo + ((hi - lo) * i) / GRID_POINTS),
    [lo, hi],
  );
  const sweep = useMemo(
    () =>
      Array.from(
        { length: SWEEP_STEPS + 1 },
        (_, i) => lo + ((hi - lo) * (i + 0.5)) / (SWEEP_STEPS + 1),
      ),
    [lo, hi],
  );
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${seed.seed}|${theta}|${n}|${run}`, () =>
    reducedMotion ? SWEEP_STEPS : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP_STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP_STEPS,
  });
  const hat = clampedMle(model, data);
  const done = step >= SWEEP_STEPS;
  // The sweep ends on the estimate itself, where the tangent is horizontal.
  const point = done ? hat : (sweep[step] ?? hat);
  const logValues = grid.map((t) => model.logLikelihood(data, t));
  const peak = model.logLikelihood(data, hat);
  const relative = logValues.map((v) => Math.max(LOG_FLOOR, v - peak));
  const scores = grid.map((t) => model.score(data, t));
  const sortedScores = scores.filter(Number.isFinite).sort((a, b) => a - b);
  const scoreLimit = Math.max(
    1,
    Math.abs(sortedScores[Math.floor(sortedScores.length * 0.1)] ?? 1),
    Math.abs(sortedScores[Math.floor(sortedScores.length * 0.9)] ?? 1),
  );
  const slope = model.score(data, point);
  const level = model.logLikelihood(data, point) - peak;
  const p = model.parameter;
  const header = `${p} = ${formatNumber(point, 3)}:\\quad U(${p}) = \\ell'(${p}) = ${formatNumber(slope, 4)}${done ? `\\quad\\text{(máximo: } U(\\hat{${p}}) = 0)` : ''}`;
  const sign = Math.abs(slope) < 1e-9 ? 'cero' : slope > 0 ? 'positiva' : 'negativa';
  const description =
    `Modelo ${MODEL_NAMES[model.id]} con ${n} observaciones. En ${formatNumber(point, 3)} la función score vale ${formatNumber(slope, 4)}, es decir, es ${sign}; ` +
    `se anula en el estimador de máxima verosimilitud ${formatNumber(hat, 3)}.`;
  // Short enough that the tangent stays inside the plot even where the curve is steep.
  const halfWidth = Math.min(
    (hi - lo) * TANGENT_HALF_WIDTH,
    TANGENT_RISE / Math.max(1e-9, Math.abs(slope)),
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Punto evaluado', value: formatNumber(point, 3) },
        { label: 'Score U', value: formatNumber(slope, 4), color: DATA_COLORS.tertiary },
        {
          label: 'Estimador de máxima verosimilitud',
          value: formatNumber(hat, 3),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Parámetro verdadero',
          value: formatNumber(theta, 2),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Log-verosimilitud relativa', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Tangente y función score', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Máximo', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Valor verdadero', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.75}
        minHeight={360}
        maxHeight={560}
        margins={{ top: 12, right: 20, bottom: 46, left: 64 }}
      >
        {(box) => {
          const panel = (box.inner.height - PANEL_GAP) / 2;
          const top = box.inner.top;
          const bottom = top + panel + PANEL_GAP;
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y1 = scaleLinear()
            .domain([LOG_FLOOR, 1])
            .range([top + panel, top]);
          const y2 = scaleLinear()
            .domain([-scoreLimit * 1.1, scoreLimit * 1.1])
            .range([bottom + panel, bottom])
            .clamp(true);
          const verticals = (y0: number) =>
            [
              [theta, DATA_COLORS.secondary, '6 4'],
              [hat, DATA_COLORS.highlight, undefined],
            ].map(([v, color, dash]) => (
              <line
                key={`${y0}-${String(color)}`}
                x1={x(Number(v))}
                x2={x(Number(v))}
                y1={y0}
                y2={y0 + panel}
                stroke={String(color)}
                strokeWidth={2}
                strokeDasharray={dash === undefined ? undefined : String(dash)}
              />
            ));
          return (
            <g>
              <Axis
                scale={y1}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="ℓ(θ) - ℓ(θ̂)"
              />
              <Axis
                scale={y2}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="U(θ)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom + panel}
                ticks={8}
                label={`Parámetro ${THETA_SYMBOL[model.id]}`}
              />
              <g aria-hidden="true">
                {verticals(top)}
                {verticals(bottom)}
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y2(0)}
                  y2={y2(0)}
                  stroke={DATA_COLORS.muted}
                  strokeWidth={1.5}
                />
                <polyline
                  points={polyline(grid, relative, x, y1)}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
                <polyline
                  points={polyline(grid, scores, x, y2)}
                  fill="none"
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2.5}
                />
                <line
                  x1={x(Math.max(lo, point - halfWidth))}
                  x2={x(Math.min(hi, point + halfWidth))}
                  y1={y1(
                    Math.max(LOG_FLOOR, level + slope * (Math.max(lo, point - halfWidth) - point)),
                  )}
                  y2={y1(
                    Math.max(LOG_FLOOR, level + slope * (Math.min(hi, point + halfWidth) - point)),
                  )}
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2.5}
                />
                <circle
                  cx={x(point)}
                  cy={y1(Math.max(LOG_FLOOR, level))}
                  r={6}
                  fill={DATA_COLORS.tertiary}
                />
                <circle cx={x(point)} cy={y2(slope)} r={6} fill={DATA_COLORS.tertiary} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
