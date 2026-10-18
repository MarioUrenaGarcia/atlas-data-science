import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Model } from '../../../lib/inference/likelihood.ts';
import { minimize1d } from '../../../lib/inference/robust.ts';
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
import styles from './LikelihoodLab.module.css';
import { clampedMle, MODEL_NAMES, polyline, THETA_RANGE, THETA_SYMBOL } from './models.ts';

export type TransformId = 'media' | 'momios' | 'logaritmo';

interface Transform {
  apply: (theta: number) => number;
  /** Parameter that corresponds to a value of eta. */
  invert: (eta: number) => number;
  /** LaTeX of eta as a function of the parameter p. */
  tex: (p: string) => string;
  name: string;
}

const TRANSFORMS: Record<TransformId, Transform> = {
  media: {
    apply: (t) => 1 / t,
    invert: (e) => 1 / e,
    tex: (p) => `\\frac{1}{${p}}`,
    name: 'el inverso del parámetro',
  },
  momios: {
    apply: (t) => t / (1 - t),
    invert: (e) => e / (1 + e),
    tex: (p) => `\\frac{${p}}{1 - ${p}}`,
    name: 'los momios',
  },
  logaritmo: {
    apply: (t) => Math.log(t),
    invert: (e) => Math.exp(e),
    tex: (p) => `\\log ${p}`,
    name: 'el logaritmo del parámetro',
  },
};

const GRID_POINTS = 300;
const SWEEP_STEPS = 50;
const STEPS_PER_SECOND = 8;
/** Relative log-likelihood below which parameter values are left out of the plot. */
const RELEVANT_FLOOR = -8;

interface InvarianceViewProps {
  title: string;
  model: Model;
  theta: number;
  n: number;
  transform: TransformId;
  seed: SeedState;
}

/**
 * The same likelihood drawn against the parameter and against a monotone
 * transformation eta = g(parameter). Every height is reached at matching
 * points, so the highest point on the right is g of the highest point on the
 * left: the estimate of g is g of the estimate.
 */
export function InvarianceView({
  title,
  model,
  theta: t0,
  n: n0,
  transform: transformId,
  seed,
}: InvarianceViewProps) {
  const transform = TRANSFORMS[transformId];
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
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 2,
        max: 200,
        step: 1,
        default: n0,
      },
    ],
    [model.id, range, t0, n0],
  );
  const parameters = useParameters(definitions);
  const theta = Number(parameters.values.theta);
  const n = Number(parameters.values.n);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => model.sample(theta, random));
  }, [seed.seed, model, theta, n]);
  const hat = clampedMle(model, data);
  // Keep the region where the likelihood is not negligible, so both axes stay readable.
  const grid = useMemo(() => {
    const top = model.logLikelihood(data, clampedMle(model, data));
    const [lo, hi] = model.domain;
    const all = Array.from(
      { length: GRID_POINTS + 1 },
      (_, i) => lo + ((hi - lo) * i) / GRID_POINTS,
    );
    const kept = all.filter((t) => model.logLikelihood(data, t) - top > RELEVANT_FLOOR);
    const a = kept[0] ?? lo;
    const b = kept[kept.length - 1] ?? hi;
    return Array.from({ length: GRID_POINTS + 1 }, (_, i) => a + ((b - a) * i) / GRID_POINTS);
  }, [model, data]);
  const peak = model.logLikelihood(data, hat);
  const relative = grid.map((t) => Math.exp(model.logLikelihood(data, t) - peak));
  const etas = grid.map(transform.apply);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${seed.seed}|${theta}|${n}|${run}`, () =>
    reducedMotion ? SWEEP_STEPS : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP_STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP_STEPS,
  });
  const done = step >= SWEEP_STEPS;
  const first = grid[0] ?? hat;
  const last = grid[grid.length - 1] ?? hat;
  const point = done ? hat : first + ((last - first) * step) / SWEEP_STEPS;
  const height = Math.exp(model.logLikelihood(data, point) - peak);
  const eta = transform.apply(point);
  const etaHat = transform.apply(hat);
  // Independent search over eta, evaluating the likelihood at the parameter each eta maps back to.
  const etaArgmax = minimize1d(
    (e) => -model.logLikelihood(data, transform.invert(e)),
    Math.min(...etas),
    Math.max(...etas),
  );
  const p = model.parameter;
  const header = `${p} = ${formatNumber(point, 3)} \\;\\mapsto\\; \\eta = ${transform.tex(formatNumber(point, 3))} = ${formatNumber(eta, 3)},\\quad \\frac{L}{L_{\\max}} = ${formatNumber(height, 3)}${done ? `\\quad\\Rightarrow\\quad \\hat{\\eta} = ${transform.tex(`\\hat{${p}}`)} = ${formatNumber(etaHat, 3)}` : ''}`;
  const description =
    `Verosimilitud de un modelo ${MODEL_NAMES[model.id]} con ${n} observaciones, dibujada contra el parámetro y contra ${transform.name}. ` +
    `El máximo está en ${formatNumber(hat, 3)} y, en la nueva escala, en ${formatNumber(etaHat, 3)}, que es la transformación del primero.`;
  const etaDomain: [number, number] = [Math.min(...etas), Math.max(...etas)];

  const panel = (
    xs: number[],
    domain: [number, number],
    marker: number,
    peakAt: number,
    label: string,
    ariaLabel: string,
  ) => (
    <ChartSvg
      label={ariaLabel}
      aspect={0.75}
      minHeight={220}
      maxHeight={340}
      margins={{ top: 12, right: 16, bottom: 46, left: 56 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain(domain)
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear()
          .domain([0, 1.08])
          .range([box.inner.top + box.inner.height, box.inner.top]);
        return (
          <g>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={4}
              label="L / L máx"
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={5}
              label={label}
            />
            <g aria-hidden="true">
              <line
                x1={x(peakAt)}
                x2={x(peakAt)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2}
              />
              <polyline
                points={polyline(xs, relative, x, y)}
                fill="none"
                stroke={DATA_COLORS.primary}
                strokeWidth={3}
              />
              <line
                x1={box.inner.left}
                x2={box.inner.left + box.inner.width}
                y1={y(height)}
                y2={y(height)}
                stroke={DATA_COLORS.muted}
                strokeDasharray="4 4"
              />
              <circle cx={x(marker)} cy={y(height)} r={6} fill={DATA_COLORS.tertiary} />
            </g>
          </g>
        );
      }}
    </ChartSvg>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `Estimador de ${THETA_SYMBOL[model.id]}`,
          value: formatNumber(hat, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Transformación del estimador', value: formatNumber(etaHat, 3) },
        {
          label: 'Máximo buscado directamente en η',
          value: formatNumber(etaArgmax, 3),
        },
        {
          label: 'Altura relativa del punto',
          value: formatNumber(height, 3),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Verosimilitud relativa', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Punto recorrido', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Máximo', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        {panel(
          grid,
          [first, last],
          point,
          hat,
          `Parámetro ${THETA_SYMBOL[model.id]}`,
          `Verosimilitud contra el parámetro, con máximo en ${formatNumber(hat, 3)}.`,
        )}
        {panel(
          etas,
          etaDomain,
          eta,
          etaHat,
          'η = g(parámetro)',
          `Verosimilitud contra ${transform.name}, con máximo en ${formatNumber(etaHat, 3)}.`,
        )}
      </div>
    </VizFrame>
  );
}
