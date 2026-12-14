import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { hamiltonFilter } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './KalmanFilterViz.module.css';

const LENGTH = 160;
const CHUNKS = 16;
const SDS = [0.5, 0.8];
const EXPANSION_MEAN = 1;

const pdf = (x: number, m: number, s: number) =>
  Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

/**
 * Two-regime Markov switching model for quarterly growth: expansion with
 * mean 1 and recession with a lower mean, with the true recessions shaded.
 * The Hamilton filter gives the filtered probability of recession and the
 * Kim smoother the smoothed one; the first step can start from a chosen
 * prior and observation to follow one update by hand.
 */
export function RegimeView({
  title,
  stay1: stay10,
  stay2: stay20,
  separation: separation0,
  prior,
  firstObservation,
  seed: seed0,
}: {
  title: string;
  stay1: number;
  stay2: number;
  separation: number;
  prior?: number;
  firstObservation?: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'p11',
      label: 'Permanencia en expansión',
      min: 0.5,
      max: 0.99,
      step: 0.01,
      default: stay10,
      symbol: 'p₁₁',
      digits: 2,
    },
    {
      type: 'number',
      key: 'p22',
      label: 'Permanencia en recesión',
      min: 0.5,
      max: 0.99,
      step: 0.01,
      default: stay20,
      symbol: 'p₂₂',
      digits: 2,
    },
    {
      type: 'number',
      key: 'sep',
      label: 'Separación de las medias',
      min: 0.2,
      max: 3,
      step: 0.1,
      default: separation0,
      symbol: 'Δμ',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const p11 = Number(parameters.values.p11);
  const p22 = Number(parameters.values.p22);
  const sep = Number(parameters.values.sep);
  const means = [EXPANSION_MEAN, EXPANSION_MEAN - sep];
  const seed = useSeed(seed0);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    const ms = [EXPANSION_MEAN, EXPANSION_MEAN - sep];
    let state = 0;
    const states: number[] = [];
    const y: number[] = [];
    for (let t = 0; t < LENGTH; t += 1) {
      if (t > 0) {
        const stay = state === 0 ? p11 : p22;
        if (random.uniform() > stay) state = 1 - state;
      }
      states.push(state);
      y.push((ms[state] ?? 0) + (SDS[state] ?? 1) * random.normal());
    }
    if (firstObservation !== undefined) y[0] = firstObservation;
    const transition = [
      [p11, 1 - p11],
      [1 - p22, p22],
    ];
    const initialRecession = prior ?? (1 - p11) / (2 - p11 - p22);
    // With a prior, the first step predicts from it, as in the hand calculation.
    const start =
      prior !== undefined
        ? [(1 - prior) * p11 + prior * (1 - p22), (1 - prior) * (1 - p11) + prior * p22]
        : [1 - initialRecession, initialRecession];
    const out = hamiltonFilter(y, { means: ms, sds: SDS, transition }, start);
    return { states, y, out, start };
  }, [seed.seed, p11, p22, sep, prior, firstObservation]);
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from({ length: CHUNKS + 1 }, (_, k) =>
      k === 0 ? 'Primer trimestre' : `Trimestres hasta ${(k * LENGTH) / CHUNKS}`,
    ),
    rate: 2,
    resetKey: `${seed.seed}|${p11}|${p22}|${sep}`,
  });
  const upTo = Math.max(1, (index * LENGTH) / CHUNKS);
  const done = index >= CHUNKS;
  const filtered = sim.out.filtered.map((p) => p[1] ?? 0);
  const smoothed = sim.out.smoothed.map((p) => p[1] ?? 0);
  const g = (v: number, d = 3) => formatNumber(v, d);
  const y0 = sim.y[0] ?? 0;
  const f1 = pdf(y0, means[0] ?? 0, SDS[0] ?? 1);
  const f2 = pdf(y0, means[1] ?? 0, SDS[1] ?? 1);
  const pred = sim.start[1] ?? 0;
  const tex =
    index === 0
      ? `\\xi_{1|0}(2) = ${g(pred)},\\ f(${g(y0, 2)} \\mid 1) = ${g(f1, 4)},\\ f(${g(y0, 2)} \\mid 2) = ${g(f2, 4)},\\ \\xi_{1|1}(2) = ${g(filtered[0] ?? 0)}`
      : `\\mathbb{E}[\\text{duración}] = \\frac{1}{1 - p_{11}} = ${g(1 / (1 - p11), 1)},\\quad \\frac{1}{1 - p_{22}} = ${g(1 / (1 - p22), 1)}`;
  const correct =
    sim.states.filter((s, t) => (smoothed[t] ?? 0) > 0.5 === (s === 1)).length / LENGTH;
  const description =
    `Expansión N(${g(means[0] ?? 0, 1)}, 0.5²) y recesión N(${g(means[1] ?? 0, 1)}, 0.8²) con permanencias ${g(p11, 2)} y ${g(p22, 2)}: duraciones esperadas de ${g(1 / (1 - p11), 1)} y ${g(1 / (1 - p22), 1)} trimestres. ` +
    `Primer trimestre: probabilidad predicha de recesión ${g(pred)}, filtrada ${g(filtered[0] ?? 0)}. La probabilidad suavizada clasifica bien ${formatNumber(correct * 100, 0)} % de los trimestres.`;
  const lo = Math.min(...sim.y) - 0.5;
  const hi = Math.max(...sim.y) + 0.5;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Probabilidad filtrada de recesión (primer trimestre)',
          value: g(filtered[0] ?? 0),
          color: DATA_COLORS.negative,
        },
        { label: 'Duración esperada de la expansión', value: `${g(1 / (1 - p11), 1)} trimestres` },
        { label: 'Duración esperada de la recesión', value: `${g(1 / (1 - p22), 1)} trimestres` },
        {
          label: 'Trimestres bien clasificados (suavizada)',
          value: done ? `${formatNumber(correct * 100, 0)} %` : 'al terminar',
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Crecimiento trimestral', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Recesión verdadera', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Probabilidad filtrada', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Probabilidad suavizada', color: DATA_COLORS.primary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Probabilidades de recesión',
        columns: ['trimestre', 'crecimiento', 'régimen', 'filtrada', 'suavizada'],
        rows: sim.y
          .slice(0, 30)
          .map((v, t) => [
            t + 1,
            g(v, 2),
            sim.states[t] === 1 ? 'recesión' : 'expansión',
            g(filtered[t] ?? 0),
            g(smoothed[t] ?? 0),
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Crecimiento con las recesiones sombreadas"
        series={[
          {
            points: sim.y.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.3,
          },
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[lo, hi]}
        xLabel="trimestre t"
        yLabel="crecimiento (%)"
        aspect={0.3}
      >
        {({ x, y }) => (
          <g>
            {sim.states
              .slice(0, upTo)
              .map((s, t) =>
                s === 1 ? (
                  <rect
                    key={t}
                    x={x(t + 0.5)}
                    width={Math.max(1, x(t + 1.5) - x(t + 0.5))}
                    y={y(hi)}
                    height={y(lo) - y(hi)}
                    fill={DATA_COLORS.secondary}
                    opacity={0.2}
                  />
                ) : null,
              )}
          </g>
        )}
      </SeriesChart>
      <p className={styles.panelTitle}>Probabilidad de recesión</p>
      <SeriesChart
        label="Probabilidad filtrada y suavizada de recesión"
        series={[
          {
            points: filtered.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.negative,
            width: 1.6,
          },
          ...(done
            ? [
                {
                  points: smoothed.map((v, t) => ({ x: t + 1, y: v })),
                  color: DATA_COLORS.primary,
                  width: 1.8,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[0, 1]}
        xLabel="trimestre t"
        yLabel="probabilidad"
        aspect={0.24}
        minHeight={140}
      />
    </VizFrame>
  );
}
