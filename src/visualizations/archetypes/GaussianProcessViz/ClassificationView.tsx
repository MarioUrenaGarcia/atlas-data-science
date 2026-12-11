import { useMemo, useState } from 'react';
import { gpClassification, kernel, linspace } from '../../../lib/ml/gaussianProcess.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Band } from './Band.tsx';
import styles from './GaussianProcessViz.module.css';

const X_RANGE: [number, number] = [-5, 5];
const GRID = 100;
const STEPS_PER_SECOND = 0.8;
const DOT_RADIUS = 5;
/** Signal variance of the latent function; large enough for confident probabilities. */
const LATENT_VARIANCE = 9;
const PROBE = 0;

interface ClassificationViewProps {
  title: string;
  points: readonly (readonly [number, -1 | 1])[];
  lengthScale: number;
}

/**
 * GP classification: a latent function f gets a GP prior and the class
 * probability is the logistic of f. The posterior over f is not Gaussian; the
 * Laplace approximation replaces it with a Gaussian at its mode. Left: latent
 * mean and band. Right: P(y = 1 | x), which stays near 1/2 far from the data.
 * The animation adds labeled points one at a time.
 */
export function ClassificationView({ title, points, lengthScale }: ClassificationViewProps) {
  const [shown, setShown] = useState(2);
  const playback = usePlayback({
    step: () => setShown((value) => Math.min(points.length, value + 1)),
    reset: () => setShown(2),
    rate: STEPS_PER_SECOND,
    done: shown >= points.length,
  });
  const used = useMemo(() => points.slice(0, shown), [points, shown]);
  const grid = useMemo(() => linspace(X_RANGE[0], X_RANGE[1], GRID), []);
  const k = useMemo(() => kernel('rbf', { lengthScale, variance: LATENT_VARIANCE }), [lengthScale]);
  const out = useMemo(
    () =>
      gpClassification(
        k,
        used.map((p) => p[0]),
        used.map((p) => p[1]),
        [...grid, PROBE],
      ),
    [k, used, grid],
  );
  const mean = out.mean.slice(0, -1);
  const sd = out.variance.slice(0, -1).map(Math.sqrt);
  const probability = out.probability.slice(0, -1);
  const p0 = out.probability[out.probability.length - 1] ?? 0.5;
  const description =
    `${shown} puntos etiquetados: P(y = 1 | x = 0) = ${formatNumber(p0, 3)}; ` +
    `el modo latente se encontró en ${out.iterations} iteraciones de Newton.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Puntos', value: `${shown} de ${points.length}` },
        { label: 'P(y = 1 | x = 0)', value: formatNumber(p0, 3), color: DATA_COLORS.highlight },
        { label: 'Iteraciones de Newton', value: String(out.iterations) },
      ]}
      legend={[
        { label: 'Función latente: media y banda de ±2σ', color: DATA_COLORS.primary },
        { label: 'Probabilidad de la clase +1', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Clase +1', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Clase −1', color: DATA_COLORS.tertiary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(y = 1 \\mid x_*) \\approx \\sigma\\!\\left(\\frac{\\bar f_*}{\\sqrt{1 + \\pi\\,\\mathbb{V}[f_*]/8}}\\right),\\quad P(y = 1 \\mid 0) = ${formatNumber(p0, 3)}`}
      />
      <div className={styles.pair}>
        <FunctionPlot
          xDomain={X_RANGE}
          yDomain={[-6, 6]}
          label={`Función latente. ${description}`}
          curves={[]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              <Band xs={grid} mean={mean} sd={sd} x={x} y={y} color={DATA_COLORS.primary} />
              {used.map(([px, label], i) => (
                <circle
                  key={i}
                  cx={x(px)}
                  cy={y(label * 4)}
                  r={DOT_RADIUS}
                  fill={label === 1 ? DATA_COLORS.secondary : DATA_COLORS.tertiary}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={X_RANGE}
          yDomain={[-0.05, 1.05]}
          label={`Probabilidad. ${description}`}
          curves={[]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              <line
                x1={x(X_RANGE[0])}
                x2={x(X_RANGE[1])}
                y1={y(0.5)}
                y2={y(0.5)}
                stroke={DATA_COLORS.muted}
                strokeDasharray="4 4"
              />
              <polyline
                points={grid.map((g, i) => `${x(g)},${y(probability[i] ?? 0.5)}`).join(' ')}
                fill="none"
                stroke={DATA_COLORS.highlight}
                strokeWidth={3}
              />
              {used.map(([px, label], i) => (
                <circle
                  key={i}
                  cx={x(px)}
                  cy={y(label === 1 ? 1 : 0)}
                  r={DOT_RADIUS}
                  fill={label === 1 ? DATA_COLORS.secondary : DATA_COLORS.tertiary}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
