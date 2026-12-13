import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { grangerTest, ols, simulateVar } from '../../../lib/timeseries/index.ts';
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
import { var1Spec } from './varModels.ts';

const CHUNKS = 10;
const OWN = 0.5;

/** Residual sums of squares of y on its own lag (restricted) and on both lags (full), p = 1. */
function sums(y: readonly number[], x: readonly number[]): { restricted: number; full: number } {
  const target = y.slice(1);
  const rss = (rows: number[][]) =>
    (ols(rows, target)?.residuals ?? []).reduce((a, e) => a + e * e, 0);
  return {
    restricted: rss(target.map((_, t) => [1, y[t] ?? 0])),
    full: rss(target.map((_, t) => [1, y[t] ?? 0, x[t] ?? 0])),
  };
}

/**
 * Two series from a VAR(1) where x feeds y and y feeds x with controllable
 * coefficients. After the series, the Granger F test runs in both directions
 * from the residual sums of squares of the restricted and the full regression.
 */
export function GrangerView({
  title,
  xToY: xToY0,
  yToX: yToX0,
  length,
  seed: seed0,
}: {
  title: string;
  xToY: number;
  yToX: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'xy',
      label: 'Efecto de x de ayer sobre y',
      min: -0.6,
      max: 0.6,
      step: 0.05,
      default: xToY0,
      symbol: 'b',
      digits: 2,
    },
    {
      type: 'number',
      key: 'yx',
      label: 'Efecto de y de ayer sobre x',
      min: -0.6,
      max: 0.6,
      step: 0.05,
      default: yToX0,
      symbol: 'c',
      digits: 2,
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de las series',
      min: 50,
      max: 1000,
      step: 50,
      default: length,
      symbol: 'n',
    },
  ];
  const parameters = useParameters(definitions);
  const b = Number(parameters.values.xy);
  const c = Number(parameters.values.yx);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const { x, y } = useMemo(() => {
    const s = simulateVar(
      var1Spec([
        [OWN, c],
        [b, OWN],
      ]),
      n,
      new Random(seed.seed),
    );
    return { x: s.map((v) => v[0] ?? 0), y: s.map((v) => v[1] ?? 0) };
  }, [b, c, n, seed.seed]);
  const xy = grangerTest(y, x, 1);
  const yx = grangerTest(x, y, 1);
  const sxy = sums(y, x);
  const syx = sums(x, y);
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 2,
    labels: [
      ...Array.from(
        { length: CHUNKS + 1 },
        (_, k) => `Series hasta t = ${Math.round((k * n) / CHUNKS)}`,
      ),
      '¿x ayuda a predecir y?',
      '¿y ayuda a predecir x?',
    ],
    rate: 2,
    resetKey: `${seed.seed}|${b}|${c}|${n}`,
  });
  const upTo = Math.min(n, Math.round((index * n) / CHUNKS));
  const first = index > CHUNKS;
  const second = index > CHUNKS + 1;
  const g = (v: number, d = 2) => formatNumber(v, d);
  const fTex = (s: { restricted: number; full: number }, r: typeof xy) =>
    `F = \\frac{(${g(s.restricted, 1)} - ${g(s.full, 1)})/${r.df1}}{${g(s.full, 1)}/${r.df2}} = ${g(r.statistic)}`;
  const tex = second
    ? `${fTex(syx, yx)},\\quad \\text{valor p} = ${g(yx.pValue, 3)}`
    : first
      ? `${fTex(sxy, xy)},\\quad \\text{valor p} = ${g(xy.pValue, 3)}`
      : `y_t = ${g(OWN)}\\,y_{t-1} + ${g(b)}\\,x_{t-1} + \\varepsilon_{2t}`;
  const verdict = (r: typeof xy) =>
    r.pValue < 0.05 ? 'se rechaza la no causalidad' : 'no se rechaza la no causalidad';
  const description =
    `Dos series de ${n} datos con efecto ${g(b)} de x sobre y y ${g(c)} de y sobre x. ` +
    `Prueba de x hacia y: F = ${g(xy.statistic)}, valor p ${formatProbability(xy.pValue)}, ${verdict(xy)}. ` +
    `De y hacia x: F = ${g(yx.statistic)}, valor p ${formatProbability(yx.pValue)}, ${verdict(yx)}.`;
  const bars = [
    { group: 'x hacia y', label: 'SCR₀', value: sxy.restricted, shown: first },
    { group: 'x hacia y', label: 'SCR₁', value: sxy.full, shown: first },
    { group: 'y hacia x', label: 'SCR₀', value: syx.restricted, shown: second },
    { group: 'y hacia x', label: 'SCR₁', value: syx.full, shown: second },
  ];
  const lo = Math.min(...x, ...y);
  const hi = Math.max(...x, ...y);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'x hacia y: F y valor p',
          value: first
            ? `${g(xy.statistic)}, ${formatProbability(xy.pValue)}`
            : 'después de las series',
          color: DATA_COLORS.secondary,
        },
        {
          label: 'y hacia x: F y valor p',
          value: second ? `${g(yx.statistic)}, ${formatProbability(yx.pValue)}` : 'al terminar',
          color: DATA_COLORS.primary,
        },
        { label: 'Grados de libertad', value: `${xy.df1} y ${xy.df2}` },
      ]}
      legend={[
        { label: 'Serie x', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Serie y', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'SCR del modelo sin el otro rezago', color: DATA_COLORS.muted, shape: 'square' },
        {
          label: 'SCR del modelo con el otro rezago',
          color: DATA_COLORS.highlight,
          shape: 'square',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Sumas de cuadrados de los residuos',
        columns: ['sentido', 'SCR sin el rezago', 'SCR con el rezago', 'F', 'valor p'],
        rows: [
          ['x hacia y', g(sxy.restricted, 1), g(sxy.full, 1), g(xy.statistic), g(xy.pValue, 4)],
          ['y hacia x', g(syx.restricted, 1), g(syx.full, 1), g(yx.statistic), g(yx.pValue, 4)],
        ],
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Series x y y"
        series={[
          {
            points: x.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 1.1,
          },
          {
            points: y.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1.1,
          },
        ]}
        xDomain={[1, n]}
        yDomain={[lo - 0.3, hi + 0.3]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.3}
      />
      <p className={styles.panelTitle}>Sumas de cuadrados de los residuos con un rezago</p>
      <ChartSvg
        label="Sumas de cuadrados de los residuos"
        aspect={0.4}
        minHeight={170}
        maxHeight={260}
        margins={{ left: 56, bottom: 46 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const xb = scaleBand<number>()
            .domain(bars.map((_, i) => i))
            .range([left, left + width])
            .padding(0.3);
          const yb = scaleLinear()
            .domain([0, Math.max(...bars.map((v) => v.value)) * 1.1])
            .range([top + height, top]);
          return (
            <>
              <Axis
                scale={yb}
                orientation="left"
                position={left}
                gridLength={width}
                ticks={4}
                label="SCR"
              />
              {bars.map((bar, i) => (
                <g key={i}>
                  {bar.shown && (
                    <rect
                      x={xb(i)}
                      width={xb.bandwidth()}
                      y={yb(bar.value)}
                      height={top + height - yb(bar.value)}
                      fill={i % 2 === 0 ? DATA_COLORS.muted : DATA_COLORS.highlight}
                    />
                  )}
                  <text
                    x={(xb(i) ?? 0) + xb.bandwidth() / 2}
                    y={top + height + 16}
                    textAnchor="middle"
                    fontSize={12}
                    fill={DATA_COLORS.text}
                  >
                    {bar.label}
                  </text>
                  {i % 2 === 0 && (
                    <text
                      x={(xb(i) ?? 0) + xb.bandwidth() + (xb.step() - xb.bandwidth()) / 2}
                      y={top + height + 34}
                      textAnchor="middle"
                      fontSize={12}
                      fill={DATA_COLORS.text}
                    >
                      {bar.group}
                    </text>
                  )}
                </g>
              ))}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
