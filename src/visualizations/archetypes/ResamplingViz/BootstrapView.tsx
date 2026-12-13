import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { exponential, normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { percentileInterval, resampleIndices } from '../../../lib/inference/resampling.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChipRows, chipRowsHeight, type Chip } from './Chips.tsx';
import { ReplicateHistogram } from './ReplicateHistogram.tsx';
import styles from './ResamplingViz.module.css';
import {
  drawConsumptionSample,
  populationValue,
  STATISTIC_FUNCTIONS,
  STATISTIC_NAMES,
  STATISTIC_OPTIONS,
  STATISTIC_TEX,
  type StatisticId,
} from './shared.ts';

const TRUE_SAMPLES = 2000;
const ALPHA = 0.05;
const MIN_FOR_INTERVAL = 20;
const PER_ROW = 15;

type Model = 'exponencial' | 'normal';

interface BootstrapViewProps {
  title: string;
  parametric: boolean;
  n: number;
  statistic: StatisticId;
  model: Model;
  B: number;
  showInterval: boolean;
  compare: boolean;
  seed: SeedState;
}

/**
 * Monthly water consumption of n homes. Nonparametric bootstrap: each
 * replicate draws n homes from the sample with replacement. Parametric
 * bootstrap: a model is fitted to the sample and each replicate draws n new
 * values from it. The histogram of the replicate statistics estimates the
 * sampling distribution; the real one is simulated from the population.
 */
export function BootstrapView({
  title,
  parametric,
  n: n0,
  statistic: s0,
  model: m0,
  B: b0,
  showInterval: i0,
  compare: c0,
  seed,
}: BootstrapViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Hogares en la muestra',
        symbol: 'n',
        min: 5,
        max: 30,
        step: 1,
        default: n0,
      },
      {
        type: 'select',
        key: 'statistic',
        label: 'Estadístico',
        options: STATISTIC_OPTIONS,
        default: s0,
      },
      ...(parametric
        ? [
            {
              type: 'select' as const,
              key: 'model',
              label: 'Modelo ajustado',
              options: [
                { value: 'exponencial', label: 'Exponencial con media x̄' },
                { value: 'normal', label: 'Normal con media x̄ y desviación s' },
              ],
              default: m0,
            },
          ]
        : []),
      {
        type: 'number',
        key: 'B',
        label: 'Réplicas bootstrap',
        symbol: 'B',
        min: 50,
        max: 1000,
        step: 50,
        default: b0,
      },
      { type: 'toggle', key: 'showInterval', label: 'Intervalo percentil al 95 %', default: i0 },
      { type: 'toggle', key: 'compare', label: 'Distribución muestral real', default: c0 },
    ],
    [parametric, n0, s0, m0, b0, i0, c0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const statistic = String(parameters.values.statistic) as StatisticId;
  const model = (String(parameters.values.model ?? m0) as Model) || 'exponencial';
  const B = Number(parameters.values.B);
  const showInterval = Boolean(parameters.values.showInterval);
  const compare = Boolean(parameters.values.compare);
  const stat = STATISTIC_FUNCTIONS[statistic];

  const sample = useMemo(() => drawConsumptionSample(new Random(seed.seed), n), [seed.seed, n]);
  const estimate = stat(sample);
  const xbar = mean(sample);
  const s = standardDeviation(sample);
  const fitted = model === 'exponencial' ? exponential(1 / xbar) : normal(xbar, s);

  const resamples = useMemo(() => {
    const g = new Random(seed.seed + 1);
    return Array.from({ length: B }, () => {
      if (!parametric) {
        const idx = resampleIndices(g, n);
        return { idx, values: idx.map((i) => sample[i] as number) };
      }
      const values = Array.from(
        { length: n },
        () =>
          Math.round((model === 'exponencial' ? g.exponential(1 / xbar) : g.normal(xbar, s)) * 10) /
          10,
      );
      return { idx: [] as number[], values };
    });
  }, [seed.seed, B, n, parametric, sample, model, xbar, s]);
  const replicates = useMemo(() => resamples.map((r) => stat(r.values)), [resamples, stat]);
  const truth = useMemo(() => {
    const g = new Random(seed.seed + 2);
    return Array.from({ length: TRUE_SAMPLES }, () => stat(drawConsumptionSample(g, n)));
  }, [seed.seed, n, stat]);

  const { index: shown, playback } = useStepTimeline({
    count: B,
    rate: Math.max(8, B / 20),
    resetKey: `${seed.seed}|${n}|${statistic}|${model}|${B}|${parametric}`,
  });
  const done = replicates.slice(0, shown);
  const current = shown ? resamples[shown - 1] : null;
  const seBoot = done.length > 1 ? standardDeviation(done) : NaN;
  const bias = done.length ? mean(done) - estimate : NaN;
  const ci = done.length >= MIN_FOR_INTERVAL ? percentileInterval(done, ALPHA) : null;
  const seTrue = standardDeviation(truth);
  const target = populationValue(statistic);

  const allValues = [...replicates, ...(compare ? truth : []), estimate];
  const sorted = [...allValues].sort((a, b) => a - b);
  const lo = sorted[Math.floor(0.002 * (sorted.length - 1))] as number;
  const hi = sorted[Math.ceil(0.998 * (sorted.length - 1))] as number;
  const pad = (hi - lo) * 0.05 || 1;

  const tex = STATISTIC_TEX[statistic];
  const header = current
    ? `\\text{réplica } ${shown}:\\ ${tex}^{*} = ${formatNumber(replicates[shown - 1] as number, 2)},\\quad \\widehat{\\text{ee}}_{\\text{boot}} = ${shown > 1 ? formatNumber(seBoot, 3) : '\\text{pendiente}'}`
    : `${tex} = ${formatNumber(estimate, 2)}\\ \\text{m}^3 \\text{ en la muestra original de } n = ${n}`;
  const description =
    `Muestra de ${n} hogares; ${STATISTIC_NAMES[statistic]} ${formatNumber(estimate, 2)} m³. ` +
    `${shown} réplicas ${parametric ? `del bootstrap paramétrico con modelo ${model}` : 'del bootstrap no paramétrico'}; ` +
    `error estándar bootstrap ${shown > 1 ? formatNumber(seBoot, 3) : 'pendiente'}, error estándar real ${formatNumber(seTrue, 3)}` +
    (ci
      ? `; intervalo percentil al 95 %: de ${formatNumber(ci.lower, 2)} a ${formatNumber(ci.upper, 2)}.`
      : '.');

  const counts = new Map<number, number>();
  current?.idx.forEach((i) => counts.set(i, (counts.get(i) ?? 0) + 1));
  const originalChips: Chip[] = sample.map((v, i) => ({
    value: v,
    color: DATA_COLORS.primary,
    faded: !parametric && current !== null && !counts.has(i),
    ring: !parametric && (counts.get(i) ?? 0) > 1,
    badge: !parametric && (counts.get(i) ?? 0) > 1 ? `x${counts.get(i)}` : undefined,
  }));
  const resampleChips: Chip[] = current
    ? current.values.map((v) => ({ value: v, color: DATA_COLORS.secondary }))
    : [];
  const perRow = Math.min(PER_ROW, n);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `${STATISTIC_NAMES[statistic]} de la muestra`,
          value: `${formatNumber(estimate, 2)}`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Réplicas', value: `${shown} de ${B}` },
        {
          label: 'Error estándar bootstrap',
          value: shown > 1 ? formatNumber(seBoot, 3) : 'pendiente',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Sesgo estimado (media de réplicas - estimación)',
          value: shown ? formatNumber(bias, 3) : 'pendiente',
        },
        ...(showInterval
          ? [
              {
                label: 'Intervalo percentil al 95 %',
                value: ci
                  ? `${formatNumber(ci.lower, 2)} a ${formatNumber(ci.upper, 2)}`
                  : 'pendiente',
                color: DATA_COLORS.olive,
              },
            ]
          : []),
        {
          label: 'Error estándar real (2000 muestras de la población)',
          value: formatNumber(seTrue, 3),
          color: DATA_COLORS.tertiary,
        },
        { label: 'Valor en la población', value: formatNumber(target, 2) },
      ]}
      legend={[
        { label: 'Hogar de la muestra original', color: DATA_COLORS.primary, shape: 'circle' },
        {
          label: parametric ? 'Valor simulado del modelo ajustado' : 'Hogar extraído en la réplica',
          color: DATA_COLORS.secondary,
          shape: 'circle',
        },
        ...(!parametric
          ? [
              {
                label: 'Extraído más de una vez',
                color: DATA_COLORS.highlight,
                shape: 'ring' as const,
              },
            ]
          : []),
        { label: 'Réplicas bootstrap', color: DATA_COLORS.primary, shape: 'square' },
        ...(compare
          ? [
              {
                label: 'Distribución muestral real',
                color: DATA_COLORS.tertiary,
                shape: 'line' as const,
              },
            ]
          : []),
        ...(showInterval
          ? [{ label: 'Intervalo percentil', color: DATA_COLORS.olive, shape: 'line' as const }]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: 'Primeras réplicas bootstrap',
        columns: ['Réplica', 'Valores extraídos', `${STATISTIC_NAMES[statistic]}*`],
        rows: resamples
          .slice(0, Math.min(shown, 30))
          .map((r, b) => [
            b + 1,
            r.values.map((v) => formatNumber(v, 1)).join(', '),
            formatNumber(replicates[b] as number, 2),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label="Muestra original y réplica actual"
        aspect={0.05}
        minHeight={30 + 2 * chipRowsHeight(n, perRow) + (parametric ? 110 : 0)}
        maxHeight={40 + 2 * chipRowsHeight(n, perRow) + (parametric ? 110 : 0)}
        margins={{ top: 12, right: 10, bottom: 6, left: 96 }}
      >
        {(box) => {
          const rowsH = chipRowsHeight(n, perRow);
          const curveTop = box.inner.top + rowsH + 8;
          const curveH = parametric ? 70 : 0;
          const resampleTop = curveTop + curveH + (parametric ? 30 : 6);
          const xMax = Math.max(...sample) * 1.4;
          const x = scaleLinear()
            .domain([0, xMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const grid = Array.from({ length: 81 }, (_, i) => (i / 80) * xMax);
          const dens = grid.map((v) => fitted.pdf(v));
          const y = scaleLinear()
            .domain([0, Math.max(...dens) * 1.1])
            .range([curveTop + curveH, curveTop]);
          return (
            <g>
              <g aria-hidden="true">
                <ChipRows
                  chips={originalChips}
                  left={box.inner.left}
                  top={box.inner.top}
                  width={box.inner.width}
                  perRow={perRow}
                  title="Muestra"
                />
              </g>
              {parametric && (
                <g>
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={curveTop + curveH}
                    ticks={5}
                    label="Consumo (m³ al mes)"
                  />
                  <text
                    x={box.inner.left - 8}
                    y={curveTop + curveH / 2}
                    textAnchor="end"
                    className={styles.chartLabel}
                  >
                    Modelo
                  </text>
                  <polyline
                    aria-hidden="true"
                    points={grid.map((v, i) => `${x(v)},${y(dens[i] as number)}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={2.5}
                  />
                </g>
              )}
              <g aria-hidden="true">
                <ChipRows
                  chips={resampleChips}
                  left={box.inner.left}
                  top={resampleTop}
                  width={box.inner.width}
                  perRow={perRow}
                  title={shown ? `Réplica ${shown}` : 'Réplica'}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        {parametric
          ? 'Arriba, el consumo mensual (m³) de los hogares de la muestra. En medio, la densidad del modelo ajustado a esa muestra. Abajo, una réplica: valores nuevos simulados del modelo, no copias de la muestra.'
          : 'Arriba, el consumo mensual (m³) de los hogares de la muestra; los atenuados no salieron en la réplica actual y los marcados con x2 o más salieron repetidos. Abajo, la réplica: n extracciones con reemplazo.'}
      </p>
      <ReplicateHistogram
        values={done}
        domain={[lo - pad, hi + pad]}
        markers={[
          { value: estimate, color: DATA_COLORS.highlight, label: 'muestra' },
          ...(compare
            ? [{ value: target, color: DATA_COLORS.tertiary, label: 'población', dashed: true }]
            : []),
        ]}
        intervals={
          showInterval && ci
            ? [{ lower: ci.lower, upper: ci.upper, color: DATA_COLORS.olive, label: 'Percentil' }]
            : []
        }
        comparison={compare ? { values: truth, color: DATA_COLORS.tertiary } : undefined}
        xLabel={`${STATISTIC_NAMES[statistic]} de la réplica (m³${statistic === 'varianza' ? '²' : ''})`}
        label="Histograma de las réplicas bootstrap"
        note={`Histograma de las réplicas en escala de densidad (el área total vale 1).${compare ? ' La línea verde escalonada es la distribución muestral real, obtenida con 2000 muestras nuevas de la población; el bootstrap solo ve la muestra original.' : ''}`}
      />
    </VizFrame>
  );
}
