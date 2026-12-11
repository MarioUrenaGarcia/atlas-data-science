import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { shrinkageMse } from '../../../lib/inference/shrinkage.ts';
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
const STEPS_PER_SECOND = 8;
const CURVE_POINTS = 200;
/** Half width of the plotted range of true means, in standard errors. */
const HALF_RANGE_SE = 5;

interface ContractionViewProps {
  title: string;
  c: number;
  n: number;
  sigma: number;
  target: number;
}

/**
 * Mean squared error, as a function of the true mean, of the sample mean and
 * of the shrunken estimate c times the sample mean plus (1 - c) times a
 * target. Shrinkage wins inside a band around the target and loses outside
 * it: it pays off only when the target is a good guess.
 */
export function ContractionView({ title, c: c0, n: n0, sigma, target }: ContractionViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'c',
        label: 'Peso de la media muestral',
        symbol: 'c',
        min: 0,
        max: 1,
        step: 0.05,
        default: c0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 1,
        max: 200,
        step: 1,
        default: n0,
      },
    ],
    [c0, n0],
  );
  const parameters = useParameters(definitions);
  const c = Number(parameters.values.c);
  const n = Number(parameters.values.n);
  const v = (sigma * sigma) / n;
  const se = Math.sqrt(v);
  const lo = target - HALF_RANGE_SE * se;
  const hi = target + HALF_RANGE_SE * se;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${c}|${n}|${run}`, () =>
    reducedMotion ? SWEEP : 0,
  );
  const playback = usePlayback({
    step: () => setStep((s) => Math.min(SWEEP, s + 1)),
    reset: () => setRun((s) => s + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP,
  });
  const mu = lo + ((hi - lo) * step) / SWEEP;
  const mseShrink = shrinkageMse(c, mu, target, v);
  // Shrinkage beats the sample mean while (mu - target)^2 < v (1 + c) / (1 - c).
  const halfBand = c < 1 ? se * Math.sqrt((1 + c) / (1 - c)) : Number.POSITIVE_INFINITY;
  const wins = mseShrink < v;
  const f = (x: number) => formatNumber(x, 3);
  const header = `\\mu = ${formatNumber(mu, 2)}:\\quad \\text{ECM}(c\\bar{X} + (1 - c)m_0) = \\underbrace{${f(c * c * v)}}_{c^2\\sigma^2/n} + \\underbrace{${f((1 - c) ** 2 * (mu - target) ** 2)}}_{(1 - c)^2(\\mu - m_0)^2} = ${f(mseShrink)}\\ ${wins ? '<' : '\\ge'}\\ \\frac{\\sigma^2}{n} = ${f(v)}`;
  const description =
    `Contracción de la media muestral hacia ${formatNumber(target, 2)} con peso c = ${formatNumber(c, 2)}, n = ${n} y desviación ${formatNumber(sigma, 2)}. ` +
    `Con media verdadera ${formatNumber(mu, 2)} el error cuadrático medio es ${f(mseShrink)} frente a ${f(v)} de la media muestral. ` +
    (Number.isFinite(halfBand)
      ? `La contracción gana cuando la media verdadera está a menos de ${f(halfBand)} del objetivo.`
      : 'Con c = 1 no hay contracción.');
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );
  const yMax = Math.max(v * 2.5, shrinkageMse(c, lo, target, v) * 0.6);

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Media verdadera μ', value: formatNumber(mu, 2) },
        { label: 'ECM de la media muestral', value: f(v), color: DATA_COLORS.neutral },
        { label: 'ECM del estimador contraído', value: f(mseShrink), color: DATA_COLORS.tertiary },
        {
          label: 'Zona favorable: distancia máxima al objetivo',
          value: Number.isFinite(halfBand) ? f(halfBand) : '∞',
        },
      ]}
      legend={[
        { label: 'Media muestral', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Estimador contraído', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Zona donde la contracción gana', color: DATA_COLORS.positive },
        { label: 'Objetivo m₀', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 60 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, yMax])
            .range([box.inner.top + box.inner.height, box.inner.top])
            .clamp(true);
          const bandLo = Math.max(lo, target - halfBand);
          const bandHi = Math.min(hi, target + halfBand);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="ECM"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="Media verdadera μ"
              />
              <g aria-hidden="true">
                <rect
                  x={x(bandLo)}
                  width={Math.max(0, x(bandHi) - x(bandLo))}
                  y={box.inner.top}
                  height={box.inner.height}
                  fill={DATA_COLORS.positive}
                  opacity={0.12}
                />
                <line
                  x1={x(target)}
                  x2={x(target)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(v)}
                  y2={y(v)}
                  stroke={DATA_COLORS.neutral}
                  strokeWidth={3}
                />
                <polyline
                  points={xs.map((m) => `${x(m)},${y(shrinkageMse(c, m, target, v))}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2.5}
                />
                <circle cx={x(mu)} cy={y(mseShrink)} r={6} fill={DATA_COLORS.tertiary} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
