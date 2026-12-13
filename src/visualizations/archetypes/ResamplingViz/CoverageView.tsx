import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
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
import styles from './ResamplingViz.module.css';
import {
  bootstrapRun,
  drawConsumptionSample,
  intervalsFrom,
  METHOD_NAMES,
  METHOD_OPTIONS,
  populationValue,
  STATISTIC_FUNCTIONS,
  STATISTIC_NAMES,
  STATISTIC_OPTIONS,
  type IntervalMethod,
  type IntervalSet,
  type StatisticId,
} from './shared.ts';

const EXPERIMENTS = 100;
const REPLICATES = 300;
const ALPHA = 0.05;
const ROWS_SHOWN = 40;
const METHODS: IntervalMethod[] = ['percentil', 'bca', 'bootstrap-t', 'normal'];

interface CoverageViewProps {
  title: string;
  n: number;
  statistic: StatisticId;
  method: IntervalMethod;
  seed: SeedState;
}

/**
 * Repeated samples from the skewed consumption population: each one gets the
 * four bootstrap intervals and the bars record which of them contain the
 * population value. The nominal level is 95 %; skewness and small n separate
 * the methods.
 */
export function CoverageView({ title, n: n0, statistic: s0, method: m0, seed }: CoverageViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Hogares por muestra',
        symbol: 'n',
        min: 5,
        max: 25,
        step: 1,
        default: Math.min(25, n0),
      },
      {
        type: 'select',
        key: 'statistic',
        label: 'Estadístico',
        options: STATISTIC_OPTIONS,
        default: s0,
      },
      {
        type: 'select',
        key: 'method',
        label: 'Método dibujado',
        options: METHOD_OPTIONS,
        default: m0,
      },
    ],
    [n0, s0, m0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const statistic = String(parameters.values.statistic) as StatisticId;
  const method = String(parameters.values.method) as IntervalMethod;
  const stat = STATISTIC_FUNCTIONS[statistic];
  const target = populationValue(statistic);

  const experiments = useMemo(() => {
    const g = new Random(seed.seed);
    return Array.from({ length: EXPERIMENTS }, () => {
      const sample = drawConsumptionSample(g, n);
      const run = bootstrapRun(g, sample, stat, REPLICATES);
      return {
        estimate: stat(sample),
        set: intervalsFrom(sample, stat, run.values, run.tStar, ALPHA),
      };
    });
  }, [seed.seed, n, stat]);

  const { index: shown, playback } = useStepTimeline({
    count: EXPERIMENTS,
    rate: 5,
    resetKey: `${seed.seed}|${n}|${statistic}`,
  });
  const done = experiments.slice(0, shown);
  const covers = (set: IntervalSet, m: IntervalMethod) =>
    set[m].lower <= target && target <= set[m].upper;
  const coverage = Object.fromEntries(
    METHODS.map((m) => [m, shown ? done.filter((e) => covers(e.set, m)).length / shown : NaN]),
  ) as Record<IntervalMethod, number>;
  const missesLow = done.filter((e) => e.set[method].upper < target).length;
  const missesHigh = done.filter((e) => e.set[method].lower > target).length;
  const meanLength = shown
    ? done.reduce((s, e) => s + e.set[method].upper - e.set[method].lower, 0) / shown
    : NaN;

  const header = shown
    ? `\\text{${shown} muestras: cobertura}_{\\text{${METHOD_NAMES[method]}}} = ${formatNumber(coverage[method], 3)}\\ \\text{(nominal 0.95)};\\ \\text{fallan por abajo } ${missesLow},\\ \\text{por arriba } ${missesHigh}`
    : `P(\\text{el intervalo contiene } \\theta) \\overset{?}{=} 0.95,\\quad \\theta = ${formatNumber(target, 2)}`;
  const description =
    `${shown} de ${EXPERIMENTS} muestras de ${n} hogares; ${STATISTIC_NAMES[statistic]} con ${REPLICATES} réplicas por muestra. ` +
    `Coberturas: ${METHODS.map((m) => `${METHOD_NAMES[m]} ${shown ? formatNumber(coverage[m], 3) : 'pendiente'}`).join(', ')}.`;

  const recent = done.slice(Math.max(0, shown - ROWS_SHOWN));
  const all = experiments
    .flatMap((e) => [e.set[method].lower, e.set[method].upper])
    .sort((a, b) => a - b);
  const lo = Math.min(all[Math.floor(0.01 * (all.length - 1))] as number, target);
  const hi = Math.max(all[Math.ceil(0.99 * (all.length - 1))] as number, target);
  const pad = (hi - lo) * 0.05 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Muestras', value: `${shown} de ${EXPERIMENTS}` },
        ...METHODS.map((m) => ({
          label: `Cobertura ${METHOD_NAMES[m]}`,
          value: shown ? formatNumber(coverage[m], 3) : 'pendiente',
          color: m === method ? DATA_COLORS.highlight : undefined,
        })),
        {
          label: `Longitud media (${METHOD_NAMES[method]})`,
          value: shown ? formatNumber(meanLength, 2) : 'pendiente',
        },
        {
          label: 'Valor en la población',
          value: formatNumber(target, 2),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        {
          label: 'Intervalo que contiene el valor real',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Intervalo que no lo contiene', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Valor en la población', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: `Últimos intervalos ${METHOD_NAMES[method]}`,
        columns: ['Muestra', 'Estimación', 'Inferior', 'Superior', '¿Contiene el valor real?'],
        rows: recent.map((e, k) => [
          shown - recent.length + k + 1,
          formatNumber(e.estimate, 2),
          formatNumber(e.set[method].lower, 2),
          formatNumber(e.set[method].upper, 2),
          covers(e.set, method) ? 'sí' : 'no',
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.7}
        minHeight={300}
        maxHeight={480}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([lo - pad, hi + pad])
            .range([box.inner.left, box.inner.left + box.inner.width])
            .clamp(true);
          const row = box.inner.height / ROWS_SHOWN;
          const firstIndex = shown - recent.length;
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                gridLength={box.inner.height}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label={`${STATISTIC_NAMES[statistic]}: intervalo ${METHOD_NAMES[method]} de cada muestra`}
              />
              <text
                x={box.inner.left - 8}
                y={box.inner.top + 6}
                textAnchor="end"
                className={styles.chartLabel}
              >
                {shown ? `n.º ${shown}` : ''}
              </text>
              <g aria-hidden="true">
                {recent.map((e, k) => {
                  const yy = box.inner.top + (recent.length - 1 - k + 0.5) * row;
                  const ok = covers(e.set, method);
                  const color = ok ? DATA_COLORS.primary : DATA_COLORS.negative;
                  return (
                    <g key={firstIndex + k}>
                      <line
                        x1={x(e.set[method].lower)}
                        x2={x(e.set[method].upper)}
                        y1={yy}
                        y2={yy}
                        stroke={color}
                        strokeWidth={Math.max(1.5, row * 0.45)}
                      />
                      <circle
                        cx={x(e.estimate)}
                        cy={yy}
                        r={Math.max(1.5, row * 0.3)}
                        fill={DATA_COLORS.text}
                      />
                    </g>
                  );
                })}
                <line
                  x1={x(target)}
                  x2={x(target)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada renglón es una muestra nueva de la población, con el punto en su estimación y la barra
        en su intervalo al 95 %; arriba la más reciente. Se muestran las últimas {ROWS_SHOWN}. La
        línea punteada es el valor real: idealmente 95 de cada 100 barras la cruzan.
      </p>
    </VizFrame>
  );
}
