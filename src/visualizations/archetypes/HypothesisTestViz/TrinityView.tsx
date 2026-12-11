import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { chiSquare } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { binomialTrinity } from '../../../lib/inference/tests.ts';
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

const SWEEP = 60;
const STEPS_PER_SECOND = 6;
const CURVE_POINTS = 300;
const P_MIN = 0.005;
const P_MAX = 0.995;
const LOG_FLOOR = -12;
const TANGENT_HALF = 0.08;
const SWEEP_HALF_WIDTH = 0.25;

const chi1 = chiSquare(1);

function logLik(x: number, n: number, p: number): number {
  return (x > 0 ? x * Math.log(p) : 0) + (n - x > 0 ? (n - x) * Math.log(1 - p) : 0);
}

interface TrinityViewProps {
  title: string;
  n: number;
  successes: number;
}

/**
 * The three classical large-sample tests read off one log-likelihood. The
 * likelihood ratio measures the vertical drop from the maximum to p0, Wald
 * the horizontal distance from the estimate to p0 scaled by the curvature at
 * the estimate, and the score the slope at p0 scaled by the information at
 * p0. All three are compared with a chi-square with one degree of freedom.
 */
export function TrinityView({ title, n: n0, successes: x0 }: TrinityViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Ensayos',
        symbol: 'n',
        min: 5,
        max: 200,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'x',
        label: 'Éxitos observados',
        symbol: 'x',
        min: 0,
        max: 200,
        step: 1,
        default: x0,
      },
    ],
    [n0, x0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const x = Math.min(n, Number(parameters.values.x));
  const hat = x / n;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${n}|${x}|${run}`, () =>
    reducedMotion ? SWEEP : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP,
  });
  // The sweep stays near the estimate, where the three statistics are comparable and the curve is not clipped.
  const from = Math.max(0.02, hat - SWEEP_HALF_WIDTH);
  const to = Math.min(0.98, hat + SWEEP_HALF_WIDTH);
  const p0 = from + ((to - from) * step) / SWEEP;
  const stats = binomialTrinity(x, n, p0);
  const pv = (s: number) => (Number.isFinite(s) ? 1 - chi1.cdf(s) : 0);
  const top = logLik(x, n, Math.min(P_MAX, Math.max(P_MIN, hat)));
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => P_MIN + ((P_MAX - P_MIN) * i) / CURVE_POINTS,
  );
  const rel = xs.map((p) => Math.max(LOG_FLOOR, logLik(x, n, p) - top));
  const level0 = Math.max(LOG_FLOOR, logLik(x, n, p0) - top);
  const slope = x / p0 - (n - x) / (1 - p0);
  const f = (v: number) => formatNumber(v, 3);
  const header = `p_0 = ${formatNumber(p0, 3)}:\\quad \\underbrace{2[\\ell(\\hat{p}) - \\ell(p_0)]}_{\\text{RV}} = ${f(stats.lr)},\\quad \\underbrace{\\frac{(\\hat{p} - p_0)^2}{\\hat{p}(1 - \\hat{p})/n}}_{\\text{Wald}} = ${f(stats.wald)},\\quad \\underbrace{\\frac{(\\hat{p} - p_0)^2}{p_0(1 - p_0)/n}}_{\\text{score}} = ${f(stats.score)}`;
  const description =
    `${x} éxitos en ${n} ensayos, estimación ${formatNumber(hat, 3)}. Para p0 = ${formatNumber(p0, 3)}: ` +
    `razón de verosimilitudes ${f(stats.lr)} (p = ${formatNumber(pv(stats.lr), 4)}), Wald ${f(stats.wald)} (p = ${formatNumber(pv(stats.wald), 4)}) y score ${f(stats.score)} (p = ${formatNumber(pv(stats.score), 4)}).`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'p₀ probada', value: formatNumber(p0, 3) },
        {
          label: 'Razón de verosimilitudes (valor p)',
          value: `${f(stats.lr)} (${formatNumber(pv(stats.lr), 4)})`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Wald (valor p)',
          value: `${f(stats.wald)} (${formatNumber(pv(stats.wald), 4)})`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Score (valor p)',
          value: `${f(stats.score)} (${formatNumber(pv(stats.score), 4)})`,
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Log-verosimilitud relativa', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Caída vertical: razón de verosimilitudes',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Distancia horizontal: Wald', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Pendiente en p₀: score', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          const xScale = scaleLinear()
            .domain([0, 1])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([LOG_FLOOR, 1])
            .range([box.inner.top + box.inner.height, box.inner.top])
            .clamp(true);
          const dx = TANGENT_HALF;
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="ℓ(p) - ℓ(p̂)"
              />
              <Axis
                scale={xScale}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={10}
                label="Proporción p"
              />
              <g aria-hidden="true">
                <polyline
                  points={xs.map((p, i) => `${xScale(p)},${y(rel[i] ?? LOG_FLOOR)}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.text}
                  strokeWidth={2.5}
                />
                <line
                  x1={xScale(p0)}
                  x2={xScale(p0)}
                  y1={y(0)}
                  y2={y(level0)}
                  stroke={DATA_COLORS.primary}
                  strokeWidth={4}
                />
                <line
                  x1={xScale(hat)}
                  x2={xScale(p0)}
                  y1={y(0)}
                  y2={y(0)}
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={4}
                />
                <line
                  x1={xScale(Math.max(0, p0 - dx))}
                  x2={xScale(Math.min(1, p0 + dx))}
                  y1={y(level0 - slope * dx)}
                  y2={y(level0 + slope * dx)}
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={3}
                />
                <circle cx={xScale(p0)} cy={y(level0)} r={6} fill={DATA_COLORS.tertiary} />
                <circle cx={xScale(hat)} cy={y(0)} r={6} fill={DATA_COLORS.text} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
