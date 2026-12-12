import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { pca } from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { defaultNames, principalSample } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

const COMPONENTS_PER_SECOND = 1.2;
const ASPECT = 0.62;
const DEFAULT_TARGET = 0.8;
/** Room at the right of the plot for the percentage scale of the cumulative line. */
const RIGHT_MARGIN = 44;
const PERCENT_TICKS = [0, 0.25, 0.5, 0.75, 1];

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

const fmt = (value: number) => formatNumber(value, 2);
const pct = (value: number) => `${formatNumber(100 * value, 1)} %`;

/**
 * Scree plot: the component variances as bars, in decreasing order, and the
 * cumulative fraction of variance as a line on the right-hand scale. The
 * components are added one at a time; the header sums the variances kept so
 * far. Two common rules are marked: the average-eigenvalue line (Kaiser's
 * rule, which is λ = 1 for standardized variables) and the target fraction.
 */
export function ScreeView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const sample = useMemo(() => principalSample(config, seed.seed, 120), [config, seed.seed]);
  const n = sample.length;
  const p = sample[0]?.length ?? 0;
  const standardize = config.estandarizar ?? true;
  const target = config.umbral ?? DEFAULT_TARGET;
  const names = config.nombres ?? defaultNames(p);
  const { variances, explained, cumulative } = useMemo(
    () => pca(sample, standardize),
    [sample, standardize],
  );
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () => 1);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(p, previous + 1)),
    reset: () => setRun((value) => value + 1),
    rate: COMPONENTS_PER_SECOND,
    done: shown >= p,
  });
  const total = variances.reduce((sum, value) => sum + value, 0);
  const average = total / Math.max(1, p);
  const kaiserCount = variances.filter((value) => value > average).length;
  const targetCount = cumulative.findIndex((value) => value >= target - 1e-12) + 1;
  const terms = variances
    .slice(0, shown)
    .map((value) => fmt(value))
    .join(' + ');
  const header =
    `\\frac{\\lambda_1${shown > 1 ? ` + \\dots + \\lambda_{${shown}}` : ''}}{\\sum_{j=1}^{${p}} \\lambda_j} = ` +
    `\\frac{${terms}}{${fmt(total)}} = ${formatNumber(100 * (cumulative[shown - 1] ?? 0), 1)}\\,\\%`;
  const description =
    `Gráfico de sedimentación de ${p} componentes de ${names.join(', ')} con ${n} observaciones${standardize ? ' estandarizadas' : ''}. ` +
    `Varianzas ${variances.map(fmt).join(', ')}. Con ${shown} componente${shown > 1 ? 's' : ''} se explica ${pct(cumulative[shown - 1] ?? 0)}. ` +
    `La regla del valor propio promedio (${fmt(average)}) retiene ${kaiserCount}; para llegar al ${pct(target)} hacen falta ${targetCount}.`;
  const top = Math.max(1.1 * (variances[0] ?? 1), 1.2 * average);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={config.datos ? undefined : seed}
      readouts={[
        { label: 'Componentes mostradas', value: `${shown} de ${p}` },
        ...variances.slice(0, shown).map((value, k) => ({
          label: `CP${k + 1}: λ${k + 1} = ${fmt(value)}`,
          value: pct(explained[k] ?? 0),
          color: DATA_COLORS.primary,
        })),
        {
          label: 'Varianza acumulada',
          value: pct(cumulative[shown - 1] ?? 0),
          color: DATA_COLORS.highlight,
        },
        {
          label: `Retenidas con λ > ${fmt(average)}`,
          value: String(kaiserCount),
          color: DATA_COLORS.negative,
        },
        {
          label: `Retenidas para llegar al ${pct(target)}`,
          value: String(targetCount),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        {
          label: 'Varianza de cada componente (eje izquierdo)',
          color: DATA_COLORS.primary,
          shape: 'square',
        },
        {
          label: 'Porcentaje acumulado (eje derecho)',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
        {
          label: `Valor propio promedio, ${fmt(average)}`,
          color: DATA_COLORS.negative,
          shape: 'dashed',
        },
        {
          label: `Meta del ${pct(target)} acumulado`,
          color: DATA_COLORS.tertiary,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ChartSvg label={description} aspect={ASPECT} minHeight={260} maxHeight={460}>
        {(box) => {
          const right = box.inner.left + box.inner.width - RIGHT_MARGIN;
          const x = scaleBand<number>()
            .domain(variances.map((_, k) => k))
            .range([box.inner.left, right])
            .padding(0.3);
          const bottom = box.inner.top + box.inner.height;
          const y = scaleLinear().domain([0, top]).range([bottom, box.inner.top]);
          const percent = scaleLinear().domain([0, 1]).range([bottom, box.inner.top]);
          const center = (k: number) => (x(k) ?? 0) + x.bandwidth() / 2;
          const line = cumulative
            .slice(0, shown)
            .map((value, k) => `${k === 0 ? 'M' : 'L'}${center(k)},${percent(value)}`)
            .join('');
          return (
            <>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={right - box.inner.left}
                ticks={5}
                label="varianza (λ)"
              />
              <g aria-hidden="true">
                <line
                  x1={box.inner.left}
                  x2={right}
                  y1={bottom}
                  y2={bottom}
                  stroke={DATA_COLORS.muted}
                />
                {variances.map((_, k) => (
                  <text
                    key={k}
                    x={center(k)}
                    y={bottom + 16}
                    textAnchor="middle"
                    fontSize={12}
                    fill={DATA_COLORS.text}
                  >
                    {`CP${k + 1}`}
                  </text>
                ))}
                {PERCENT_TICKS.map((value) => (
                  <g key={value}>
                    <line
                      x1={right}
                      x2={right + 5}
                      y1={percent(value)}
                      y2={percent(value)}
                      stroke={DATA_COLORS.muted}
                    />
                    <text
                      x={right + 8}
                      y={percent(value) + 4}
                      fontSize={11}
                      fill={DATA_COLORS.muted}
                    >
                      {`${formatNumber(100 * value, 0)} %`}
                    </text>
                  </g>
                ))}
                <line
                  x1={right}
                  x2={right}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.muted}
                />
                {variances.slice(0, shown).map((value, k) => (
                  <rect
                    key={k}
                    x={x(k)}
                    y={y(value)}
                    width={x.bandwidth()}
                    height={bottom - y(value)}
                    fill={DATA_COLORS.primary}
                    fillOpacity={value > average ? 0.85 : 0.45}
                  />
                ))}
                <line
                  x1={box.inner.left}
                  x2={right}
                  y1={y(average)}
                  y2={y(average)}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                />
                <line
                  x1={box.inner.left}
                  x2={right}
                  y1={percent(target)}
                  y2={percent(target)}
                  stroke={DATA_COLORS.tertiary}
                  strokeDasharray="2 4"
                  strokeWidth={1.5}
                />
                <path d={line} fill="none" stroke={DATA_COLORS.highlight} strokeWidth={2.5} />
                {cumulative.slice(0, shown).map((value, k) => (
                  <g key={k}>
                    <circle
                      cx={center(k)}
                      cy={percent(value)}
                      r={4.5}
                      fill={DATA_COLORS.highlight}
                    />
                    <text
                      x={center(k) - 7}
                      y={percent(value) - 7}
                      textAnchor="end"
                      fontSize={11}
                      fill={DATA_COLORS.text}
                    >
                      {`${formatNumber(100 * value, 0)} %`}
                    </text>
                  </g>
                ))}
              </g>
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
