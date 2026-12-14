import { useMemo } from 'react';
import { grid, trapezoid } from '../../../lib/bayes/priors.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { densityTop, f2, f3 } from '../ConjugateLab/shared.ts';
import type { SummaryLabConfig } from './schema.ts';
import { closedMode, familyTex, familyText, plotRange, posteriorOf } from './shared.ts';
import styles from './SummaryLab.module.css';

const CANDIDATES = 40;
const RATE = 5;
const GRID_SIZE = 801;

/**
 * Each point estimate minimizes an expected loss: the mean minimizes the
 * expected squared error and the median the expected absolute error. A
 * candidate estimate sweeps the axis while both expected losses are drawn
 * as functions of it, with their minima at the mean and the median.
 */
export function LossView({ title, config }: { title: string; config: SummaryLabConfig }) {
  const d = useMemo(() => posteriorOf(config), [config]);
  const range = useMemo(() => plotRange(config, d), [config, d]);
  const xs = useMemo(() => grid(range[0], range[1], GRID_SIZE), [range]);
  const weights = useMemo(() => xs.map((x) => d.pdf(x)), [xs, d]);
  const mean = d.mean;
  const variance = d.variance;
  const median = d.quantile(0.5);
  const mode = closedMode(config);
  const squared = (a: number) => variance + (mean - a) ** 2;
  // E|theta - a| on the grid; the density is normalized again on the plotted range.
  const absolute = useMemo(() => {
    const total = trapezoid(xs, weights);
    return (a: number) =>
      trapezoid(
        xs,
        weights.map((w, i) => w * Math.abs((xs[i] ?? 0) - a)),
      ) / total;
  }, [xs, weights]);

  const { index, playback } = useStepTimeline({
    count: CANDIDATES,
    rate: RATE,
    resetKey: JSON.stringify(config),
  });
  const candidate = range[0] + ((range[1] - range[0]) * index) / CANDIDATES;
  const lossTop = Math.max(
    squared(range[0]),
    squared(range[1]),
    absolute(range[0]),
    absolute(range[1]),
  );
  const densTop = densityTop(
    [(x) => d.pdf(x)],
    [range[0] + (range[1] - range[0]) * 0.002, range[1]],
  );

  const description =
    `Posterior ${familyText(config)}: media ${f3(mean)}, mediana ${f3(median)}, moda ${f3(mode)}. ` +
    `Estimación candidata ${f3(candidate)}: pérdida cuadrática esperada ${f3(squared(candidate))} y pérdida absoluta esperada ${f3(absolute(candidate))}. ` +
    `La cuadrática es mínima en la media (${f3(variance)}) y la absoluta en la mediana (${f3(absolute(median))}).`;

  const vertical =
    (at: number, height: (v: number) => number, color: string, dashed = true) =>
    ({ x, y }: { x: (v: number) => number; y: (v: number) => number }) => (
      <line
        key={`${at}-${color}`}
        aria-hidden="true"
        x1={x(at)}
        x2={x(at)}
        y1={y(0)}
        y2={y(height(at))}
        stroke={color}
        strokeWidth={2}
        strokeDasharray={dashed ? '4 3' : undefined}
      />
    );

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Posterior', value: familyText(config) },
        { label: 'Media', value: f3(mean), color: DATA_COLORS.primary },
        { label: 'Mediana', value: f3(median), color: DATA_COLORS.secondary },
        { label: 'Moda (MAP)', value: f3(mode), color: DATA_COLORS.tertiary },
        { label: 'Estimación candidata a', value: f3(candidate), color: DATA_COLORS.highlight },
        { label: 'E[(θ - a)²]', value: f3(squared(candidate)) },
        { label: 'E|θ - a|', value: f3(absolute(candidate)) },
      ]}
      legend={[
        { label: 'Densidad posterior', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Pérdida cuadrática esperada (mínima en la media)',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        {
          label: 'Pérdida absoluta esperada (mínima en la mediana)',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        { label: 'Moda', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Estimación candidata', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pérdidas esperadas según la estimación',
        columns: ['a', 'E[(θ - a)²]', 'E|θ - a|'],
        rows: Array.from({ length: 9 }, (_, i) => {
          const a = range[0] + ((range[1] - range[0]) * (i + 1)) / 10;
          return [f3(a), f3(squared(a)), f3(absolute(a))];
        }),
      }}
    >
      <FormulaLine
        tex={`${familyTex(config)}:\\ \\arg\\min_a \\mathbb{E}[(\\theta - a)^2] = ${f3(mean)},\\quad \\arg\\min_a \\mathbb{E}|\\theta - a| = ${f3(median)},\\quad \\text{moda} = ${f3(mode)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={`Densidad posterior. ${description}`}
        xDomain={range}
        yDomain={[0, densTop]}
        xLabel={config.eje}
        minHeight={180}
        maxHeight={260}
        curves={[{ f: (x: number) => d.pdf(x), color: DATA_COLORS.neutral, width: 3 }]}
      >
        {(scales) => (
          <>
            {vertical(mean, (x) => d.pdf(x), DATA_COLORS.primary)(scales)}
            {vertical(median, (x) => d.pdf(x), DATA_COLORS.secondary)(scales)}
            {vertical(mode, (x) => d.pdf(x), DATA_COLORS.tertiary)(scales)}
            {vertical(candidate, (x) => d.pdf(x), DATA_COLORS.highlight, false)(scales)}
          </>
        )}
      </FunctionPlot>
      <FunctionPlot
        label={`Pérdidas esperadas. ${description}`}
        xDomain={range}
        yDomain={[0, lossTop]}
        xLabel={`estimación a (${config.eje})`}
        minHeight={180}
        maxHeight={260}
        curves={[
          { f: squared, color: DATA_COLORS.primary, width: 3 },
          { f: absolute, color: DATA_COLORS.secondary, width: 3 },
        ]}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <circle cx={x(mean)} cy={y(squared(mean))} r={5} fill={DATA_COLORS.primary} />
            <circle cx={x(median)} cy={y(absolute(median))} r={5} fill={DATA_COLORS.secondary} />
            <circle
              cx={x(candidate)}
              cy={y(squared(candidate))}
              r={4}
              fill={DATA_COLORS.highlight}
            />
            <circle
              cx={x(candidate)}
              cy={y(absolute(candidate))}
              r={4}
              fill={DATA_COLORS.highlight}
            />
          </g>
        )}
      </FunctionPlot>
      <p className={styles.caption}>
        Arriba, la densidad posterior (área 1) con la media, la mediana y la moda. Abajo, la pérdida
        esperada de cada estimación a; los puntos llenos marcan los mínimos. Varianza posterior:{' '}
        {f2(variance)}.
      </p>
    </VizFrame>
  );
}
