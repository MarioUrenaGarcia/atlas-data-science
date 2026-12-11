import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { chiSquare } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const MAX_STUDIES = 2000;
const STEPS_PER_SECOND = 10;
const BINS = 40;
const CURVE_POINTS = 200;

interface Sim {
  statistics: number[];
  exceed: number;
}

interface WilksViewProps {
  title: string;
  n: number;
  lambda: number;
  groups: number;
  seed: SeedState;
}

/** -2 log of the likelihood ratio for H0: every Poisson rate equals lambda0, one rate per group. */
function poissonLrt(groups: readonly (readonly number[])[], lambda0: number): number {
  let total = 0;
  for (const g of groups) {
    const n = g.length;
    const s = g.reduce((a, b) => a + b, 0);
    const hat = s / n;
    total += 2 * ((s > 0 ? s * Math.log(hat / lambda0) : 0) - n * (hat - lambda0));
  }
  return total;
}

/**
 * Under the null hypothesis, minus twice the log likelihood ratio is
 * approximately chi-square with as many degrees of freedom as restrictions.
 * Here k Poisson rates are all fixed at lambda0, so the reference is a
 * chi-square with k degrees of freedom; with few counts the discreteness of
 * the data makes the approximation rougher.
 */
export function WilksView({ title, n: n0, lambda: l0, groups: k0, seed }: WilksViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Observaciones por grupo',
        symbol: 'n',
        min: 1,
        max: 200,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'lambda',
        label: 'Tasa bajo H₀',
        symbol: 'λ₀',
        min: 0.2,
        max: 10,
        step: 0.1,
        default: l0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'k',
        label: 'Parámetros restringidos',
        symbol: 'k',
        min: 1,
        max: 5,
        step: 1,
        default: k0,
      },
    ],
    [n0, l0, k0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const lambda = Number(parameters.values.lambda);
  const k = Number(parameters.values.k);
  const ref = chiSquare(k);
  const crit = ref.quantile(0.95);
  const [run, setRun] = useState(0);
  const runKey = `${n}|${lambda}|${k}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    statistics: [],
    exceed: 0,
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const fresh: number[] = [];
      let exceed = prev.exceed;
      for (let c = 0; c < count && prev.statistics.length + fresh.length < MAX_STUDIES; c += 1) {
        const groups = Array.from({ length: k }, () =>
          Array.from({ length: n }, () => g.poisson(lambda)),
        );
        const stat = poissonLrt(groups, lambda);
        fresh.push(stat);
        if (stat > crit) exceed += 1;
      }
      return { statistics: [...prev.statistics, ...fresh], exceed };
    });
  };
  const playback = usePlayback({
    step: () => draw(5),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.statistics.length >= MAX_STUDIES,
  });
  const total = sim.statistics.length;
  const hi = Math.max(10, ref.quantile(0.995));
  const width = hi / BINS;
  const counts = Array.from({ length: BINS }, () => 0);
  for (const s of sim.statistics) {
    const i = Math.min(BINS - 1, Math.max(0, Math.floor(s / width)));
    counts[i] = (counts[i] ?? 0) + 1;
  }
  const dens = counts.map((c) => (total ? c / (total * width) : 0));
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => (hi * (i + 0.5)) / (CURVE_POINTS + 1),
  );
  const yMax =
    Math.max(0.3, ...dens.slice(1), ...xs.map((v) => ref.pdf(v)).filter((v) => v < 2)) * 1.1;
  const rate = total ? sim.exceed / total : Number.NaN;
  const header = `-2\\log\\Lambda = 2\\sum_{j=1}^{${k}}\\Big[S_j\\log\\frac{\\bar{x}_j}{\\lambda_0} - n(\\bar{x}_j - \\lambda_0)\\Big] \\;\\dot\\sim\\; \\chi^2_{${k}},\\quad P(-2\\log\\Lambda > ${formatNumber(crit, 2)}) \\approx ${formatNumber(rate, 3)}`;
  const description =
    `${total} simulaciones bajo la hipótesis nula con ${k} grupos de ${n} conteos de Poisson con tasa ${formatNumber(lambda, 1)}. ` +
    `La proporción de estadísticos mayores que ${formatNumber(crit, 2)}, el cuantil 95 % de la ji cuadrada con ${k} grados, es ${formatNumber(rate, 3)} frente a 0.05.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Simulaciones', value: String(total) },
        { label: 'Valor crítico χ² al 95 %', value: formatNumber(crit, 3) },
        {
          label: 'Proporción que lo supera',
          value: formatNumber(rate, 3),
          color: DATA_COLORS.negative,
        },
        { label: 'Proporción esperada', value: '0.050' },
      ]}
      legend={[
        { label: 'Histograma de -2 log Λ simulado', color: DATA_COLORS.secondary },
        {
          label: `Densidad ji cuadrada con ${k} grados`,
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Valor crítico', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 52 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, yMax])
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
                label="Densidad"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label="-2 log Λ"
              />
              <g aria-hidden="true">
                {dens.map((v, i) => (
                  <rect
                    key={i}
                    x={x(i * width) + 0.5}
                    width={Math.max(0, x(width) - x(0) - 1)}
                    y={y(v)}
                    height={y(0) - y(v)}
                    fill={DATA_COLORS.secondary}
                    opacity={0.7}
                  />
                ))}
                <polyline
                  points={xs.map((v) => `${x(v)},${y(ref.pdf(v))}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={2.5}
                />
                <line
                  x1={x(crit)}
                  x2={x(crit)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="5 4"
                  strokeWidth={2}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
