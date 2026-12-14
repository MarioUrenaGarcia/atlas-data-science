import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  crossCorrelation,
  fitVar,
  simulateVarma,
  whiteNoiseBand,
} from '../../../lib/timeseries/index.ts';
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
import styles from './ARMAGenerator.module.css';
import { CrossBars } from './CrossBars.tsx';

const LENGTH = 500;
const MAX_P = 6;
const MAX_LAG = 10;
/** A VAR order is enough when its residual variance is within this fraction of the best one. */
const TOLERANCE = 0.02;

/**
 * VARMA(1,1) with a diagonal AR matrix and a single MA term linking the
 * second shock to the first series. After the series and their cross
 * correlation, VARs of order 1 to 6 are fitted one per step and the residual
 * variance of the first equation is compared with the innovation variance 1.
 */
export function VarmaView({
  title,
  ar: ar0,
  ma: ma0,
  seed: seed0,
}: {
  title: string;
  ar: number;
  ma: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'a',
      label: 'Persistencia propia de cada serie',
      min: 0,
      max: 0.9,
      step: 0.05,
      default: ar0,
      symbol: 'a',
      digits: 2,
    },
    {
      type: 'number',
      key: 'm',
      label: 'Efecto del choque de y₂ de ayer sobre y₁',
      min: -0.95,
      max: 0.95,
      step: 0.05,
      default: ma0,
      symbol: 'm₁₂',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const a = Number(parameters.values.a);
  const m = Number(parameters.values.m);
  const seed = useSeed(seed0);
  const series = useMemo(
    () =>
      simulateVarma(
        [
          [a, 0],
          [0, a],
        ],
        [
          [0, m],
          [0, 0],
        ],
        LENGTH,
        new Random(seed.seed),
      ),
    [a, m, seed.seed],
  );
  const variances = useMemo(
    () =>
      Array.from({ length: MAX_P }, (_, i) => fitVar(series, i + 1)?.sigma[0]?.[0] ?? Number.NaN),
    [series],
  );
  const best = Math.min(...variances);
  const enough = variances.findIndex((v) => v <= best * (1 + TOLERANCE)) + 1;
  const y1 = series.map((v) => v[0] ?? 0);
  const y2 = series.map((v) => v[1] ?? 0);
  const cross = crossCorrelation(y2, y1, MAX_LAG);
  const { index, playback } = useStepTimeline({
    count: MAX_P + 1,
    labels: [
      'Series y correlación cruzada',
      ...Array.from({ length: MAX_P }, (_, i) => `VAR(${i + 1})`),
    ],
    rate: 1,
    resetKey: `${seed.seed}|${a}|${m}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const tex =
    index === 0
      ? `y_{1,t} = ${formatNumber(a, 2)}\\,y_{1,t-1} + \\varepsilon_{1,t} + ${formatNumber(m, 2)}\\,\\varepsilon_{2,t-1}`
      : `\\text{VAR}(${index}):\\quad \\hat{\\sigma}^2_{1} = ${g(variances[index - 1] ?? 0)}`;
  const description =
    `VARMA(1,1) con persistencia ${formatNumber(a, 2)} y efecto MA ${formatNumber(m, 2)}. ` +
    `Varianza residual de la ecuación de y₁ con VAR de orden 1 a ${MAX_P}: ${variances.map(g).join(', ')}; ` +
    `el primer orden a menos de 2 % del mejor es ${enough}. La varianza de la innovación es 1.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Varianza residual de y₁ con VAR(1)',
          value: index >= 1 ? g(variances[0] ?? 0) : 'en el paso 2',
          color: DATA_COLORS.primary,
        },
        {
          label: `Varianza residual con VAR(${Math.max(1, index)})`,
          value: index >= 1 ? g(variances[index - 1] ?? 0) : 'en el paso 2',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Orden de VAR suficiente',
          value: index >= MAX_P ? String(enough) : 'al terminar',
        },
        { label: 'Parámetros del VARMA', value: '2 (a y m₁₂)' },
      ]}
      legend={[
        { label: 'Serie y₁', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Serie y₂', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Varianza residual del VAR', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Primer orden suficiente', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Varianza de la innovación', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Varianza residual de la ecuación de y₁',
        columns: ['orden del VAR', 'varianza'],
        rows: variances.map((v, i) => [i + 1, g(v)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Las dos series, primeros 150 datos"
        series={[
          {
            points: y1.slice(0, 150).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 1.1,
          },
          {
            points: y2.slice(0, 150).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1.1,
          },
        ]}
        xDomain={[1, 150]}
        yDomain={[Math.min(...y1, ...y2) - 0.3, Math.max(...y1, ...y2) + 0.3]}
        xLabel="tiempo t (primeros 150 datos)"
        yLabel="valor"
        aspect={0.26}
        minHeight={150}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Correlación cruzada Corr(y₂ en t + h, y₁ en t)</p>
          <CrossBars
            values={cross}
            band={whiteNoiseBand(LENGTH)}
            label="Correlación cruzada entre las series"
            color={DATA_COLORS.primary}
            maxLag={MAX_LAG}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Varianza residual de y₁ según el orden del VAR</p>
          <ChartSvg
            label="Varianza residual por orden del VAR"
            aspect={0.45}
            minHeight={170}
            maxHeight={280}
            margins={{ left: 52, bottom: 46 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleBand<number>()
                .domain(variances.map((_, i) => i + 1))
                .range([left, left + width])
                .padding(0.3);
              const y = scaleLinear()
                .domain([Math.min(0.9, ...variances) * 0.98, Math.max(1.1, ...variances) * 1.02])
                .range([top + height, top]);
              return (
                <>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={left}
                    gridLength={width}
                    ticks={4}
                    label="varianza"
                  />
                  {variances.map((v, i) => (
                    <g key={i}>
                      {i < index && (
                        <circle
                          cx={(x(i + 1) ?? 0) + x.bandwidth() / 2}
                          cy={y(v)}
                          r={7}
                          fill={
                            i + 1 === enough && index >= MAX_P
                              ? DATA_COLORS.highlight
                              : DATA_COLORS.primary
                          }
                        />
                      )}
                      <text
                        x={(x(i + 1) ?? 0) + x.bandwidth() / 2}
                        y={top + height + 18}
                        textAnchor="middle"
                        fontSize={12}
                        fill={DATA_COLORS.text}
                      >
                        {`p = ${i + 1}`}
                      </text>
                    </g>
                  ))}
                  <line
                    x1={left}
                    x2={left + width}
                    y1={y(1)}
                    y2={y(1)}
                    stroke={DATA_COLORS.negative}
                    strokeDasharray="5 3"
                    strokeWidth={2}
                  />
                </>
              );
            }}
          </ChartSvg>
        </div>
      </div>
    </VizFrame>
  );
}
