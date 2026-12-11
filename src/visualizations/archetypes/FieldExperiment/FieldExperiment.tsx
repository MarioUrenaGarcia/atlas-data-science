import { scaleLinear } from 'd3-scale';
import { pluralize } from '../../../lib/format/plural.ts';
import { useCallback, useMemo, useState } from 'react';
import {
  completelyRandomized,
  fieldFertility,
  randomizedBlocks,
  randomLatinSquare,
  splitPlot,
  systematicAssignment,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { FitText } from '../../shared/FitText.tsx';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import type { VisualizationProps } from '../../types.ts';
import styles from './FieldExperiment.module.css';
import type { FieldExperimentConfig } from './schema.ts';

const ROW_LABEL_WIDTH = 64;

type Design = FieldExperimentConfig['diseno'];

const DESIGN_LABELS: Record<Design, string> = {
  dca: 'Completamente aleatorizado',
  bloques: 'Bloques completos aleatorizados',
  'cuadrado-latino': 'Cuadrado latino',
  sistematico: 'Asignación sistemática sin azar',
  'parcelas-divididas': 'Parcelas divididas',
};

const DEFAULT_REPETITIONS = 300;
const REVEAL_SECONDS = 4;
const LETTERS = 'ABCDEF';
const SUB_LETTERS = 'abcd';

interface Assignment {
  labels: number[];
  sub: number[];
}

interface State {
  assignment: Assignment;
  revealed: number;
  estimates: number[];
  subEstimates: number[];
  compare: number[];
}

function assign(
  design: Design,
  rows: number,
  columns: number,
  t: number,
  s: number,
  used: number,
  random: Random,
): Assignment {
  const plots = rows * columns;
  switch (design) {
    case 'bloques':
      return { labels: randomizedBlocks(rows, t, random, columns), sub: [] };
    case 'cuadrado-latino':
      return { labels: randomLatinSquare(t, random), sub: [] };
    case 'sistematico':
      return { labels: systematicAssignment(rows, columns, t), sub: [] };
    case 'parcelas-divididas': {
      const { whole, sub } = splitPlot(rows, t, s, random);
      return { labels: whole, sub };
    }
    default: {
      const labels = completelyRandomized(used, t, random);
      return { labels: [...labels, ...new Array<number>(plots - used).fill(-1)], sub: [] };
    }
  }
}

function contrast(
  y: readonly number[],
  labels: readonly number[],
  high: number,
  low: number,
): number {
  let sh = 0;
  let nh = 0;
  let sl = 0;
  let nl = 0;
  labels.forEach((l, i) => {
    if (l === high) {
      sh += y[i] ?? 0;
      nh += 1;
    } else if (l === low) {
      sl += y[i] ?? 0;
      nl += 1;
    }
  });
  return nh && nl ? sh / nh - sl / nl : Number.NaN;
}

function meanOf(y: readonly number[], labels: readonly number[], level: number): number {
  let s = 0;
  let n = 0;
  labels.forEach((l, i) => {
    if (l === level) {
      s += y[i] ?? 0;
      n += 1;
    }
  });
  return n ? s / n : Number.NaN;
}

// A fixed assignment repeats the same estimate, so its spread is zero up to
// floating-point residue that would otherwise print as 1e-15.
const ZERO_SPREAD = 1e-9;

function formatSe(value: number): string {
  return Math.abs(value) < ZERO_SPREAD ? '0 (siempre la misma estimación)' : formatNumber(value, 3);
}

/**
 * A field of plots with an unseen fertility gradient. The design assigns
 * treatments to plots, responses combine fertility and treatment effects, and
 * repeated randomizations show how the design controls bias and variance.
 */
export default function FieldExperiment({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as FieldExperimentConfig;
  const rows = config.filas;
  const columns = config.columnas;
  const plots = rows * columns;
  const treatments = config.tratamientos;
  const t = treatments.length;
  const subs = config.subtratamientos ?? [];
  const s = subs.length;
  const offered = config.disenos ?? [config.diseno];
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      ...(offered.length > 1
        ? [
            {
              type: 'select' as const,
              key: 'diseno',
              label: 'Diseño',
              options: offered.map((d) => ({ value: d, label: DESIGN_LABELS[d] })),
              default: config.diseno,
            },
          ]
        : []),
      ...(config.replicas !== undefined
        ? [
            {
              type: 'number' as const,
              key: 'r',
              label: 'Réplicas por tratamiento',
              symbol: 'r',
              min: 1,
              max: Math.floor(plots / t),
              step: 1,
              default: config.replicas,
            },
          ]
        : []),
      {
        type: 'number',
        key: 'efecto',
        label: `Efecto real de ${treatments[t - 1]?.nombre ?? ''} frente a ${treatments[0]?.nombre ?? ''}`,
        symbol: 'τ',
        min: -Math.max(10, Math.abs(config.ruido) * 6),
        max: Math.max(10, Math.abs(config.ruido) * 6),
        step: 0.1,
        default: (treatments[t - 1]?.efecto ?? 0) - (treatments[0]?.efecto ?? 0),
        digits: 1,
      },
    ],
    // Static frontmatter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string | boolean>;
  const design = (offered.length > 1 ? String(values.diseno) : config.diseno) as Design;
  const r = Number(values.r ?? Math.floor(plots / t));
  const used = Math.min(plots, r * t);
  const tau = Number(values.efecto);
  // The last treatment's effect follows the slider; the others keep their configured offsets.
  const effects = treatments.map((tr, i) =>
    i === t - 1 ? (treatments[0]?.efecto ?? 0) + tau : tr.efecto,
  );
  const subEffects = subs.map((sub) => sub.efecto);

  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const fertility = useMemo(() => {
    const random = new Random(seed.seed);
    const base = fieldFertility(
      {
        rows,
        columns,
        rowGradient: config.gradiente.filas,
        columnGradient: config.gradiente.columnas,
        noise: config.ruido,
      },
      random,
    );
    if (design !== 'parcelas-divididas' || !config.ruidoParcela || s === 0) return base;
    const wholeNoise = Array.from({ length: (plots / s) | 0 }, () =>
      random.normal(0, config.ruidoParcela ?? 0),
    );
    return base.map((f, i) => f + (wholeNoise[Math.floor(i / s)] ?? 0));
  }, [
    seed.seed,
    rows,
    columns,
    config.gradiente.filas,
    config.gradiente.columnas,
    config.ruido,
    config.ruidoParcela,
    design,
    plots,
    s,
  ]);
  const responseOf = useCallback(
    (a: Assignment) =>
      fertility.map((f, i) => {
        const l = a.labels[i] ?? -1;
        if (l < 0) return Number.NaN;
        return (
          config.base +
          f +
          (effects[l] ?? 0) +
          (a.sub.length ? (subEffects[a.sub[i] ?? 0] ?? 0) : 0)
        );
      }),
    // effects derive from tau and static frontmatter
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fertility, config.base, tau],
  );

  const [run, setRun] = useState(0);
  const generatorFor = useCallback(
    (index: number, stream: number) =>
      new Random((seed.seed * 7919 + index * 104729 + stream * 15485863 + run * 31) >>> 0),
    [seed.seed, run],
  );
  const repetitions = config.repeticiones ?? DEFAULT_REPETITIONS;
  const key = `${design}|${r}|${tau}|${seed.seed}|${run}`;
  const [state, update] = useResettableState<State>(key, () => ({
    assignment: assign(design, rows, columns, t, s, used, generatorFor(0, 0)),
    revealed: 0,
    estimates: [],
    subEstimates: [],
    compare: [],
  }));
  const finish = useCallback(
    (next: State): State => {
      const y = responseOf(next.assignment);
      const estimate = contrast(y, next.assignment.labels, t - 1, 0);
      const subEstimate = next.assignment.sub.length
        ? contrast(y, next.assignment.sub, s - 1, 0)
        : Number.NaN;
      let compare = next.compare;
      if (config.comparar) {
        const other = assign(
          config.comparar,
          rows,
          columns,
          t,
          s,
          used,
          generatorFor(next.estimates.length, 1),
        );
        compare = [...compare, contrast(responseOf(other), other.labels, t - 1, 0)];
      }
      return {
        ...next,
        estimates: [...next.estimates, estimate],
        subEstimates: Number.isFinite(subEstimate)
          ? [...next.subEstimates, subEstimate]
          : next.subEstimates,
        compare,
      };
    },
    [responseOf, t, s, config.comparar, rows, columns, used, generatorFor],
  );
  const stepMany = useCallback(
    (count: number) =>
      update((previous) => {
        let next = previous;
        for (let i = 0; i < count && next.estimates.length < repetitions; i += 1) {
          if (next.revealed < plots) {
            next = { ...next, revealed: next.revealed + 1 };
            if (next.revealed >= plots) next = finish(next);
          } else {
            const assignment = assign(
              design,
              rows,
              columns,
              t,
              s,
              used,
              generatorFor(next.estimates.length, 0),
            );
            next = finish({ ...next, assignment, revealed: plots });
          }
        }
        return next;
      }),
    [update, repetitions, plots, finish, design, rows, columns, t, s, used, generatorFor],
  );
  const firstDone = state.estimates.length > 0;
  const playback = usePlayback({
    step: () => stepMany(1),
    stepMany,
    reset: () => setRun((v) => v + 1),
    rate: firstDone ? Math.max(4, Math.min(30, repetitions / 10)) : plots / REVEAL_SECONDS,
    done: state.estimates.length >= repetitions,
  });

  const y = responseOf(state.assignment);
  const complete = state.revealed >= plots;
  const labels = state.assignment.labels;
  const nameOf = (i: number) => treatments[i]?.nombre ?? '';
  const meanHigh = meanOf(y, labels, t - 1);
  const meanLow = meanOf(y, labels, 0);
  const current = meanHigh - meanLow;
  const estimates = state.estimates;
  const avg = (list: number[]) =>
    list.length ? list.reduce((a, b) => a + b, 0) / list.length : Number.NaN;
  const sd = (list: number[]) => {
    const m = avg(list);
    return list.length > 1
      ? Math.sqrt(list.reduce((a, v) => a + (v - m) ** 2, 0) / (list.length - 1))
      : Number.NaN;
  };
  const d = 1;
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const currentRow = Math.min(rows - 1, Math.floor(Math.max(0, state.revealed - 1) / columns));
  const revealHeader = () => {
    switch (design) {
      case 'bloques': {
        const order = labels
          .slice(currentRow * columns, currentRow * columns + columns)
          .map((l) => LETTERS[l] ?? '');
        return `\\text{bloque } ${currentRow + 1}:\\ \\text{orden aleatorio } (${order.join(',\\ ')})`;
      }
      case 'cuadrado-latino':
        return `\\text{cada tratamiento aparece una vez en cada fila y una vez en cada columna}`;
      case 'sistematico':
        return `\\text{asignación fija por franjas: } ${treatments.map((_, i) => LETTERS[i]).join(',\\ ')}\\ \\text{de izquierda a derecha}`;
      case 'parcelas-divididas':
        return `\\text{parcela grande: nivel al azar de } ${LETTERS.slice(0, t).split('').join(',')}\\text{; dentro, subparcelas al azar}`;
      default:
        return `\\text{permutación aleatoria de } r = ${r} \\text{ réplicas de } ${t} \\text{ tratamientos}`;
    }
  };
  const header = complete
    ? `\\hat{\\tau} = \\bar{y}_{${LETTERS[t - 1]}} - \\bar{y}_{A} = ${formatNumber(meanHigh, d + 1)} - ${formatNumber(meanLow, d + 1)} = ${formatNumber(current, d + 1)}` +
      (state.assignment.sub.length
        ? `,\\quad \\hat{\\delta} = \\bar{y}_{${SUB_LETTERS[s - 1]}} - \\bar{y}_{a} = ${formatNumber(contrast(y, state.assignment.sub, s - 1, 0), d + 1)}`
        : '')
    : revealHeader();

  const split = design === 'parcelas-divididas';
  const histogramValues = split ? estimates.map((e) => e - tau) : estimates;
  const subErrors = state.subEstimates.map(
    (e) => e - ((subEffects[s - 1] ?? 0) - (subEffects[0] ?? 0)),
  );
  const compareValues = split ? subErrors : config.comparar ? state.compare : undefined;
  const domain = useMemo<[number, number]>(() => {
    const spread = Math.max(
      1,
      (Math.abs(config.gradiente.filas) + Math.abs(config.gradiente.columnas)) / 2 +
        3 * config.ruido +
        (config.ruidoParcela ?? 0) * 2,
    );
    const center = split ? 0 : tau;
    const [a = center - spread, b = center + spread] = scaleLinear()
      .domain([center - spread, center + spread])
      .nice()
      .domain();
    return [a, b];
  }, [
    config.gradiente.filas,
    config.gradiente.columnas,
    config.ruido,
    config.ruidoParcela,
    split,
    tau,
  ]);

  const description =
    `${DESIGN_LABELS[design]} en ${plots} ${pluralize(config.nombreUnidad.toLowerCase())} con ${t} tratamientos. Efecto real ${formatNumber(tau, 2)}${unit}. ` +
    (complete ? `Estimación actual ${formatNumber(current, 2)}. ` : '') +
    (estimates.length > 1
      ? `Tras ${estimates.length} aleatorizaciones, promedio ${formatNumber(avg(estimates), 2)} y error estándar ${formatNumber(sd(estimates), 2)}.`
      : '');
  const fLo = Math.min(...fertility);
  const fHi = Math.max(...fertility);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        {
          label: `Efecto real de ${nameOf(t - 1)} frente a ${nameOf(0)}`,
          value: `${formatNumber(tau, 2)}${unit}`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Estimación con esta asignación',
          value: complete ? `${formatNumber(current, 2)}${unit}` : 'en curso',
          color: DATA_COLORS.highlight,
        },
        { label: 'Aleatorizaciones', value: String(estimates.length) },
        {
          label: 'Promedio de las estimaciones',
          value: formatNumber(avg(estimates), 2),
          color: DATA_COLORS.secondary,
        },
        { label: 'Error estándar observado', value: formatSe(sd(estimates)) },
        ...(split
          ? [
              {
                label: 'Error estándar del factor de subparcela',
                value: formatNumber(sd(state.subEstimates), 3),
              },
            ]
          : []),
        ...(config.comparar && !split
          ? [
              {
                label: `Error estándar con ${DESIGN_LABELS[config.comparar].toLowerCase()}`,
                value: formatSe(sd(state.compare)),
              },
            ]
          : []),
      ]}
      legend={[
        ...treatments.map((tr, i) => ({
          label: `${LETTERS[i]}: ${tr.nombre}`,
          color: seriesColor(i),
          shape: 'circle' as const,
        })),
        ...subs.map((sub, i) => ({
          label: `${SUB_LETTERS[i]}: ${sub.nombre}`,
          color: DATA_COLORS.muted,
          shape: 'circle' as const,
        })),
        { label: 'Fertilidad del terreno (más oscuro, más fértil)', color: DATA_COLORS.neutral },
        {
          label: split ? 'Error del efecto de parcela grande' : 'Estimaciones del efecto',
          color: DATA_COLORS.secondary,
        },
        ...(compareValues
          ? [
              {
                label: split
                  ? 'Error del efecto de subparcela'
                  : DESIGN_LABELS[config.comparar ?? 'dca'],
                color: DATA_COLORS.text,
                shape: 'line' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: `${pluralize(config.nombreUnidad)}, tratamiento asignado y ${config.variable}`,
        columns: [
          config.nombreBloque ?? 'Fila',
          config.nombreColumna ?? 'Columna',
          'Tratamiento',
          ...(split ? ['Subtratamiento'] : []),
          config.variable,
        ],
        rows: labels.flatMap((l, i) =>
          l < 0 || i >= state.revealed
            ? []
            : [
                [
                  String(Math.floor(i / columns) + 1),
                  String((i % columns) + 1),
                  nameOf(l),
                  ...(split ? [subs[state.assignment.sub[i] ?? 0]?.nombre ?? ''] : []),
                  formatNumber(y[i] ?? 0, d),
                ],
              ],
        ),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={rows / columns}
        minHeight={180}
        maxHeight={380}
        margins={{ top: 18, right: 8, bottom: 8, left: ROW_LABEL_WIDTH }}
      >
        {(box) => {
          const cell = Math.min(box.inner.width / columns, box.inner.height / rows);
          const left = box.inner.left + (box.inner.width - columns * cell) / 2;
          const top = box.inner.top;
          return (
            <g>
              {Array.from({ length: rows }, (_, row) => (
                <FitText
                  key={row}
                  x={left - 8}
                  y={top + (row + 0.5) * cell}
                  text={`${config.nombreBloque ?? 'Fila'} ${row + 1}`}
                  maxWidth={left - 10}
                  fontSize={11}
                  minFontSize={8}
                  textAnchor="end"
                  className={styles.labelMuted}
                />
              ))}
              {fertility.map((f, i) => {
                const row = Math.floor(i / columns);
                const col = i % columns;
                const label = labels[i] ?? -1;
                const shown = i < state.revealed && label >= 0;
                const x = left + col * cell;
                const yy = top + row * cell;
                const intensity = (f - fLo) / Math.max(1e-9, fHi - fLo);
                return (
                  <g key={i}>
                    <rect
                      x={x + 1}
                      y={yy + 1}
                      width={cell - 2}
                      height={cell - 2}
                      rx={3}
                      fill={DATA_COLORS.neutral}
                      fillOpacity={label < 0 ? 0.06 : 0.12 + 0.55 * intensity}
                      stroke={DATA_COLORS.muted}
                      strokeOpacity={0.4}
                    />
                    {shown && split && (
                      <rect
                        x={x + 1}
                        y={yy + cell - 6}
                        width={cell - 2}
                        height={4}
                        fill={seriesColor(label)}
                      />
                    )}
                    {shown && (
                      <g aria-hidden="true">
                        <circle
                          cx={x + cell / 2}
                          cy={yy + cell / 2}
                          r={cell * 0.28}
                          fill={split ? DATA_COLORS.text : seriesColor(label)}
                          fillOpacity={split ? 0.75 : 1}
                        />
                        {cell >= 22 && (
                          <text
                            x={x + cell / 2}
                            y={yy + cell / 2}
                            textAnchor="middle"
                            dominantBaseline="central"
                            className={styles.letter}
                          >
                            {split ? SUB_LETTERS[state.assignment.sub[i] ?? 0] : LETTERS[label]}
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}
              {(design === 'bloques' || design === 'parcelas-divididas') &&
                Array.from({ length: rows - 1 }, (_, row) => (
                  <line
                    key={row}
                    x1={left - 4}
                    x2={left + columns * cell + 4}
                    y1={top + (row + 1) * cell}
                    y2={top + (row + 1) * cell}
                    stroke={DATA_COLORS.text}
                    strokeWidth={2.5}
                  />
                ))}
              {split &&
                Array.from({ length: rows * t }, (_, k) => {
                  const row = Math.floor(k / t);
                  const w = k % t;
                  return (
                    <rect
                      key={k}
                      x={left + w * s * cell + 1}
                      y={top + row * cell + 1}
                      width={s * cell - 2}
                      height={cell - 2}
                      fill="none"
                      stroke={DATA_COLORS.text}
                      strokeWidth={1.5}
                      rx={4}
                    />
                  );
                })}
              {config.nombreColumna && (
                <text
                  x={left}
                  y={top - 6}
                  className={styles.labelMuted}
                >{`${pluralize(config.nombreColumna)} de izquierda a derecha`}</text>
              )}
            </g>
          );
        }}
      </ChartSvg>
      {repetitions > 1 && (
        <EstimateHistogram
          values={histogramValues}
          {...(compareValues ? { compare: compareValues } : {})}
          domain={domain}
          markers={[
            {
              value: split ? 0 : tau,
              label: split ? 'sin error' : 'efecto real',
              color: DATA_COLORS.primary,
            },
            ...(estimates.length > 1 && !split
              ? [
                  {
                    value: avg(estimates),
                    label: 'promedio',
                    color: DATA_COLORS.secondary,
                    dashed: true,
                  },
                ]
              : []),
          ]}
          label={`Distribución de ${estimates.length} estimaciones`}
          axisLabel={
            split
              ? `Error de estimación (${config.variable}${unit ? `, ${config.unidad}` : ''})`
              : `Efecto estimado de ${nameOf(t - 1)}${unit ? ` (${config.unidad})` : ''}`
          }
        />
      )}
    </VizFrame>
  );
}
