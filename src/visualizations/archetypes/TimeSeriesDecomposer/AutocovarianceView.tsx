import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { mean, range, simpleProcess, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const LENGTH = 60;
const SHORT = 16;

type Kind = 'ar1' | 'ruido' | 'estacional';

/**
 * The series against a copy shifted h periods. Each step adds one aligned pair
 * to the scatter and its product of deviations to the sum that defines the
 * sample autocovariance.
 */
export function AutocovarianceView({
  title,
  data,
  lag,
  kind: kind0,
  seed: seed0,
}: {
  title: string;
  data?: readonly number[];
  lag: number;
  kind: Kind;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'h',
      label: 'Rezago',
      min: 0,
      max: data ? Math.max(0, data.length - 2) : 24,
      step: 1,
      default: lag,
      symbol: 'h',
    },
    ...(data
      ? []
      : [
          {
            type: 'select' as const,
            key: 'serie',
            label: 'Serie',
            options: [
              { value: 'ar1', label: 'Con rachas (AR(1) con φ = 0.8)' },
              { value: 'ruido', label: 'Ruido blanco' },
              { value: 'estacional', label: 'Estacional mensual' },
            ],
            default: kind0,
          },
        ]),
  ];
  const parameters = useParameters(definitions);
  const h = Number(parameters.values.h);
  const kind = (parameters.values.serie as Kind | undefined) ?? kind0;
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (data ? [...data] : simpleProcess(kind, LENGTH, seed.seed, 0.8)),
    [data, kind, seed.seed],
  );
  const n = series.length;
  const ybar = mean(series);
  const dev = series.map((v) => v - ybar);
  const pairs = Math.max(0, n - h);
  const { index, playback } = useStepTimeline({
    count: pairs,
    rate: data ? 1 : 6,
    resetKey: `${seed.seed}|${h}|${kind}|${n}`,
  });
  const products = Array.from({ length: pairs }, (_, t) => (dev[t] ?? 0) * (dev[t + h] ?? 0));
  const partial = products.slice(0, index).reduce((a, b) => a + b, 0);
  const total = products.reduce((a, b) => a + b, 0);
  const isShort = n <= SHORT;
  const g = (v: number) => formatNumber(v, isShort ? 3 : 3);
  const current = index - 1;
  const tex =
    index === 0
      ? `\\hat{\\gamma}(${h}) = \\frac{1}{n}\\sum_{t=1}^{n-${h}} (y_t - \\bar{y})(y_{t+${h}} - \\bar{y})`
      : `\\hat{\\gamma}(${h}) \\approx \\frac{1}{${n}}\\Big[\\dots + (${g(dev[current] ?? 0)})(${g(dev[current + h] ?? 0)})\\Big] = \\frac{${g(partial)}}{${n}} = ${g(partial / n)}`;
  const description =
    `Autocovarianza en el rezago ${h}: ${index} de ${pairs} pares sumados; ` +
    `estimación parcial ${g(partial / n)}, final ${g(total / n)}.`;
  const extent = Math.max(...dev.map(Math.abs), 1e-6) * 1.1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Media de la serie', value: g(ybar) },
        { label: 'Pares sumados', value: `${index} de ${pairs}` },
        { label: 'Suma de productos', value: g(partial) },
        {
          label: `Autocovarianza en el rezago ${h}`,
          value: g(partial / n),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Producto positivo', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Producto negativo', color: DATA_COLORS.negative, shape: 'circle' },
        { label: 'Par actual', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: `Pares alineados con rezago ${h}`,
        columns: ['t', 'desviación en t', `desviación en t + ${h}`, 'producto'],
        rows: products.map((p, t) => [t + 1, g(dev[t] ?? 0), g(dev[t + h] ?? 0), g(p)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Serie y su copia desplazada {h} periodos</p>
          <SeriesChart
            label="Serie original y desplazada"
            series={[
              { points: toPoints(series), color: DATA_COLORS.primary, width: 1.4, dots: isShort },
              {
                points: toPoints(series, 1 - h),
                color: DATA_COLORS.secondary,
                width: 1.4,
                dashed: true,
              },
            ]}
            xDomain={[1, n]}
            yDomain={range(series)}
            xLabel="tiempo t"
            yLabel="valor"
            aspect={0.6}
          >
            {({ x, y }) =>
              current >= 0 ? (
                <g>
                  <line
                    x1={x(current + 1)}
                    x2={x(current + 1)}
                    y1={y(series[current] ?? 0)}
                    y2={y(series[current + h] ?? 0)}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2}
                  />
                  <circle
                    cx={x(current + 1)}
                    cy={y(series[current] ?? 0)}
                    r={4.5}
                    fill={DATA_COLORS.highlight}
                  />
                  <circle
                    cx={x(current + 1)}
                    cy={y(series[current + h] ?? 0)}
                    r={4.5}
                    fill={DATA_COLORS.highlight}
                  />
                  <line
                    x1={x(1)}
                    x2={x(n)}
                    y1={y(ybar)}
                    y2={y(ybar)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="4 3"
                  />
                </g>
              ) : null
            }
          </SeriesChart>
        </div>
        <div>
          <p className={styles.panelTitle}>Pares de desviaciones</p>
          <ChartSvg
            label={`Dispersión de los pares con rezago ${h}`}
            aspect={0.85}
            minHeight={220}
            maxHeight={320}
            margins={{ left: 56, bottom: 46 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleLinear()
                .domain([-extent, extent])
                .range([left, left + width]);
              const y = scaleLinear()
                .domain([-extent, extent])
                .range([top + height, top]);
              return (
                <>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={left}
                    gridLength={width}
                    ticks={5}
                    label={`y(t + ${h}) menos la media`}
                  />
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={top + height}
                    ticks={5}
                    label="y(t) menos la media"
                  />
                  <line x1={x(0)} x2={x(0)} y1={top} y2={top + height} stroke={DATA_COLORS.muted} />
                  <line
                    x1={left}
                    x2={left + width}
                    y1={y(0)}
                    y2={y(0)}
                    stroke={DATA_COLORS.muted}
                  />
                  {products.slice(0, index).map((p, t) => (
                    <circle
                      key={t}
                      cx={x(dev[t] ?? 0)}
                      cy={y(dev[t + h] ?? 0)}
                      r={t === current ? 6 : 3.5}
                      fill={
                        t === current
                          ? DATA_COLORS.highlight
                          : p >= 0
                            ? DATA_COLORS.primary
                            : DATA_COLORS.negative
                      }
                      opacity={t === current ? 1 : 0.75}
                    />
                  ))}
                </>
              );
            }}
          </ChartSvg>
        </div>
      </div>
      <p className={styles.caption}>
        Los puntos en los cuadrantes superior derecho e inferior izquierdo suman a la
        autocovarianza; los de los otros dos cuadrantes restan. Se divide entre n = {n}.
      </p>
    </VizFrame>
  );
}
