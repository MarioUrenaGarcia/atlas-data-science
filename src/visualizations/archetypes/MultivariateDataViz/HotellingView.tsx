import { scaleLinear } from 'd3-scale';
import { useId, useMemo, useState } from 'react';
import { fisherF, studentT } from '../../../lib/distributions/continuous.ts';
import { ellipsePoints } from '../../../lib/distributions/multivariate.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  covarianceMatrix,
  hotellingOneSample,
  meanVector,
} from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DEFAULT_COVARIANCE_2, drawSample, formatVector } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

const POINTS_PER_SECOND = 6;
const HALF_WIDTH = 4;
const ASPECT = 0.75;
/** Population mean used when none is given: close to the origin, so the test has something to detect. */
const DEFAULT_HOTELLING_MEAN = [0.4, 0.1];

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

/**
 * One-sample Hotelling T² test in two dimensions. The ellipse is the
 * 100(1 - α) % confidence region for the mean vector: the μ₀ for which the
 * test does not reject. The rectangle combines the two univariate t
 * intervals; points inside the rectangle but outside the ellipse are rejected
 * by the joint test although each coordinate alone looks fine, because the
 * test uses the correlation. The hypothesized mean μ₀ can be dragged.
 */
export function HotellingView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const clipId = `recorte-${useId().replace(/:/g, '')}`;
  const mean = config.media ?? DEFAULT_HOTELLING_MEAN;
  const sigma = config.covarianza ?? DEFAULT_COVARIANCE_2;
  const n = config.n ?? 30;
  const alpha = config.alfa ?? 0.05;
  const names = config.nombres ?? ['x₁', 'x₂'];
  const sample = useMemo(() => drawSample(mean, sigma, n, seed.seed), [mean, sigma, n, seed.seed]);
  const [mu0, setMu0] = useState<[number, number]>(() => [
    config.mu0?.[0] ?? 0,
    config.mu0?.[1] ?? 0,
  ]);
  const [run, setRun] = useState(0);
  const [count, update] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () => 5);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(n, previous + 1)),
    reset: () => setRun((value) => value + 1),
    rate: POINTS_PER_SECOND,
    done: count >= n,
  });
  const visible = sample.slice(0, count);
  const xbar = meanVector(visible);
  const s = covarianceMatrix(visible);
  const p = 2;
  const test = hotellingOneSample(visible, mu0);
  const fCritical = fisherF(p, count - p).quantile(1 - alpha);
  const t2Critical = ((p * (count - 1)) / (count - p)) * fCritical;
  const rejected = test.t2 > t2Critical;
  // Confidence region: n (x̄ - μ)ᵀ S^{-1} (x̄ - μ) <= T²_crit, an ellipse with covariance S / n.
  const region = ellipsePoints(
    xbar,
    s.map((row) => row.map((value) => value / count)),
    t2Critical,
  );
  const tCritical = studentT(count - 1).quantile(1 - alpha / 2);
  const halfWidths = [0, 1].map((j) => tCritical * Math.sqrt((s[j]?.[j] ?? 0) / count));
  const halfHeight = HALF_WIDTH * ASPECT;
  const header =
    `T^2 = ${count}\\,(\\bar{\\mathbf{x}} - \\boldsymbol{\\mu}_0)^\\top \\mathbf{S}^{-1} (\\bar{\\mathbf{x}} - \\boldsymbol{\\mu}_0) = ${formatNumber(test.t2, 2)}` +
    `\\ ${rejected ? '>' : '\\le'}\\ T^2_{\\text{crít}} = ${formatNumber(t2Critical, 2)}`;
  const description =
    `Prueba T² de Hotelling con ${count} observaciones: media muestral ${formatVector(xbar)}, μ₀ = ${formatVector(mu0)}. ` +
    `T² = ${formatNumber(test.t2, 2)}, F = ${formatNumber(test.f, 2)} con ${test.df1} y ${test.df2} grados de libertad, valor p ${formatNumber(test.pValue, 4)}. ` +
    (rejected ? `Se rechaza H₀ al nivel ${alpha}.` : `No se rechaza H₀ al nivel ${alpha}.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Observaciones', value: `${count} de ${n}` },
        { label: 'Media muestral', value: formatVector(xbar), color: DATA_COLORS.text },
        { label: 'μ₀ (arrastrable)', value: formatVector(mu0), color: DATA_COLORS.highlight },
        { label: 'T²', value: formatNumber(test.t2, 3) },
        { label: `F (${test.df1}, ${test.df2})`, value: formatNumber(test.f, 3) },
        { label: 'Valor p', value: formatNumber(test.pValue, 4) },
        {
          label: 'Decisión',
          value: rejected ? 'rechazar H₀' : 'no rechazar H₀',
          color: rejected ? DATA_COLORS.negative : DATA_COLORS.positive,
        },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' },
        {
          label: `Región de confianza del ${formatNumber(100 * (1 - alpha), 0)} % para μ`,
          color: DATA_COLORS.tertiary,
          shape: 'line',
        },
        { label: 'Intervalos t de cada variable', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'μ₀ de la hipótesis nula', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ChartSvg interactive label={description} aspect={ASPECT} minHeight={280} maxHeight={520}>
        {(box) => {
          const x = scaleLinear()
            .domain([-HALF_WIDTH, HALF_WIDTH])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([-halfHeight, halfHeight])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const clamp = (v: number, h: number) => Math.min(h, Math.max(-h, v));
          return (
            <>
              <defs>
                <clipPath id={clipId}>
                  <rect
                    x={box.inner.left}
                    y={box.inner.top}
                    width={box.inner.width}
                    height={box.inner.height}
                  />
                </clipPath>
              </defs>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={names[1] ?? 'x₂'}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label={names[0] ?? 'x₁'}
              />
              <g aria-hidden="true" clipPath={`url(#${clipId})`}>
                {visible.map((pt, i) => (
                  <circle
                    key={i}
                    cx={x(pt[0] ?? 0)}
                    cy={y(pt[1] ?? 0)}
                    r={3.5}
                    fill={DATA_COLORS.primary}
                    fillOpacity={0.55}
                  />
                ))}
                <rect
                  x={x((xbar[0] ?? 0) - (halfWidths[0] ?? 0))}
                  y={y((xbar[1] ?? 0) + (halfWidths[1] ?? 0))}
                  width={x(halfWidths[0] ?? 0) - x(-(halfWidths[0] ?? 0))}
                  height={y(-(halfWidths[1] ?? 0)) - y(halfWidths[1] ?? 0)}
                  fill="none"
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                <path
                  d={`M${region.map((pt) => `${x(pt[0] ?? 0)},${y(pt[1] ?? 0)}`).join('L')}Z`}
                  fill={DATA_COLORS.tertiary}
                  fillOpacity={0.15}
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2}
                />
                <circle cx={x(xbar[0] ?? 0)} cy={y(xbar[1] ?? 0)} r={5} fill={DATA_COLORS.text} />
              </g>
              <DraggablePoint
                x={x(mu0[0])}
                y={y(mu0[1])}
                radius={8}
                color={DATA_COLORS.highlight}
                label="Media de la hipótesis nula μ₀"
                valueText={`${formatVector(mu0)}, T² ${formatNumber(test.t2, 2)}`}
                onDrag={(px, py) =>
                  setMu0([clamp(x.invert(px), HALF_WIDTH), clamp(y.invert(py), halfHeight)])
                }
              />
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
