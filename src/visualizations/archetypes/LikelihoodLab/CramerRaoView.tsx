import { scaleLog } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { formatLogTick, logTicks } from '../../../lib/format/ticks.ts';
import { cramerRaoBound, type Model } from '../../../lib/inference/likelihood.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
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
import { MODEL_NAMES, THETA_RANGE, THETA_SYMBOL } from './models.ts';

const REPLICATIONS = 400;
const SIZE_COUNT = 16;
const MIN_SIZE = 5;
const STEPS_PER_SECOND = 3;
const BOUND_POINTS = 100;

/**
 * Cramér-Rao bound for an estimator whose mean is tau(theta). The exponential
 * rate estimate n / sum(X) has mean n lambda / (n - 1), so its bound carries
 * the factor tau'(lambda)^2 = (n / (n - 1))^2; the other estimates are unbiased.
 */
function correctedBound(model: Model, theta: number, n: number): number {
  const slope = model.id === 'exponencial' ? n / (n - 1) : 1;
  return slope * slope * cramerRaoBound(model, theta, n);
}

interface CramerRaoViewProps {
  title: string;
  model: Model;
  theta: number;
  nMax: number;
  seed: SeedState;
}

/**
 * For each sample size, the variance of the maximum likelihood estimate over
 * many simulated samples, against the Cramér-Rao bound on log-log axes.
 * Unbiased efficient estimators use 1 / (n I(theta)) and sit on it. The
 * exponential rate estimate has mean n theta / (n - 1), so its bound is
 * tau'(theta)^2 / (n I(theta)) with tau' = n / (n - 1); the variance stays
 * above that bound for small n and approaches it as n grows.
 */
export function CramerRaoView({ title, model, theta: t0, nMax, seed }: CramerRaoViewProps) {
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
    ],
    [model.id, range, t0],
  );
  const parameters = useParameters(definitions);
  const theta = Number(parameters.values.theta);
  const sizes = useMemo(() => {
    const out = new Set<number>();
    for (let k = 0; k < SIZE_COUNT; k += 1)
      out.add(Math.round(MIN_SIZE * (nMax / MIN_SIZE) ** (k / (SIZE_COUNT - 1))));
    return [...out].sort((a, b) => a - b);
  }, [nMax]);
  const results = useMemo(() => {
    const random = new Random(seed.seed);
    return sizes.map((n) => {
      const estimates = Array.from({ length: REPLICATIONS }, () =>
        model.mle(Array.from({ length: n }, () => model.sample(theta, random))),
      ).filter(Number.isFinite);
      return { n, mean: mean(estimates), variance: variance(estimates) };
    });
  }, [seed.seed, model, theta, sizes]);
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
  const current = results[shown - 1] ?? results[0];
  const n = current?.n ?? MIN_SIZE;
  const bound = correctedBound(model, theta, n);
  const observedVariance = current?.variance ?? bound;
  const ratio = bound / observedVariance;
  const p = model.parameter;
  const header = `n = ${n}:\\quad \\operatorname{Var}(\\hat{${p}}) \\approx ${formatNumber(observedVariance, 4)},\\quad \\frac{[\\tau'(${p})]^2}{n\\,I(${p})} = ${formatNumber(bound, 4)}${model.id === 'exponencial' ? `\\ \\big(\\tau(\\lambda) = \\tfrac{n}{n - 1}\\lambda\\big)` : ''},\\quad \\text{eficiencia} \\approx ${formatNumber(ratio, 3)}`;
  const description =
    `Modelo ${MODEL_NAMES[model.id]} con parámetro ${formatNumber(theta, 2)}; ${REPLICATIONS} muestras por tamaño. ` +
    `Con n = ${n} la varianza simulada del estimador es ${formatNumber(observedVariance, 4)} y la cota de Cramér-Rao ${formatNumber(bound, 4)}, ` +
    `una eficiencia de ${formatNumber(ratio, 3)}.`;
  const visible = results.slice(0, shown);
  const all = results
    .flatMap((r) => [r.variance, correctedBound(model, theta, r.n)])
    .filter((v) => v > 0);
  const yDomain: [number, number] = [Math.min(...all) * 0.7, Math.max(...all) * 1.4];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tamaño de muestra n', value: String(n) },
        {
          label: 'Varianza simulada',
          value: formatNumber(observedVariance, 4),
          color: DATA_COLORS.primary,
        },
        {
          label:
            model.id === 'exponencial'
              ? 'Cota para un estimador con media nλ/(n - 1)'
              : 'Cota de Cramér-Rao',
          value: formatNumber(bound, 4),
          color: DATA_COLORS.secondary,
        },
        { label: 'Eficiencia (cota / varianza)', value: formatNumber(ratio, 3) },
        { label: 'Media de las estimaciones', value: formatNumber(current?.mean ?? theta, 4) },
      ]}
      legend={[
        { label: 'Varianza simulada del estimador', color: DATA_COLORS.primary, shape: 'circle' },
        {
          label: model.id === 'exponencial' ? 'Cota τ′(λ)² / (n I(λ))' : 'Cota 1 / (n I(θ))',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 20, bottom: 46, left: 72 }}
      >
        {(box) => {
          const x = scaleLog()
            .domain([sizes[0] ?? MIN_SIZE, nMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLog()
            .domain(yDomain)
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const boundLine = Array.from({ length: BOUND_POINTS + 1 }, (_, i) => {
            const m =
              (sizes[0] ?? MIN_SIZE) * (nMax / (sizes[0] ?? MIN_SIZE)) ** (i / BOUND_POINTS);
            return `${x(m)},${y(correctedBound(model, theta, m))}`;
          }).join(' ');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                tickValues={logTicks(yDomain[0], yDomain[1], 5)}
                format={formatLogTick}
                label="Varianza (escala log)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                tickValues={logTicks(sizes[0] ?? MIN_SIZE, nMax)}
                format={(v) => formatNumber(v, 0)}
                label="Tamaño de muestra n (escala log)"
              />
              <g aria-hidden="true">
                <polyline
                  points={boundLine}
                  fill="none"
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2.5}
                />
                {visible.map((r) => (
                  <circle
                    key={r.n}
                    cx={x(r.n)}
                    cy={y(r.variance)}
                    r={5}
                    fill={DATA_COLORS.primary}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
