import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { studentT } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  dunnettCritical,
  scheffeCritical,
  studentizedRangeQuantile,
} from '../../../lib/inference/multiple.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './MultipleTestingGrid.module.css';
import type { SIMULTANEOUS_METHODS } from './schema.ts';

export type SimultaneousMethod = (typeof SIMULTANEOUS_METHODS)[number];

const EXPERIMENTS = 200;
const STEPS_PER_SECOND = 4;

const METHOD_OPTIONS: { value: SimultaneousMethod; label: string }[] = [
  { value: 'sin-ajuste', label: 'Intervalos t sin ajuste' },
  { value: 'bonferroni', label: 'Bonferroni' },
  { value: 'tukey', label: 'HSD de Tukey' },
  { value: 'scheffe', label: 'Scheffé' },
  { value: 'dunnett', label: 'Dunnett (contra el control)' },
];
const METHOD_NAMES = Object.fromEntries(METHOD_OPTIONS.map((o) => [o.value, o.label])) as Record<
  SimultaneousMethod,
  string
>;

interface Pair {
  i: number;
  j: number;
}

interface SimultaneousViewProps {
  title: string;
  k: number;
  n: number;
  difference: number;
  alpha: number;
  method: SimultaneousMethod;
  seed: SeedState;
}

/** Pairs compared: every pair of groups, or each treatment against the control (group 1). */
function pairsFor(method: SimultaneousMethod, k: number): Pair[] {
  if (method === 'dunnett') return Array.from({ length: k - 1 }, (_, t) => ({ i: t + 1, j: 0 }));
  const pairs: Pair[] = [];
  for (let i = 1; i < k; i += 1) for (let j = 0; j < i; j += 1) pairs.push({ i, j });
  return pairs;
}

/** Critical value that multiplies the standard error s sqrt(2/n) of each difference. */
function criticalValue(
  method: SimultaneousMethod,
  alpha: number,
  k: number,
  df: number,
  pairs: number,
): number {
  switch (method) {
    case 'sin-ajuste':
      return studentT(df).quantile(1 - alpha / 2);
    case 'bonferroni':
      return studentT(df).quantile(1 - alpha / (2 * pairs));
    case 'tukey':
      return studentizedRangeQuantile(alpha, k, df) / Math.SQRT2;
    case 'scheffe':
      return scheffeCritical(alpha, k, df);
    case 'dunnett':
      return dunnettCritical(alpha, k - 1, df);
  }
}

/** Formula of the interval of each difference, for the header. */
function intervalTex(method: SimultaneousMethod, alpha: number, k: number, df: number): string {
  const a = formatNumber(alpha, 2);
  switch (method) {
    case 'sin-ajuste':
      return `t_{${df},\\,1-${a}/2}`;
    case 'bonferroni':
      return `t_{${df},\\,1-\\alpha/(2C)}`;
    case 'tukey':
      return `q_{${a};\\,${k},\\,${df}}/\\sqrt{2}`;
    case 'scheffe':
      return `\\sqrt{(${k} - 1)\\,F_{${k - 1},\\,${df};\\,1-${a}}}`;
    case 'dunnett':
      return `d_{${a};\\,${k - 1},\\,${df}}`;
  }
}

/** Repeated experiments with the running count of those whose intervals all covered. */
function simulateExperiments(
  seedValue: number,
  truth: readonly number[],
  n: number,
  df: number,
  pairs: readonly Pair[],
  halfWidthFactor: number,
) {
  const g = new Random(seedValue);
  let allCovered = 0;
  return Array.from({ length: EXPERIMENTS }, () => {
    let ss = 0;
    const means = truth.map((mu) => {
      const xs = Array.from({ length: n }, () => g.normal(mu, 1));
      const mean = xs.reduce((t, v) => t + v, 0) / n;
      ss += xs.reduce((t, v) => t + (v - mean) ** 2, 0);
      return mean;
    });
    const s = Math.sqrt(ss / df);
    const covered = pairs.every(({ i, j }) => {
      const center = (means[i] as number) - (means[j] as number);
      const real = (truth[i] as number) - (truth[j] as number);
      return Math.abs(center - real) <= halfWidthFactor * s;
    });
    allCovered += covered ? 1 : 0;
    return { means, s, allCovered };
  });
}

/**
 * Repeated experiments with k groups of n observations. Each experiment
 * builds intervals for the differences between group means; the method sets
 * the critical value. Simultaneous methods widen the intervals so that all of
 * them cover their true differences in at least 1 - alpha of the experiments.
 */
export function SimultaneousView({
  title,
  k: k0,
  n: n0,
  difference: d0,
  alpha: a0,
  method: m0,
  seed,
}: SimultaneousViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'k',
        label: 'Número de grupos',
        symbol: 'k',
        min: 3,
        max: 7,
        step: 1,
        default: k0,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Datos por grupo',
        symbol: 'n',
        min: 3,
        max: 60,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'difference',
        label: 'Diferencia entre el primer y el último grupo, en desviaciones',
        symbol: 'Δ',
        min: 0,
        max: 3,
        step: 0.1,
        default: d0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'alpha',
        label: 'Nivel',
        symbol: 'α',
        min: 0.01,
        max: 0.2,
        step: 0.01,
        default: a0,
        digits: 2,
      },
      { type: 'select', key: 'method', label: 'Método', options: METHOD_OPTIONS, default: m0 },
    ],
    [k0, n0, d0, a0, m0],
  );
  const parameters = useParameters(definitions);
  const k = Number(parameters.values.k);
  const n = Number(parameters.values.n);
  const difference = Number(parameters.values.difference);
  const alpha = Number(parameters.values.alpha);
  const method = String(parameters.values.method) as SimultaneousMethod;
  const df = k * (n - 1);
  const truth = useMemo(
    () => Array.from({ length: k }, (_, i) => (difference * i) / (k - 1)),
    [k, difference],
  );
  const pairs = useMemo(() => pairsFor(method, k), [method, k]);
  const critical = useMemo(
    () => criticalValue(method, alpha, k, df, pairs.length),
    [method, alpha, k, df, pairs.length],
  );
  const halfWidthFactor = critical * Math.sqrt(2 / n);
  // Experiments depend only on the seed and the parameters; the step index chooses how many are shown.
  const experiments = useMemo(
    () => simulateExperiments(seed.seed, truth, n, df, pairs, halfWidthFactor),
    [seed.seed, truth, n, df, pairs, halfWidthFactor],
  );
  const { index, playback } = useStepTimeline({
    count: EXPERIMENTS,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${k}|${n}|${difference}|${alpha}|${method}`,
  });
  const shownExperiment = index > 0 ? experiments[index - 1] : undefined;
  const sim = {
    last: shownExperiment ? { means: shownExperiment.means, s: shownExperiment.s } : null,
    experiments: index,
    allCovered: shownExperiment?.allCovered ?? 0,
  };

  const last = sim.last;
  const intervals = last
    ? pairs.map(({ i, j }) => {
        const center = (last.means[i] as number) - (last.means[j] as number);
        const half = halfWidthFactor * last.s;
        const real = (truth[i] as number) - (truth[j] as number);
        return {
          i,
          j,
          center,
          half,
          real,
          covers: Math.abs(center - real) <= half,
          separates: Math.abs(center) > half,
        };
      })
    : [];
  const coverage = sim.experiments ? sim.allCovered / sim.experiments : Number.NaN;
  const separated = intervals.filter((v) => v.separates).length;
  const header =
    `\\bar{x}_i - \\bar{x}_j \\pm ${intervalTex(method, alpha, k, df)}\\; s\\sqrt{2/n} = \\pm ${formatNumber(critical, 3)}` +
    (last
      ? ` \\times ${formatNumber(last.s, 3)} \\times ${formatNumber(Math.sqrt(2 / n), 3)} = \\pm ${formatNumber(halfWidthFactor * last.s, 3)}`
      : '');
  const description =
    `${sim.experiments} experimentos con ${k} grupos de ${n} datos; ${METHOD_NAMES[method]} con valor crítico ${formatNumber(critical, 3)}. ` +
    (sim.experiments
      ? `En ${formatNumber(coverage * 100, 1)} % de los experimentos todos los intervalos cubrieron su diferencia verdadera (objetivo ${formatNumber((1 - alpha) * 100, 0)} %). En el último, ${separated} de ${pairs.length} intervalos excluyen el 0.`
      : '');
  const spread = Math.max(1.5, difference + 1.2);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Experimentos', value: String(sim.experiments) },
        { label: 'Valor crítico', value: formatNumber(critical, 3) },
        { label: 'Comparaciones por experimento', value: String(pairs.length) },
        {
          label: 'Todos los intervalos cubren (simultánea)',
          value: sim.experiments ? `${formatNumber(coverage * 100, 1)} %` : 'no definido',
          color: DATA_COLORS.positive,
        },
        { label: 'Cobertura buscada', value: `${formatNumber((1 - alpha) * 100, 0)} %` },
        {
          label: 'Intervalos que excluyen el 0 (último)',
          value: last ? `${separated} de ${pairs.length}` : 'no definido',
        },
      ]}
      legend={[
        { label: 'Media verdadera de cada grupo', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Media observada', color: DATA_COLORS.primary, shape: 'circle' },
        {
          label: 'Intervalo que cubre la diferencia verdadera',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Intervalo que la falla', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Diferencia verdadera', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
      dataTable={
        last
          ? {
              caption: `Intervalos del experimento ${sim.experiments} con ${METHOD_NAMES[method]}`,
              columns: [
                'Par',
                'Diferencia observada',
                'Límite inferior',
                'Límite superior',
                'Diferencia verdadera',
                'Cubre',
              ],
              rows: intervals.map((v) => [
                `${v.i + 1} - ${v.j + 1}`,
                formatNumber(v.center, 3),
                formatNumber(v.center - v.half, 3),
                formatNumber(v.center + v.half, 3),
                formatNumber(v.real, 2),
                v.covers ? 'sí' : 'no',
              ]),
            }
          : undefined
      }
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Medias de los ${k} grupos en el último experimento.`}
          aspect={0.75}
          minHeight={220}
          maxHeight={320}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([0.5, k + 0.5])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([-1.2, difference + 1.2])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Media del grupo (desviaciones)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  tickValues={Array.from({ length: k }, (_, i) => i + 1)}
                  format={(v) => (method === 'dunnett' && v === 1 ? 'control' : String(v))}
                  label="Grupo"
                />
                <g aria-hidden="true">
                  {truth.map((mu, i) => (
                    <g key={i}>
                      <line
                        x1={x(i + 1) - 14}
                        x2={x(i + 1) + 14}
                        y1={y(mu)}
                        y2={y(mu)}
                        stroke={DATA_COLORS.text}
                        strokeWidth={2}
                      />
                      {last && (
                        <circle
                          cx={x(i + 1)}
                          cy={y(last.means[i] as number)}
                          r={6}
                          fill={DATA_COLORS.primary}
                        />
                      )}
                    </g>
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Intervalos para las diferencias entre grupos. ${description}`}
          aspect={0.75}
          minHeight={Math.max(220, pairs.length * 22 + 60)}
          maxHeight={Math.max(320, pairs.length * 30 + 60)}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([-spread, spread])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const rowH = box.inner.height / Math.max(1, pairs.length);
            return (
              <g>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={Math.max(3, Math.round(box.inner.width / 70))}
                  label="Diferencia de medias (desviaciones)"
                />
                <line
                  x1={x(0)}
                  x2={x(0)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                {intervals.map((v, r) => {
                  const cy = box.inner.top + (r + 0.5) * rowH;
                  const color = v.covers ? DATA_COLORS.primary : DATA_COLORS.negative;
                  return (
                    <g key={`${v.i}-${v.j}`}>
                      <text
                        x={box.inner.left - 6}
                        y={cy}
                        dy="0.32em"
                        textAnchor="end"
                        className={styles.chartLabel}
                      >
                        {`${v.i + 1}-${v.j + 1}`}
                      </text>
                      <g aria-hidden="true">
                        <line
                          x1={x(Math.max(-spread, v.center - v.half))}
                          x2={x(Math.min(spread, v.center + v.half))}
                          y1={cy}
                          y2={cy}
                          stroke={color}
                          strokeWidth={3}
                        />
                        <circle
                          cx={x(Math.max(-spread, Math.min(spread, v.center)))}
                          cy={cy}
                          r={4}
                          fill={color}
                        />
                        <line
                          x1={x(v.real)}
                          x2={x(v.real)}
                          y1={cy - rowH * 0.35}
                          y2={cy + rowH * 0.35}
                          stroke={DATA_COLORS.text}
                          strokeWidth={2}
                        />
                      </g>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </ChartSvg>
      </div>
      <p className={styles.note}>
        Las medias y diferencias se miden en desviaciones estándar de los datos. Cada renglón de la
        derecha es el intervalo para la diferencia entre dos grupos; la raya negra marca la
        diferencia verdadera.
      </p>
    </VizFrame>
  );
}
