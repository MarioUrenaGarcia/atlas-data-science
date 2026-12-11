import { useMemo, useState } from 'react';
import {
  gpRegression,
  kernel,
  linspace,
  sparseGpRegression,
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
const MAX_INDUCING = 15;
const STEPS_PER_SECOND = 1;
const NOISE_SD = 0.3;
const LENGTH_SCALE = 0.8;
const DOT_RADIUS = 2.5;
const MARK_SIZE = 7;

interface SparseViewProps {
  title: string;
  count: number;
  seed: number;
}

/** m inducing inputs evenly spaced inside the data range. */
const inducingPoints = (m: number) =>
  m === 1 ? [0] : Array.from({ length: m }, (_, i) => -4.5 + (9 * i) / (m - 1));

/**
 * Sparse GP: instead of conditioning on all n observations, the function is
 * summarized by its values at m inducing inputs, marked on the axis. The cost
 * drops from n^3 to n m^2. The animation adds inducing points; the sparse mean
 * approaches the exact one, drawn dashed, once m is large enough to follow the
 * wiggles of the data.
 */
export function SparseView({ title, count, seed: initialSeed }: SparseViewProps) {
  const seed = useSeed(initialSeed);
  const [m, setM] = useState(1);
  const playback = usePlayback({
    step: () => setM((value) => Math.min(MAX_INDUCING, value + 1)),
    reset: () => setM(1),
    rate: STEPS_PER_SECOND,
    done: m >= MAX_INDUCING,
  });
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    const xs = Array.from({ length: count }, () => random.uniform(X_RANGE[0], X_RANGE[1]));
    return { xs, ys: xs.map((x) => Math.sin(1.5 * x) + NOISE_SD * random.normal()) };
  }, [count, seed.seed]);
  const k = useMemo(() => kernel('rbf', { lengthScale: LENGTH_SCALE, variance: 1 }), []);
  const grid = useMemo(() => linspace(X_RANGE[0], X_RANGE[1], GRID), []);
  const exact = useMemo(
    () => gpRegression(k, data.xs, data.ys, grid, NOISE_SD ** 2),
    [k, data, grid],
  );
  const inducing = inducingPoints(m);
  const sparse = useMemo(
    () => sparseGpRegression(k, data.xs, data.ys, inducingPoints(m), grid, NOISE_SD ** 2),
    [k, data, grid, m],
  );
  const gap = Math.max(...sparse.mean.map((v, i) => Math.abs(v - (exact.mean[i] ?? 0))));
  const description =
    `${m} puntos inductores para ${count} datos: la mayor diferencia entre la media dispersa y la exacta es ${formatNumber(gap, 3)}. ` +
    `Costo relativo n m² / n³ = ${formatNumber((m * m) / (count * count), 4)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Puntos inductores m', value: String(m) },
        { label: 'Datos n', value: String(count) },
        {
          label: 'Máxima diferencia con la media exacta',
          value: formatNumber(gap, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Costo relativo m²/n²', value: formatNumber((m * m) / (count * count), 4) },
      ]}
      legend={[
        { label: 'Media dispersa y banda de ±2σ', color: DATA_COLORS.primary },
        { label: 'Media exacta', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Puntos inductores', color: DATA_COLORS.highlight },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\bar f_* \\approx \\mathbf{k}_{*m}\\big(\\sigma_n^2\\mathbf{K}_{mm} + \\mathbf{K}_{mn}\\mathbf{K}_{nm}\\big)^{-1}\\mathbf{K}_{mn}\\mathbf{y},\\quad m = ${m},\\ n = ${count},\\quad \\max|\\Delta| = ${formatNumber(gap, 3)}`}
      />
      <FunctionPlot xDomain={X_RANGE} yDomain={Y_RANGE} label={description} curves={[]}>
        {({ x, y }) => (
          <g aria-hidden="true">
            <Band
              xs={grid}
              mean={sparse.mean}
              sd={sparse.variance.map(Math.sqrt)}
              x={x}
              y={y}
              color={DATA_COLORS.primary}
            />
            <polyline
              points={grid.map((g, i) => `${x(g)},${y(exact.mean[i] ?? 0)}`).join(' ')}
              fill="none"
              stroke={DATA_COLORS.secondary}
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            {data.xs.map((px, i) => (
              <circle
                key={i}
                cx={x(px)}
                cy={y(data.ys[i] ?? 0)}
                r={DOT_RADIUS}
                fill={DATA_COLORS.text}
                fillOpacity={0.6}
              />
            ))}
            {inducing.map((z, i) => (
              <rect
                key={i}
                x={x(z) - MARK_SIZE / 2}
                y={y(Y_RANGE[0]) - MARK_SIZE - 2}
                width={MARK_SIZE}
                height={MARK_SIZE}
                fill={DATA_COLORS.highlight}
              />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
