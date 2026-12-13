import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { seasonalSubseries } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { mean, monthlyRain, MONTHS, range, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const YEARS = 6;
const PERIOD = 12;

type Plot = 'linea' | 'estacional' | 'subseries';

/**
 * The same monthly rainfall series in three layouts: a line in time, the
 * years stacked over the twelve months, and the subseries of each month with
 * its mean. The playback adds one year or one month at a time.
 */
export function SeasonalPlotsView({
  title,
  plot: plot0,
  seed: seed0,
}: {
  title: string;
  plot: Plot;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'vista',
      label: 'Gráfica',
      options: [
        { value: 'linea', label: 'De línea' },
        { value: 'estacional', label: 'Estacional' },
        { value: 'subseries', label: 'De subseries' },
      ],
      default: plot0,
    },
  ];
  const parameters = useParameters(definitions);
  const plot = parameters.values.vista as Plot;
  const seed = useSeed(seed0);
  const series = useMemo(() => monthlyRain(YEARS, seed.seed), [seed.seed]);
  const subseries = useMemo(() => seasonalSubseries(series, PERIOD), [series]);
  const count = plot === 'subseries' ? PERIOD : YEARS;
  const { index, playback } = useStepTimeline({
    count,
    labels: Array.from({ length: count + 1 }, (_, k) =>
      k === 0 ? 'Sin datos' : plot === 'subseries' ? `Subserie de ${MONTHS[k - 1]}` : `Año ${k}`,
    ),
    rate: 1.2,
    resetKey: `${seed.seed}|${plot}`,
  });
  const g = (v: number) => formatNumber(v, 1);
  const yDomain: [number, number] = [0, range(series)[1]];
  const monthMeans = subseries.map((s) => mean(s));
  const july = subseries[6] ?? [];
  const january = subseries[0] ?? [];
  const yearColor = (k: number) =>
    `color-mix(in srgb, ${DATA_COLORS.primary} ${30 + Math.round((70 * (k + 1)) / YEARS)}%, transparent)`;
  let tex = 'm = 12,\\quad f = \\tfrac{1}{12}';
  if (plot === 'subseries' && index > 0) {
    const s = subseries[index - 1] ?? [];
    tex = `\\bar{y}_{\\text{${MONTHS[index - 1]}}} = \\tfrac{1}{${s.length}}(${s.map(g).join(' + ')}) = ${g(mean(s))}`;
  } else if (index > 0) {
    tex = `\\text{año ${index}: } y_{${(index - 1) * 12 + 1}}, \\dots, y_{${index * 12}},\\quad m = 12`;
  }
  const description =
    `Lluvia mensual de ${YEARS} años en gráfica ${plot === 'linea' ? 'de línea' : plot === 'estacional' ? 'estacional' : 'de subseries'}. ` +
    `Media de julio ${g(mean(july))} mm y de enero ${g(mean(january))} mm.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Periodo y frecuencia', value: 'm = 12, f = 1/12' },
        { label: 'Media de julio', value: `${g(mean(july))} mm`, color: DATA_COLORS.highlight },
        { label: 'Media de enero', value: `${g(mean(january))} mm` },
        {
          label: 'Rango de julio entre años',
          value: `${g(Math.min(...july))} a ${g(Math.max(...july))} mm`,
        },
        {
          label: 'Rango de enero entre años',
          value: `${g(Math.min(...january))} a ${g(Math.max(...january))} mm`,
        },
      ]}
      legend={[
        { label: 'Lluvia mensual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Media del mes', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Lluvia por mes y año (mm)',
        columns: ['mes', ...Array.from({ length: YEARS }, (_, k) => `año ${k + 1}`), 'media'],
        rows: subseries.map((s, j) => [MONTHS[j] ?? '', ...s.map(g), g(monthMeans[j] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      {plot === 'linea' ? (
        <SeriesChart
          label={description}
          series={[
            {
              points: toPoints(series.slice(0, index * PERIOD)),
              color: DATA_COLORS.primary,
              width: 1.5,
            },
          ]}
          xDomain={[1, series.length]}
          yDomain={yDomain}
          xLabel="mes t"
          yLabel="lluvia (mm)"
        />
      ) : (
        <ChartSvg
          label={description}
          aspect={0.5}
          minHeight={240}
          maxHeight={360}
          margins={{ left: 60, bottom: 46 }}
        >
          {(box) => {
            const { left, top, width, height } = box.inner;
            const y = scaleLinear()
              .domain(yDomain)
              .range([top + height, top]);
            const slot = width / PERIOD;
            const x = scaleLinear()
              .domain([-0.5, PERIOD - 0.5])
              .range([left, left + width]);
            return (
              <>
                <Axis
                  scale={y}
                  orientation="left"
                  position={left}
                  gridLength={width}
                  ticks={5}
                  label="lluvia (mm)"
                />
                {MONTHS.map((name, j) => (
                  <text
                    key={name}
                    x={x(j)}
                    y={top + height + 16}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {name}
                  </text>
                ))}
                {plot === 'estacional'
                  ? Array.from({ length: Math.min(index, YEARS) }, (_, k) => (
                      <CurvePath
                        key={k}
                        points={subseries.map((s, j) => ({ x: j, y: s[k] ?? 0 }))}
                        xScale={x}
                        yScale={y}
                        color={yearColor(k)}
                        width={k === index - 1 ? 2.6 : 1.4}
                        animate={false}
                      />
                    ))
                  : subseries.slice(0, index).map((s, j) => {
                      const x0 = left + j * slot + slot * 0.15;
                      const step = (slot * 0.7) / Math.max(1, s.length - 1);
                      const xs = s.map((_, k) => x0 + k * step);
                      return (
                        <g key={j}>
                          <polyline
                            points={s.map((v, k) => `${xs[k]},${y(v)}`).join(' ')}
                            fill="none"
                            stroke={DATA_COLORS.primary}
                            strokeWidth={1.6}
                          />
                          <line
                            x1={x0}
                            x2={x0 + slot * 0.7}
                            y1={y(monthMeans[j] ?? 0)}
                            y2={y(monthMeans[j] ?? 0)}
                            stroke={DATA_COLORS.highlight}
                            strokeWidth={2.5}
                          />
                        </g>
                      );
                    })}
              </>
            );
          }}
        </ChartSvg>
      )}
      <p className={styles.caption}>
        {plot === 'linea'
          ? 'La serie completa en orden; el patrón anual se repite cada 12 meses.'
          : plot === 'estacional'
            ? 'Cada línea es un año; los años recientes se dibujan con tono más intenso.'
            : 'Cada grupo es un mes con sus valores de los distintos años en orden; la línea horizontal es su media.'}
      </p>
    </VizFrame>
  );
}
