import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { boxCox } from '../../../lib/stats/eda.ts';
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
import { growingPassengers, range, sd, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const YEARS = 10;
const LAMBDA_STEP = 0.1;

/** Standard deviation of each year divided by the mean of those deviations. */
function yearlySpread(values: readonly number[]): number[] {
  const sds = Array.from({ length: YEARS }, (_, k) => sd(values.slice(k * 12, k * 12 + 12)));
  const avg = sds.reduce((a, b) => a + b, 0) / sds.length;
  return sds.map((s) => s / avg);
}

/**
 * Box-Cox transformation of monthly passengers whose seasonal swing grows
 * with the level. The playback moves λ from 1 to the chosen value and the
 * bars compare the spread of each year in the transformed scale.
 */
export function VarianceView({
  title,
  lambda: lambda0,
  seed: seed0,
}: {
  title: string;
  lambda: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'lambda',
      label: 'Parámetro de Box-Cox',
      min: -1,
      max: 1,
      step: LAMBDA_STEP,
      default: lambda0,
      symbol: 'λ',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const target = Number(parameters.values.lambda);
  const seed = useSeed(seed0);
  const series = useMemo(() => growingPassengers(YEARS, seed.seed), [seed.seed]);
  const steps = Math.round(Math.abs(1 - target) / LAMBDA_STEP);
  const direction = target <= 1 ? -1 : 1;
  const lambdas = Array.from({ length: steps + 1 }, (_, i) =>
    Number((1 + direction * i * LAMBDA_STEP).toFixed(1)),
  );
  const { index, playback } = useStepTimeline({
    count: steps,
    labels: lambdas.map((l) => `λ = ${formatNumber(l, 1)}`),
    rate: 1.5,
    resetKey: `${seed.seed}|${target}`,
  });
  const lambda = lambdas[index] ?? target;
  const transformed = series.map((v) => boxCox(v, lambda));
  const spread = yearlySpread(transformed);
  const originalSpread = yearlySpread(series);
  const ratio = Math.max(...spread) / Math.min(...spread);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const tex =
    Math.abs(lambda) < 1e-9
      ? 'w_t = \\log y_t'
      : `w_t = \\frac{y_t^{${g(lambda, 1)}} - 1}{${g(lambda, 1)}}`;
  const description =
    `Transformación de Box-Cox con λ = ${g(lambda, 1)}. Cociente entre la mayor y la menor ` +
    `desviación anual: ${g(ratio)} (en la escala original ${g(Math.max(...originalSpread) / Math.min(...originalSpread))}).`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'λ actual', value: g(lambda, 1), color: DATA_COLORS.highlight },
        {
          label: 'Mayor entre menor desviación anual, transformada',
          value: g(ratio),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Mayor entre menor desviación anual, original',
          value: g(Math.max(...originalSpread) / Math.min(...originalSpread)),
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Pasajeros (miles)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Serie transformada', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Desviación de cada año relativa al promedio de las desviaciones',
        columns: ['año', 'original', `transformada con λ = ${g(lambda, 1)}`],
        rows: spread.map((s, k) => [k + 1, g(originalSpread[k] ?? 0), g(s)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Serie original</p>
          <SeriesChart
            label="Pasajeros mensuales en la escala original"
            series={[{ points: toPoints(series), color: DATA_COLORS.primary, width: 1.3 }]}
            xDomain={[1, series.length]}
            yDomain={range(series)}
            xLabel="mes t"
            yLabel="pasajeros (miles)"
            aspect={0.55}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Transformada con λ = {g(lambda, 1)}</p>
          <SeriesChart
            label={description}
            series={[{ points: toPoints(transformed), color: DATA_COLORS.secondary, width: 1.3 }]}
            xDomain={[1, series.length]}
            yDomain={range(transformed)}
            xLabel="mes t"
            yLabel="valor transformado"
            aspect={0.55}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>Desviación de cada año (1 = promedio de los años)</p>
      <ChartSvg
        label="Desviación estándar de cada año en la escala transformada"
        aspect={0.32}
        minHeight={170}
        maxHeight={220}
        margins={{ left: 52, bottom: 40 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const years = Array.from({ length: YEARS }, (_, k) => String(k + 1));
          const x = scaleBand<string>()
            .domain(years)
            .range([left, left + width])
            .padding(0.25);
          const y = scaleLinear()
            .domain([0, Math.max(2, ...spread, ...originalSpread) * 1.05])
            .range([top + height, top]);
          return (
            <>
              <Axis scale={y} orientation="left" position={left} gridLength={width} ticks={4} />
              <line
                x1={left}
                x2={left + width}
                y1={y(1)}
                y2={y(1)}
                stroke={DATA_COLORS.muted}
                strokeDasharray="4 3"
              />
              {years.map((name, k) => (
                <g key={name}>
                  <rect
                    x={x(name)}
                    width={x.bandwidth() / 2}
                    y={y(originalSpread[k] ?? 0)}
                    height={y(0) - y(originalSpread[k] ?? 0)}
                    fill={DATA_COLORS.primary}
                    opacity={0.45}
                  />
                  <rect
                    x={(x(name) ?? 0) + x.bandwidth() / 2}
                    width={x.bandwidth() / 2}
                    y={y(spread[k] ?? 0)}
                    height={y(0) - y(spread[k] ?? 0)}
                    fill={DATA_COLORS.secondary}
                  />
                  <text
                    x={(x(name) ?? 0) + x.bandwidth() / 2}
                    y={top + height + 14}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {name}
                  </text>
                </g>
              ))}
              <text
                x={left + width / 2}
                y={top + height + 32}
                textAnchor="middle"
                className={styles.chartLabel}
              >
                año
              </text>
            </>
          );
        }}
      </ChartSvg>
      <p className={styles.caption}>
        Barras claras: escala original; barras oscuras: escala transformada. Si la varianza quedó
        estable, todas las barras oscuras se acercan a 1.
      </p>
    </VizFrame>
  );
}
