import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { gamma } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { gammaMethodOfMoments } from '../../../lib/inference/likelihood.ts';
import { Random } from '../../../lib/random/index.ts';
import { histogram, mean, variance } from '../../../lib/stats/index.ts';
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
import { growingSizes } from './models.ts';

const SIZE_STEPS = 36;
const STEPS_PER_SECOND = 4;
const BINS = 30;
const CURVE_POINTS = 200;
/** The plot reaches this many standard deviations above the mean. */
const TAIL_SDS = 4.5;
const MIN_SIZE = 2;

interface MomentsViewProps {
  title: string;
  shape: number;
  rate: number;
  nMax: number;
  seed: SeedState;
}

/**
 * Method of moments for a gamma distribution. As the sample grows, the
 * sample mean and variance settle and so do the estimates obtained by
 * equating them to alpha / beta and alpha / beta squared; the fitted
 * density converges to the true one.
 */
export function MomentsView({ title, shape: a0, rate: b0, nMax, seed }: MomentsViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'shape',
        label: 'Forma verdadera',
        symbol: 'α',
        min: 0.5,
        max: 20,
        step: 0.5,
        default: a0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'rate',
        label: 'Tasa verdadera',
        symbol: 'β',
        min: 0.1,
        max: 10,
        step: 0.1,
        default: b0,
        digits: 1,
      },
    ],
    [a0, b0],
  );
  const parameters = useParameters(definitions);
  const shape = Number(parameters.values.shape);
  const rate = Number(parameters.values.rate);
  const sizes = useMemo(() => growingSizes(nMax, SIZE_STEPS).filter((v) => v >= MIN_SIZE), [nMax]);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: nMax }, () => random.gamma(shape, rate));
  }, [seed.seed, shape, rate, nMax]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, setShown] = useResettableState<number>(
    `${seed.seed}|${shape}|${rate}|${run}`,
    () => (reducedMotion ? sizes.length : 1),
  );
  const playback = usePlayback({
    step: () => setShown((v) => Math.min(sizes.length, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: shown >= sizes.length,
  });
  const n = sizes[shown - 1] ?? MIN_SIZE;
  const sample = data.slice(0, n);
  const m1 = mean(sample);
  const m2 = variance(sample, true);
  const fit = gammaMethodOfMoments(sample);
  const truth = gamma(shape, rate);
  const fitted =
    Number.isFinite(fit.alpha) && fit.alpha > 0 ? gamma(fit.alpha, fit.beta) : undefined;
  const hi = shape / rate + (TAIL_SDS * Math.sqrt(shape)) / rate;
  const bins = histogram(
    sample.filter((v) => v <= hi),
    BINS,
    [0, hi],
  );
  const width = hi / BINS;
  const densities = bins.map((b) => b.count / (n * width));
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => (hi * (i + 0.5)) / (CURVE_POINTS + 1),
  );
  const trueCurve = xs.map((v) => truth.pdf(v));
  const fitCurve = fitted ? xs.map((v) => fitted.pdf(v)) : [];
  const yMax = Math.max(...trueCurve, ...densities.slice(1)) * 1.25;
  const f = (v: number) => formatNumber(v, 3);
  const header = `n = ${n}:\\quad \\bar{x} = ${f(m1)},\\ \\hat{\\sigma}^2 = ${f(m2)}\\quad\\Rightarrow\\quad \\hat{\\alpha} = \\frac{\\bar{x}^2}{\\hat{\\sigma}^2} = ${f(fit.alpha)},\\ \\hat{\\beta} = \\frac{\\bar{x}}{\\hat{\\sigma}^2} = ${f(fit.beta)}`;
  const description =
    `Método de momentos para una gamma con forma ${formatNumber(shape, 1)} y tasa ${formatNumber(rate, 1)}. ` +
    `Con ${n} datos, la media es ${f(m1)} y la varianza ${f(m2)}, de donde la forma estimada es ${f(fit.alpha)} y la tasa ${f(fit.beta)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tamaño de muestra n', value: String(n) },
        { label: 'Media muestral', value: f(m1) },
        { label: 'Varianza muestral (divisor n)', value: f(m2) },
        { label: 'Forma estimada', value: f(fit.alpha), color: DATA_COLORS.tertiary },
        { label: 'Tasa estimada', value: f(fit.beta), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Histograma de los datos', color: DATA_COLORS.neutral },
        { label: 'Densidad verdadera', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Densidad ajustada por momentos', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, yMax])
            .range([box.inner.top + box.inner.height, box.inner.top])
            .clamp(true);
          const line = (ys: number[]) => xs.map((v, i) => `${x(v)},${y(ys[i] ?? 0)}`).join(' ');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Densidad"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label="x"
              />
              <g aria-hidden="true">
                {bins.map((b, i) => (
                  <rect
                    key={b.x0}
                    x={x(b.x0) + 0.5}
                    width={Math.max(0, x(b.x1) - x(b.x0) - 1)}
                    y={y(densities[i] ?? 0)}
                    height={y(0) - y(densities[i] ?? 0)}
                    fill={DATA_COLORS.neutral}
                    opacity={0.6}
                  />
                ))}
                <polyline
                  points={line(trueCurve)}
                  fill="none"
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                {fitted && (
                  <polyline
                    points={line(fitCurve)}
                    fill="none"
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={3}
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
