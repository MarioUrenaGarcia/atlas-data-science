import { useMemo, useState } from 'react';
import {
  gpRegression,
  kernel,
  linspace,
  posteriorCovariance,
  sampleFunctions,
  type KernelId,
} from '../../../lib/ml/gaussianProcess.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Band } from './Band.tsx';

const X_RANGE: [number, number] = [-5, 5];
const Y_RANGE: [number, number] = [-3, 3];
const GRID = 120;
const SAMPLES = 3;
const STEPS_PER_SECOND = 0.8;
const DOT_RADIUS = 5;
const SAMPLE_COLORS = [DATA_COLORS.secondary, DATA_COLORS.tertiary, DATA_COLORS.quaternary];
/** Point where the readouts report the posterior mean and standard deviation. */
const PROBE = 0;
const HALF_DIGIT = 5e-4;

interface RegressionViewProps {
  title: string;
  points: readonly (readonly [number, number])[];
  kernelId: KernelId;
  lengthScale: number;
  noise: number;
  seed: number;
}

/**
 * GP regression as conditioning: before any data the band is the prior, two
 * standard deviations wide everywhere; each observation added by the
 * animation pins the functions near it, the band narrows there and the sample
 * functions bend to pass close to the points.
 */
export function RegressionView({
  title,
  points,
  kernelId,
  lengthScale,
  noise,
  seed: initialSeed,
}: RegressionViewProps) {
  const seed = useSeed(initialSeed);
  const [shown, setShown] = useState(0);
  const playback = usePlayback({
    step: () => setShown((value) => Math.min(points.length, value + 1)),
    reset: () => setShown(0),
    rate: STEPS_PER_SECOND,
    done: shown >= points.length,
  });
  const k = useMemo(
    () => kernel(kernelId, { lengthScale, variance: 1, period: 2 }),
    [kernelId, lengthScale],
  );
  const grid = useMemo(() => linspace(X_RANGE[0], X_RANGE[1], GRID), []);
  const used = useMemo(() => points.slice(0, shown), [points, shown]);
  const xs = useMemo(() => used.map((p) => p[0]), [used]);
  const ys = useMemo(() => used.map((p) => p[1]), [used]);
  const post = useMemo(() => gpRegression(k, xs, ys, grid, noise), [k, xs, ys, grid, noise]);
  const samples = useMemo(() => {
    const cov = posteriorCovariance(k, xs, grid, noise);
    // The seed is offset by the number of points so each step draws fresh, reproducible functions.
    return sampleFunctions(new Random(seed.seed + shown), post.mean, cov, SAMPLES);
  }, [k, xs, grid, noise, post, seed.seed, shown]);
  const probe = gpRegression(k, xs, ys, [PROBE], noise);
  // Means within rounding of zero are printed as 0 instead of -0.000.
  const mean0 = Math.abs(probe.mean[0] ?? 0) < HALF_DIGIT ? 0 : (probe.mean[0] ?? 0);
  const sd0 = Math.sqrt(probe.variance[0] ?? 0);
  const sd = post.variance.map(Math.sqrt);
  const description =
    `${shown} observaciones: en x = 0 la media posterior es ${formatNumber(mean0, 3)} y la desviación ${formatNumber(sd0, 3)}. ` +
    `Log verosimilitud marginal ${shown > 0 ? formatNumber(post.logMarginal, 3) : 'sin datos'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Observaciones', value: `${shown} de ${points.length}` },
        { label: 'Media en x = 0', value: formatNumber(mean0, 3), color: DATA_COLORS.primary },
        { label: 'Desviación en x = 0', value: formatNumber(sd0, 3) },
        {
          label: 'Log verosimilitud marginal',
          value: shown > 0 ? formatNumber(post.logMarginal, 3) : 'sin datos',
        },
      ]}
      legend={[
        { label: 'Media posterior y banda de ±2σ', color: DATA_COLORS.primary },
        { label: 'Funciones muestreadas', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Observaciones', color: DATA_COLORS.text, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\bar f(x_*) = \\mathbf{k}_*^\\top(\\mathbf{K} + \\sigma_n^2\\mathbf{I})^{-1}\\mathbf{y},\\quad \\bar f(0) = ${formatNumber(mean0, 3)},\\quad \\sqrt{\\mathbb{V}[f(0)]} = ${formatNumber(sd0, 3)},\\quad n = ${shown}`}
      />
      <FunctionPlot xDomain={X_RANGE} yDomain={Y_RANGE} label={description} curves={[]}>
        {({ x, y }) => (
          <g aria-hidden="true">
            <Band xs={grid} mean={post.mean} sd={sd} x={x} y={y} color={DATA_COLORS.primary} />
            {samples.map((s, i) => (
              <polyline
                key={i}
                points={grid
                  .map(
                    (g, j) =>
                      `${x(g)},${y(Math.max(Y_RANGE[0] - 1, Math.min(Y_RANGE[1] + 1, s[j] ?? 0)))}`,
                  )
                  .join(' ')}
                fill="none"
                stroke={SAMPLE_COLORS[i % SAMPLE_COLORS.length]}
                strokeWidth={1.5}
                strokeOpacity={0.8}
              />
            ))}
            {used.map(([px, py], i) => (
              <circle
                key={i}
                cx={x(px)}
                cy={y(py)}
                r={DOT_RADIUS}
                fill={DATA_COLORS.text}
                stroke="var(--color-surface)"
                strokeWidth={2}
              />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
