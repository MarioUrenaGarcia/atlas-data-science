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
  growingSizes,
  logLikelihoodTex,
  MODEL_NAMES,
  parameterGrid,
  polyline,
  THETA_RANGE,
  THETA_SYMBOL,
} from './models.ts';

const GRID_POINTS = 300;
const SIZE_STEPS = 40;
const STEPS_PER_SECOND = 5;
/** Lowest relative log-likelihood drawn; below it the curve is clipped. */
const LOG_FLOOR = -10;

interface CurveViewProps {
  title: string;
  model: Model;
  theta: number;
  nMax: number;
  logScale: boolean;
  /** Overlays the quadratic approximation given by the observed information. */
  showCurvature: boolean;
  seed: SeedState;
}

/**
 * The likelihood of a growing sample, scaled so its maximum is 1 (or 0 on
 * the log scale). Each new observation multiplies the likelihood by another
 * factor, so the curve narrows around the true parameter; its curvature at
 * the peak is the observed information.
 */
export function CurveView({
  title,
  model,
  theta: t0,
  nMax,
  logScale: l0,
  showCurvature,
  seed,
}: CurveViewProps) {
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
      ...(showCurvature
        ? []
        : [{ type: 'toggle', key: 'log', label: 'Escala logarítmica', default: l0 } as const]),
    ],
    [model.id, range, t0, l0, showCurvature],
  );
  const parameters = useParameters(definitions);
  const theta = Number(parameters.values.theta);
  const logScale = showCurvature || Boolean(parameters.values.log);
  const sizes = useMemo(() => growingSizes(nMax, SIZE_STEPS), [nMax]);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: nMax }, () => model.sample(theta, random));
  }, [seed.seed, model, theta, nMax]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, setShown] = useResettableState<number>(`${seed.seed}|${theta}|${run}`, () =>
    reducedMotion ? sizes.length : 1,
  );
  const playback = usePlayback({
    step: () => setShown((v) => Math.min(sizes.length, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: shown >= sizes.length,
  });
  const n = sizes[shown - 1] ?? 1;
  const sample = data.slice(0, n);
  const grid = useMemo(() => parameterGrid(model, GRID_POINTS), [model]);
  const logValues = grid.map((t) => model.logLikelihood(sample, t));
  const peak = Math.max(...logValues.filter(Number.isFinite));
  const relative = logValues.map((v) => (Number.isFinite(v) ? v - peak : LOG_FLOOR));
  const curve = logScale
    ? relative.map((v) => Math.max(LOG_FLOOR, v))
    : relative.map((v) => Math.exp(v));
  const hat = clampedMle(model, sample);
  const observed = model.observedInformation(sample, hat);
  const expected = n * model.fisherInformation(hat);
  const se = 1 / Math.sqrt(observed);
  const quadratic = grid.map((t) => Math.max(LOG_FLOOR, -0.5 * observed * (t - hat) ** 2));
  const p = model.parameter;
  const header = showCurvature
    ? `n = ${n}:\\quad J(\\hat{${p}}) = -\\ell''(\\hat{${p}}) = ${formatNumber(observed, 4)},\\quad n\\,I(\\hat{${p}}) = ${formatNumber(expected, 4)},\\quad \\frac{1}{\\sqrt{J}} = ${formatNumber(se, 3)}`
    : `n = ${n}:\\quad ${logLikelihoodTex(model, sample)},\\quad \\hat{${p}} = ${formatNumber(hat, 3)}`;
  const description =
    `Verosimilitud de un modelo ${MODEL_NAMES[model.id]} con n = ${n} y parámetro verdadero ${formatNumber(theta, 2)}. ` +
    `El máximo está en ${formatNumber(hat, 3)}` +
    (showCurvature
      ? `; la información observada es ${formatNumber(observed, 4)} y el error estándar aproximado ${formatNumber(se, 3)}.`
      : '.');
  const [lo, hi] = model.domain;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tamaño de muestra n', value: String(n) },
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
        { label: 'Información observada', value: formatNumber(observed, 4) },
        ...(showCurvature
          ? [
              { label: 'Información esperada n I', value: formatNumber(expected, 4) },
              { label: 'Error estándar aproximado', value: formatNumber(se, 3) },
            ]
          : []),
      ]}
      legend={[
        {
          label: logScale ? 'Log-verosimilitud relativa' : 'Verosimilitud relativa',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        ...(showCurvature
          ? [
              {
                label: 'Aproximación cuadrática',
                color: DATA_COLORS.tertiary,
                shape: 'line',
              } as const,
            ]
          : []),
        { label: 'Máximo', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Valor verdadero', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 64 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain(logScale ? [LOG_FLOOR, 0.5] : [0, 1.08])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const vertical = (v: number, color: string, dash?: string) => (
            <line
              x1={x(v)}
              x2={x(v)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={color}
              strokeWidth={2}
              strokeDasharray={dash}
            />
          );
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={logScale ? 'ℓ(θ) - ℓ(θ̂)' : 'L(θ) / L(θ̂)'}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label={`Parámetro ${THETA_SYMBOL[model.id]}`}
              />
              <g aria-hidden="true">
                {vertical(theta, DATA_COLORS.secondary, '6 4')}
                {vertical(hat, DATA_COLORS.highlight)}
                {showCurvature && (
                  <polyline
                    points={polyline(grid, quadratic, x, y)}
                    fill="none"
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={2}
                    strokeDasharray="5 3"
                  />
                )}
                <polyline
                  points={polyline(grid, curve, x, y)}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
