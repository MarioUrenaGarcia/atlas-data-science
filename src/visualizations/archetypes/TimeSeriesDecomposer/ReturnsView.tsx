import { useMemo } from 'react';
import { formatNumber, formatPercent } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { logReturns, simpleReturns } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './TimeSeriesDecomposer.module.css';

const DAYS = 120;
const CHUNKS = 12;

/**
 * Prices of a simulated asset (or given prices) and their simple and log
 * returns. The step bar walks through the days; the readouts compound the
 * simple returns, add the log returns and compare both with the actual
 * change of the price.
 */
export function ReturnsView({
  title,
  volatility: volatility0,
  data,
  seed: seed0,
}: {
  title: string;
  volatility: number;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'vol',
      label: 'Volatilidad diaria',
      min: 1,
      max: 15,
      step: 1,
      default: volatility0,
      symbol: 'σ',
      unit: '%',
    },
  ];
  const parameters = useParameters(definitions);
  const vol = Number(parameters.values.vol) / 100;
  const seed = useSeed(seed0);
  const prices = useMemo(() => {
    if (data) return [...data];
    const random = new Random(seed.seed);
    const out = [100];
    for (let t = 1; t <= DAYS; t += 1)
      out.push((out[t - 1] ?? 100) * Math.exp(vol * random.normal()));
    return out;
  }, [data, vol, seed.seed]);
  const simple = simpleReturns(prices);
  const logs = logReturns(prices);
  const n = simple.length;
  const steps = data ? n : CHUNKS;
  const { index, playback } = useStepTimeline({
    count: steps,
    rate: data ? 1 : 3,
    resetKey: `${seed.seed}|${vol}|${data?.join(',') ?? ''}`,
  });
  const upTo = data ? index : Math.round((index * n) / CHUNKS);
  const compounded = simple.slice(0, upTo).reduce((a, r) => a * (1 + r), 1) - 1;
  const summed = logs.slice(0, upTo).reduce((a, r) => a + r, 0);
  const naive = simple.slice(0, upTo).reduce((a, r) => a + r, 0);
  const actual = (prices[upTo] ?? 0) / (prices[0] ?? 1) - 1;
  const g = (v: number) => formatNumber(v, 4);
  const p = (v: number) => formatPercent(v, 2);
  const last = upTo - 1;
  const tex =
    last >= 0
      ? `R_{${last + 1}} = \\frac{${formatNumber(prices[upTo] ?? 0, 2)}}{${formatNumber(prices[last] ?? 0, 2)}} - 1 = ${g(simple[last] ?? 0)},\\quad r_{${last + 1}} = \\log\\frac{${formatNumber(prices[upTo] ?? 0, 2)}}{${formatNumber(prices[last] ?? 0, 2)}} = ${g(logs[last] ?? 0)}`
      : 'R_t = \\frac{P_t}{P_{t-1}} - 1,\\qquad r_t = \\log\\frac{P_t}{P_{t-1}}';
  const description =
    `Hasta el periodo ${upTo}: el precio cambió ${p(actual)}. Componer los rendimientos simples da ${p(compounded)}, ` +
    `sumarlos da ${p(naive)}, y la suma de los logarítmicos es ${g(summed)}, cuyo exponencial menos 1 es ${p(Math.exp(summed) - 1)}.`;
  const allR = [...simple, ...logs];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={data ? undefined : parameters}
      readouts={[
        { label: 'Cambio real del precio', value: p(actual) },
        { label: 'Producto de (1 + R)', value: p(compounded), color: DATA_COLORS.primary },
        { label: 'Suma de los simples', value: p(naive), color: DATA_COLORS.negative },
        { label: 'Suma de los logarítmicos', value: g(summed), color: DATA_COLORS.secondary },
        {
          label: 'log del cociente de precios',
          value: g(Math.log((prices[upTo] ?? 1) / (prices[0] ?? 1))),
        },
      ]}
      legend={[
        { label: 'Precio', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Rendimiento simple', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Rendimiento logarítmico', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Precios y rendimientos',
        columns: ['periodo', 'precio', 'simple', 'logarítmico'],
        rows: prices
          .slice(0, 30)
          .map((v, t) => [
            t,
            formatNumber(v, 2),
            t > 0 ? g(simple[t - 1] ?? 0) : '',
            t > 0 ? g(logs[t - 1] ?? 0) : '',
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Precio"
        series={[
          {
            points: prices.slice(0, upTo + 1).map((v, t) => ({ x: t, y: v })),
            color: DATA_COLORS.text,
            width: 1.6,
          },
        ]}
        xDomain={[0, n]}
        yDomain={[Math.min(...prices) * 0.97, Math.max(...prices) * 1.03]}
        xLabel="periodo t"
        yLabel="precio (pesos)"
        aspect={0.28}
      />
      <p className={styles.panelTitle}>Rendimientos simples y logarítmicos</p>
      <SeriesChart
        label="Rendimientos simples y logarítmicos"
        series={[
          {
            points: simple.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 1.6,
          },
          {
            points: logs.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1.6,
            dashed: true,
          },
        ]}
        xDomain={[0, n]}
        yDomain={[Math.min(...allR) * 1.1, Math.max(...allR) * 1.1]}
        xLabel="periodo t"
        yLabel="rendimiento"
        aspect={0.28}
      />
    </VizFrame>
  );
}
