import { useMemo, useState } from 'react';
import { gpRegression, kernel, linspace } from '../../../lib/ml/gaussianProcess.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Band } from './Band.tsx';
import styles from './GaussianProcessViz.module.css';

const X_RANGE: [number, number] = [-5, 5];
const Y_RANGE: [number, number] = [-3, 3];
const GRID = 120;
/** log10 of the length scale goes from -1 to 1 in steps of 0.1, l from 0.1 to 10. */
const LOG_MIN = -1;
const LOG_MAX = 1;
const LOG_STEPS = 20;
const STEPS_PER_SECOND = 2;
const DOT_RADIUS = 5;

interface HyperparamViewProps {
  title: string;
  points: readonly (readonly [number, number])[];
  noise: number;
}

const scaleAt = (i: number) => 10 ** (LOG_MIN + ((LOG_MAX - LOG_MIN) * i) / LOG_STEPS);

/**
 * The length scale is chosen by maximizing the log marginal likelihood, which
 * trades data fit against complexity. Left: the fit for the current length
 * scale. Right: the log marginal likelihood against log10 l, with its maximum.
 * Short scales chase every point, long scales flatten the curve.
 */
export function HyperparamView({ title, points, noise }: HyperparamViewProps) {
  const [step, setStep] = useState(0);
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(LOG_STEPS, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= LOG_STEPS,
  });
  const xs = useMemo(() => points.map((p) => p[0]), [points]);
  const ys = useMemo(() => points.map((p) => p[1]), [points]);
  const grid = useMemo(() => linspace(X_RANGE[0], X_RANGE[1], GRID), []);
  const curve = useMemo(
    () =>
      Array.from({ length: LOG_STEPS + 1 }, (_, i) => {
        const l = scaleAt(i);
        return gpRegression(kernel('rbf', { lengthScale: l, variance: 1 }), xs, ys, [0], noise)
          .logMarginal;
      }),
    [xs, ys, noise],
  );
  const bestIndex = curve.indexOf(Math.max(...curve));
  const l = scaleAt(step);
  const post = useMemo(
    () => gpRegression(kernel('rbf', { lengthScale: l, variance: 1 }), xs, ys, grid, noise),
    [l, xs, ys, grid, noise],
  );
  const sd = post.variance.map(Math.sqrt);
  const lml = curve[step] ?? 0;
  const yMin = Math.min(...curve) - 1;
  const yMax = Math.max(...curve) + 1;
  const description =
    `Escala l = ${formatNumber(l, 3)}: log verosimilitud marginal ${formatNumber(lml, 3)}; ` +
    `el máximo de la rejilla está en l = ${formatNumber(scaleAt(bestIndex), 3)}, con ${formatNumber(curve[bestIndex] ?? 0, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Escala de longitud l', value: formatNumber(l, 3) },
        {
          label: 'Log verosimilitud marginal',
          value: formatNumber(lml, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Mejor l de la rejilla', value: formatNumber(scaleAt(bestIndex), 3) },
        { label: 'Ruido σ²ₙ', value: formatNumber(noise, 3) },
      ]}
      legend={[
        { label: 'Media posterior y banda de ±2σ', color: DATA_COLORS.primary },
        { label: 'Log verosimilitud marginal', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Valor actual', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\log p(\\mathbf{y} \\mid \\mathbf{X}, l) = -\\tfrac{1}{2}\\mathbf{y}^\\top\\mathbf{K}_y^{-1}\\mathbf{y} - \\tfrac{1}{2}\\log|\\mathbf{K}_y| - \\tfrac{n}{2}\\log 2\\pi = ${formatNumber(lml, 3)},\\quad l = ${formatNumber(l, 3)}`}
      />
      <div className={styles.pair}>
        <FunctionPlot
          xDomain={X_RANGE}
          yDomain={Y_RANGE}
          label={`Ajuste. ${description}`}
          curves={[]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              <Band xs={grid} mean={post.mean} sd={sd} x={x} y={y} color={DATA_COLORS.primary} />
              {points.map(([px, py], i) => (
                <circle key={i} cx={x(px)} cy={y(py)} r={DOT_RADIUS} fill={DATA_COLORS.text} />
              ))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={[LOG_MIN, LOG_MAX]}
          yDomain={[yMin, yMax]}
          xLabel="log₁₀ l"
          label={`Log verosimilitud marginal. ${description}`}
          curves={[]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              <polyline
                points={curve
                  .map((v, i) => `${x(LOG_MIN + ((LOG_MAX - LOG_MIN) * i) / LOG_STEPS)},${y(v)}`)
                  .join(' ')}
                fill="none"
                stroke={DATA_COLORS.secondary}
                strokeWidth={2.5}
              />
              <circle
                cx={x(LOG_MIN + ((LOG_MAX - LOG_MIN) * step) / LOG_STEPS)}
                cy={y(lml)}
                r={DOT_RADIUS + 1}
                fill={DATA_COLORS.highlight}
              />
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
