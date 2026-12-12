import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  emStep,
  mixtureLogLikelihood,
  type MixtureState,
} from '../../../lib/inference/likelihood.ts';
import { Random } from '../../../lib/random/index.ts';
import { histogram, mean, standardDeviation } from '../../../lib/stats/index.ts';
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

const ITERATIONS = 60;
const STEPS_PER_SECOND = 3;
const TRUE_WEIGHT = 0.4;
const BINS = 36;
const CURVE_POINTS = 200;
/** Initial means start this many deviations from the overall mean, deliberately off. */
const START_OFFSET = 0.3;

/** Equal weights, both deviations equal to the overall one and means close together. */
function initialState(data: readonly number[]): MixtureState {
  const m = mean(data);
  const s = standardDeviation(data);
  return {
    weight: 0.5,
    mu1: m - START_OFFSET * s,
    mu2: m + START_OFFSET * s,
    sigma1: s,
    sigma2: s,
  };
}

interface EmViewProps {
  title: string;
  n: number;
  separation: number;
  seed: SeedState;
}

/**
 * EM for a mixture of two normals. The E step colors each point by the
 * probability that it came from the first component; the M step refits each
 * component as a weighted normal. The right panel shows the log-likelihood,
 * which never decreases from one iteration to the next.
 */
export function EmView({ title, n: n0, separation: s0, seed }: EmViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 50,
        max: 1000,
        step: 50,
        default: n0,
      },
      {
        type: 'number',
        key: 'separation',
        label: 'Separación entre medias',
        symbol: 'Δ',
        min: 0.5,
        max: 8,
        step: 0.5,
        default: s0,
        digits: 1,
      },
    ],
    [n0, s0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const separation = Number(parameters.values.separation);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () =>
      random.uniform(0, 1) < TRUE_WEIGHT
        ? random.normal(-separation / 2, 1)
        : random.normal(separation / 2, 1),
    );
  }, [seed.seed, n, separation]);
  const states = useMemo(() => {
    let current = initialState(data);
    const out = [current];
    for (let k = 0; k < ITERATIONS; k += 1) {
      current = emStep(data, current);
      out.push(current);
    }
    return out;
  }, [data]);
  const logLiks = useMemo(() => states.map((s) => mixtureLogLikelihood(data, s)), [states, data]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [k, setK] = useResettableState<number>(`${seed.seed}|${n}|${separation}|${run}`, () =>
    reducedMotion ? ITERATIONS : 0,
  );
  const playback = usePlayback({
    step: () => setK((v) => Math.min(ITERATIONS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: k >= ITERATIONS,
  });
  const state = states[Math.min(k, states.length - 1)] ?? initialState(data);
  const level = logLiks[k] ?? 0;
  const lo = Math.min(...data) - 0.5;
  const hi = Math.max(...data) + 0.5;
  const bins = histogram(data, BINS, [lo, hi]);
  const width = (hi - lo) / BINS;
  const c1 = normal(state.mu1, state.sigma1);
  const c2 = normal(state.mu2, state.sigma2);
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );
  const f1 = xs.map((v) => state.weight * c1.pdf(v));
  const f2 = xs.map((v) => (1 - state.weight) * c2.pdf(v));
  const densityMax =
    Math.max(...bins.map((b) => b.count / (n * width)), ...f1.map((v, i) => v + (f2[i] ?? 0))) *
    1.1;
  const f = (v: number) => formatNumber(v, 3);
  const header = `\\text{iteración } ${k}:\\quad \\hat{\\pi} = ${f(state.weight)},\\ \\hat{\\mu}_1 = ${f(state.mu1)},\\ \\hat{\\mu}_2 = ${f(state.mu2)},\\ \\hat{\\sigma}_1 = ${f(state.sigma1)},\\ \\hat{\\sigma}_2 = ${f(state.sigma2)},\\quad \\ell = ${formatNumber(level, 5)}`;
  const description =
    `Algoritmo EM para una mezcla de dos normales con ${n} datos, peso verdadero ${TRUE_WEIGHT} y medias en ${f(-separation / 2)} y ${f(separation / 2)}. ` +
    `Iteración ${k}: peso ${f(state.weight)}, medias ${f(state.mu1)} y ${f(state.mu2)}, log-verosimilitud ${formatNumber(level, 5)}.`;
  const llMin = Math.min(...logLiks);
  const llMax = Math.max(...logLiks);
  const llPad = Math.max(1, (llMax - llMin) * 0.08);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Iteración', value: String(k) },
        { label: 'Peso del componente 1', value: f(state.weight), color: DATA_COLORS.primary },
        { label: 'Media 1', value: f(state.mu1), color: DATA_COLORS.primary },
        { label: 'Media 2', value: f(state.mu2), color: DATA_COLORS.secondary },
        { label: 'Log-verosimilitud', value: formatNumber(level, 5), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Histograma de los datos', color: DATA_COLORS.neutral },
        { label: 'Componente 1 ponderado', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Componente 2 ponderado', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Mezcla', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Log-verosimilitud por iteración', color: DATA_COLORS.tertiary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Histograma y mezcla ajustada en la iteración ${k}.`}
          aspect={0.7}
          minHeight={220}
          maxHeight={360}
          margins={{ top: 12, right: 16, bottom: 46, left: 56 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([lo, hi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, densityMax])
              .range([box.inner.top + box.inner.height, box.inner.top]);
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
                  {bins.map((b) => (
                    <rect
                      key={b.x0}
                      x={x(b.x0) + 0.5}
                      width={Math.max(0, x(b.x1) - x(b.x0) - 1)}
                      y={y(b.count / (n * width))}
                      height={y(0) - y(b.count / (n * width))}
                      fill={DATA_COLORS.neutral}
                      opacity={0.6}
                    />
                  ))}
                  <polyline
                    points={line(f1)}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={2.5}
                  />
                  <polyline
                    points={line(f2)}
                    fill="none"
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={2.5}
                  />
                  <polyline
                    points={line(f1.map((v, i) => v + (f2[i] ?? 0)))}
                    fill="none"
                    stroke={DATA_COLORS.text}
                    strokeWidth={2}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Log-verosimilitud por iteración, ahora ${formatNumber(level, 5)}.`}
          aspect={0.7}
          minHeight={220}
          maxHeight={360}
          margins={{ top: 24, right: 16, bottom: 46, left: 60 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([0, ITERATIONS])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([llMin - llPad, llMax + llPad])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  format={(v) => formatNumber(v, 0)}
                />
                {/* The axis title goes above the axis: values such as -1725 leave no room beside it. */}
                <text x={box.inner.left} y={box.inner.top - 10} className={styles.chartLabel}>
                  ℓ
                </text>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={6}
                  label="Iteración"
                />
                <g aria-hidden="true">
                  <polyline
                    points={logLiks
                      .slice(0, k + 1)
                      .map((v, i) => `${x(i)},${y(v)}`)
                      .join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={2}
                  />
                  {logLiks.slice(0, k + 1).map((v, i) => (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(v)}
                      r={i === k ? 6 : 3.5}
                      fill={DATA_COLORS.tertiary}
                    />
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
