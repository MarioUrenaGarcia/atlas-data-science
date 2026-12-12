import { scaleLinear, scaleLog } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { logTicks } from '../../../lib/format/ticks.ts';
import { gmmObjective, minimize1d, optimalWeight } from '../../../lib/inference/robust.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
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
import styles from './EstimatingEquationsLab.module.css';

const SIZE_STEPS = 30;
const MIN_SIZE = 10;
const STEPS_PER_SECOND = 4;
const CURVE_POINTS = 200;
/** 95 % quantile of a chi-square with one degree of freedom. */
const CHI2_1_95 = 3.841;
const IDENTITY: [number, number, number, number] = [1, 0, 0, 1];

interface Estimates {
  n: number;
  first: number;
  second: number;
  identity: number;
  optimal: number;
  weight: [number, number, number, number];
  j: number;
}

const SERIES = [
  { key: 'first', label: 'Momentos con la media', color: DATA_COLORS.primary },
  { key: 'second', label: 'Momentos con el segundo momento', color: DATA_COLORS.secondary },
  { key: 'identity', label: 'GMM con W identidad', color: DATA_COLORS.quaternary },
  { key: 'optimal', label: 'GMM con W óptima', color: DATA_COLORS.tertiary },
] as const;

function estimate(sample: readonly number[], hi: number): Estimates {
  const n = sample.length;
  const m2 = mean(sample.map((x) => x * x));
  const identity = minimize1d((l) => gmmObjective(sample, l, IDENTITY), 0.01, hi);
  const weight = optimalWeight(sample, identity);
  const optimal = minimize1d((l) => gmmObjective(sample, l, weight), 0.01, hi);
  return {
    n,
    first: mean(sample),
    second: (-1 + Math.sqrt(1 + 4 * m2)) / 2,
    identity,
    optimal,
    weight,
    j: n * gmmObjective(sample, optimal, weight),
  };
}

interface GmmViewProps {
  title: string;
  lambda: number;
  nMax: number;
  dispersion: number;
  seed: SeedState;
}

/**
 * Two moment conditions for one Poisson mean: E[X] = lambda and
 * E[X^2] = lambda + lambda^2. Each alone gives a method of moments
 * estimate; GMM combines both by minimizing g' W g, and with the optimal
 * weight n Q at the minimum is Hansen's J statistic, which flags
 * overdispersed counts where the two conditions cannot hold together.
 */
export function GmmView({ title, lambda: l0, nMax, dispersion: d0, seed }: GmmViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'lambda',
        label: 'Media verdadera',
        symbol: 'λ',
        min: 0.5,
        max: 8,
        step: 0.5,
        default: l0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'dispersion',
        label: 'Varianza entre media',
        symbol: 'φ',
        min: 1,
        max: 5,
        step: 0.5,
        default: d0,
        digits: 1,
      },
    ],
    [l0, d0],
  );
  const parameters = useParameters(definitions);
  const lambda = Number(parameters.values.lambda);
  const dispersion = Number(parameters.values.dispersion);
  const hi = 2.5 * lambda + 2;
  const sizes = useMemo(() => {
    const out = new Set<number>();
    for (let k = 0; k < SIZE_STEPS; k += 1)
      out.add(Math.round(MIN_SIZE * (nMax / MIN_SIZE) ** (k / (SIZE_STEPS - 1))));
    return [...out].sort((a, b) => a - b);
  }, [nMax]);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    // Gamma-mixed Poisson counts have mean lambda and variance dispersion times lambda.
    const shape = dispersion > 1 ? lambda / (dispersion - 1) : Number.POSITIVE_INFINITY;
    return Array.from({ length: nMax }, () =>
      random.poisson(Number.isFinite(shape) ? random.gamma(shape, shape / lambda) : lambda),
    );
  }, [seed.seed, lambda, dispersion, nMax]);
  const path = useMemo(() => sizes.map((n) => estimate(data.slice(0, n), hi)), [data, sizes, hi]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, setShown] = useResettableState<number>(
    `${seed.seed}|${lambda}|${dispersion}|${run}`,
    () => (reducedMotion ? sizes.length : 1),
  );
  const playback = usePlayback({
    step: () => setShown((v) => Math.min(sizes.length, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: shown >= sizes.length,
  });
  const current = path[Math.min(shown, path.length) - 1];
  const n = current?.n ?? MIN_SIZE;
  const grid = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => 0.01 + ((hi - 0.01) * i) / CURVE_POINTS,
  );
  const visible = path.slice(0, shown);
  // n Q(lambda) with the optimal weight of the current sample; its minimum is the J statistic.
  const currentSample = data.slice(0, n);
  const nq = current ? grid.map((l) => n * gmmObjective(currentSample, l, current.weight)) : [];
  const nqMax = Math.max(4 * CHI2_1_95, 2 * (current?.j ?? 0));
  const f = (v: number | undefined) => formatNumber(v ?? Number.NaN, 3);
  const rejected = (current?.j ?? 0) > CHI2_1_95;
  const header = `n = ${n}:\\quad \\bar{g}(\\lambda) = \\begin{pmatrix} \\bar{x} - \\lambda \\\\ \\overline{x^2} - \\lambda - \\lambda^2 \\end{pmatrix},\\quad \\hat{\\lambda}_{\\text{GMM}} = \\arg\\min_\\lambda \\bar{g}^\\top \\mathbf{W} \\bar{g} = ${f(current?.optimal)},\\quad J = n\\,\\bar{g}^\\top \\mathbf{W} \\bar{g} = ${formatNumber(current?.j ?? 0, 2)}`;
  const description =
    `Conteos con media ${formatNumber(lambda, 1)} y varianza ${formatNumber(dispersion, 1)} veces la media; n = ${n}. ` +
    `Estimaciones: media ${f(current?.first)}, segundo momento ${f(current?.second)}, GMM con identidad ${f(current?.identity)}, GMM óptimo ${f(current?.optimal)}. ` +
    `Estadístico J = ${formatNumber(current?.j ?? 0, 2)}, ${rejected ? 'mayor' : 'menor'} que 3.84: ${rejected ? 'las dos condiciones de momentos no son compatibles con un modelo de Poisson' : 'no hay evidencia contra el modelo de Poisson'}.`;
  const allValues = path.flatMap((p) => [p.first, p.second, p.identity, p.optimal]);
  const yLo = Math.min(lambda * 0.6, ...allValues);
  const yHi = Math.max(lambda * 1.4, ...allValues);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tamaño de muestra n', value: String(n) },
        ...SERIES.map((s) => ({ label: s.label, value: f(current?.[s.key]), color: s.color })),
        {
          label: 'Estadístico J (umbral 3.84)',
          value: formatNumber(current?.j ?? 0, 2),
          color: rejected ? DATA_COLORS.negative : undefined,
        },
      ]}
      legend={[
        ...SERIES.map((s) => ({ label: s.label, color: s.color, shape: 'line' as const })),
        { label: 'Valor verdadero', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'n Q(λ) con W óptima y umbral 3.84', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Trayectorias de las cuatro estimaciones al crecer n. ${description}`}
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLog()
              .domain([sizes[0] ?? MIN_SIZE, nMax])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([yLo, yHi])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Estimación de λ"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  tickValues={logTicks(sizes[0] ?? MIN_SIZE, nMax)}
                  format={(v) => formatNumber(v, 0)}
                  label="n (escala log)"
                />
                <g aria-hidden="true">
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(lambda)}
                    y2={y(lambda)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="6 4"
                    strokeWidth={2}
                  />
                  {SERIES.map((s) => (
                    <polyline
                      key={s.key}
                      points={visible.map((p) => `${x(p.n)},${y(p[s.key])}`).join(' ')}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={s.key === 'optimal' ? 3 : 2}
                    />
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Criterio n Q de lambda con la ponderación óptima; mínimo en ${f(current?.optimal)}.`}
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([0.01, hi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, nqMax])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="n Q(λ)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="λ"
                />
                <g aria-hidden="true">
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(CHI2_1_95)}
                    y2={y(CHI2_1_95)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="4 4"
                  />
                  <polyline
                    points={grid.map((l, i) => `${x(l)},${y(nq[i] ?? 0)}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2.5}
                  />
                  <circle
                    cx={x(current?.optimal ?? lambda)}
                    cy={y(current?.j ?? 0)}
                    r={6}
                    fill={DATA_COLORS.tertiary}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
