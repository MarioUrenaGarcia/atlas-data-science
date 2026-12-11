import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './DatasetProblemsViz.module.css';

const T = 240;
const CHANGE = 120;
const TRAIN_WINDOW = 60;
const RETRAIN_EVERY = 30;
const ROLLING = 30;
const NOISE = 0.05;
const STEPS_PER_SECOND = 40;

interface Observation {
  t: number;
  x: number;
  label: number;
}

/** True approval cutoff on day t: it moves once, at the change day. */
function truthAt(t: number, size: number): number {
  return t < CHANGE ? 5 : 5 + 1.5 * size;
}

/** Threshold on x with the fewest errors for the rule "label 1 when x is above the threshold". */
function bestThreshold(rows: readonly Observation[]): number {
  let best = 5;
  let fewest = Number.POSITIVE_INFINITY;
  for (let c = 0; c <= 10; c += 0.1) {
    const errors = rows.filter((r) => (r.x > c ? 1 : 0) !== r.label).length;
    if (errors < fewest) {
      fewest = errors;
      best = c;
    }
  }
  return best;
}

/**
 * Daily applications with an approval rule "income above a cutoff". At day
 * 120 the true cutoff moves: the inputs look the same, but their meaning
 * changed. A model trained once keeps the old cutoff and its accuracy falls;
 * retraining on a recent window follows the change.
 */
export function ConceptDriftView({
  title,
  intensity,
  retrain,
  seed: seed0,
}: {
  title: string;
  intensity: number;
  retrain: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'int',
      label: 'Tamaño del cambio en el umbral real',
      min: 0,
      max: 3,
      step: 0.1,
      default: intensity,
      digits: 1,
    },
    {
      type: 'toggle',
      key: 'reentrenar',
      label: 'Reentrenar cada 30 días con los últimos 60',
      default: retrain,
    },
  ];
  const parameters = useParameters(definitions);
  const size = Number(parameters.values.int);
  const doRetrain = Boolean(parameters.values.reentrenar);
  const seed = useSeed(seed0);
  const stream = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: T }, (_, t) => {
      const x = random.uniform(0, 10);
      const clean = x > truthAt(t, size) ? 1 : 0;
      return { t, x, label: random.next() < NOISE ? 1 - clean : clean };
    });
  }, [size, seed.seed]);
  const thresholds = useMemo(() => {
    const out: number[] = [];
    let current = bestThreshold(stream.slice(0, TRAIN_WINDOW));
    for (let t = 0; t < T; t += 1) {
      if (doRetrain && t >= TRAIN_WINDOW && (t - TRAIN_WINDOW) % RETRAIN_EVERY === 0) {
        current = bestThreshold(stream.slice(t - TRAIN_WINDOW, t));
      }
      out.push(current);
    }
    return out;
  }, [stream, doRetrain]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [now, update] = useResettableState<number>(
    `${seed.seed}|${size}|${doRetrain}|${run}`,
    () => (reducedMotion ? T : TRAIN_WINDOW),
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(T, v + 1)),
    stepMany: (count) => update((v) => Math.min(T, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: now >= T,
  });
  const correct = stream.map((o, t) => ((o.x > (thresholds[t] ?? 5) ? 1 : 0) === o.label ? 1 : 0));
  const rolling = stream.map((_, t) => {
    const from = Math.max(TRAIN_WINDOW, t - ROLLING + 1);
    const slice = correct.slice(from, t + 1);
    return slice.length === 0
      ? Number.NaN
      : slice.reduce((a: number, b) => a + b, 0) / slice.length;
  });
  const current = Math.min(T - 1, now - 1);
  const before = correct.slice(TRAIN_WINDOW, CHANGE);
  const after = correct.slice(CHANGE, Math.max(CHANGE, now));
  const acc = (v: number[]) =>
    v.length === 0 ? Number.NaN : v.reduce((a, b) => a + b, 0) / v.length;
  const g = (v: number) => (Number.isFinite(v) ? formatNumber(v, 3) : '...');
  const header = `P_t(y = 1 \\mid x) = ${1 - NOISE}\\,\\mathbf{1}\\{x > c_t\\} + ${NOISE}\\,\\mathbf{1}\\{x \\le c_t\\},\\ c_t = ${formatNumber(truthAt(current, size), 1)}\\ (\\text{real}),\\quad \\text{modelo: } x > ${formatNumber(thresholds[current] ?? 5, 1)}`;
  const description =
    `Día ${current + 1} de ${T}. Umbral real ${formatNumber(truthAt(current, size), 1)}, umbral del modelo ${formatNumber(thresholds[current] ?? 5, 1)}. ` +
    `Exactitud antes del cambio ${g(acc(before))} y después ${g(acc(after))}${doRetrain ? ', con reentrenamiento' : ', sin reentrenamiento'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Día', value: `${current + 1} de ${T}` },
        { label: 'Exactitud antes del cambio', value: g(acc(before)) },
        {
          label: 'Exactitud después del cambio',
          value: g(acc(after)),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Umbral real y del modelo',
          value: `${formatNumber(truthAt(current, size), 1)} y ${formatNumber(thresholds[current] ?? 5, 1)}`,
        },
      ]}
      legend={[
        { label: 'Aprobado (etiqueta 1)', color: DATA_COLORS.positive, shape: 'circle' },
        { label: 'Rechazado (etiqueta 0)', color: DATA_COLORS.negative, shape: 'circle' },
        { label: 'Umbral real', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Umbral del modelo', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.45}
        minHeight={220}
        maxHeight={320}
        margins={{ top: 12, right: 16, bottom: 44, left: 52 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const x = scaleLinear()
            .domain([0, T])
            .range([left, left + width]);
          const y = scaleLinear()
            .domain([0, 10])
            .range([top + height, top]);
          const shown = stream.slice(0, now);
          const step = (vals: (t: number) => number) =>
            line<number>()
              .x((t) => x(t))
              .y((t) => y(vals(t)))(Array.from({ length: now }, (_, t) => t)) ?? '';
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                gridLength={width}
                ticks={5}
                label="Ingreso (miles)"
              />
              <Axis scale={x} orientation="bottom" position={top + height} ticks={8} label="Día" />
              <g aria-hidden="true">
                <rect
                  x={x(0)}
                  y={top}
                  width={x(TRAIN_WINDOW) - x(0)}
                  height={height}
                  fill={DATA_COLORS.primary}
                  fillOpacity={0.08}
                />
                {shown.map((o) => (
                  <circle
                    key={o.t}
                    cx={x(o.t)}
                    cy={y(o.x)}
                    r={2.5}
                    fill={o.label ? DATA_COLORS.positive : DATA_COLORS.negative}
                    fillOpacity={0.7}
                  />
                ))}
                <path
                  d={step((t) => truthAt(t, size))}
                  fill="none"
                  stroke={DATA_COLORS.muted}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                <path
                  d={step((t) => thresholds[t] ?? 5)}
                  fill="none"
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2.5}
                />
                <text
                  x={x(TRAIN_WINDOW / 2)}
                  y={top + 12}
                  textAnchor="middle"
                  className={styles.chartLabel}
                >
                  entrenamiento
                </text>
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label={`Exactitud móvil de los últimos ${ROLLING} días. ${description}`}
        aspect={0.3}
        minHeight={150}
        maxHeight={200}
        margins={{ top: 10, right: 16, bottom: 40, left: 52 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const x = scaleLinear()
            .domain([0, T])
            .range([left, left + width]);
          const y = scaleLinear()
            .domain([0, 1])
            .range([top + height, top]);
          const pts = rolling
            .slice(TRAIN_WINDOW, now)
            .map((v, i) => [TRAIN_WINDOW + i, v] as [number, number]);
          const path =
            line<[number, number]>()
              .defined((p) => Number.isFinite(p[1]))
              .x((p) => x(p[0]))
              .y((p) => y(p[1]))(pts) ?? '';
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                gridLength={width}
                ticks={3}
                label="Exactitud móvil"
              />
              <Axis scale={x} orientation="bottom" position={top + height} ticks={8} label="Día" />
              <g aria-hidden="true">
                <line
                  x1={x(CHANGE)}
                  x2={x(CHANGE)}
                  y1={top}
                  y2={top + height}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 4"
                />
                <path d={path} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2.5} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
