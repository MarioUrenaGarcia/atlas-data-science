import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { adfTest } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const CHUNKS = 10;
const BASE = 5000;
const SCALE = 20;
const MARGIN = 200;

/**
 * Two prices: x is a random walk and y is beta times x plus a margin and a
 * stationary AR(1) deviation, or an independent random walk. The lower panel
 * draws the combination y - beta x, stationary only under cointegration,
 * and the readouts test it for a unit root.
 */
export function CointegrationView({
  title,
  beta: beta0,
  rho: rho0,
  cointegrated: cointegrated0,
  length,
  seed: seed0,
}: {
  title: string;
  beta: number;
  rho: number;
  cointegrated: boolean;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'beta',
      label: 'Coeficiente de la relación',
      min: 0.5,
      max: 2,
      step: 0.05,
      default: beta0,
      symbol: 'β',
      digits: 2,
    },
    {
      type: 'number',
      key: 'rho',
      label: 'Persistencia de la desviación',
      min: 0,
      max: 0.99,
      step: 0.01,
      default: rho0,
      symbol: 'ρ',
      digits: 2,
    },
    { type: 'toggle', key: 'cointegradas', label: 'Series cointegradas', default: cointegrated0 },
  ];
  const parameters = useParameters(definitions);
  const beta = Number(parameters.values.beta);
  const rho = Number(parameters.values.rho);
  const cointegrated = Boolean(parameters.values.cointegradas);
  const seed = useSeed(seed0);
  const { x, y } = useMemo(() => {
    const random = new Random(seed.seed);
    let w = 0;
    let u = 0;
    let other = 0;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let t = 0; t < length; t += 1) {
      w += random.normal(0, 1);
      u = rho * u + random.normal(0, 1);
      other += random.normal(0, 1);
      const price = BASE + SCALE * w;
      xs.push(price);
      ys.push(
        cointegrated ? beta * price + MARGIN + SCALE * u : beta * BASE + MARGIN + SCALE * other,
      );
    }
    return { x: xs, y: ys };
  }, [seed.seed, beta, rho, cointegrated, length]);
  const combo = y.map((v, t) => v - beta * (x[t] ?? 0));
  const adf = adfTest(combo, 1, 'c');
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from(
      { length: CHUNKS + 1 },
      (_, k) => `Meses hasta ${Math.round((k * length) / CHUNKS)}`,
    ),
    rate: 2,
    resetKey: `${seed.seed}|${beta}|${rho}|${cointegrated}`,
  });
  const upTo = Math.round((index * length) / CHUNKS);
  const done = index >= CHUNKS;
  const g = (v: number, d = 2) => formatNumber(v, d);
  const meanCombo = combo.reduce((a, b) => a + b, 0) / combo.length;
  const tex = done
    ? `\\tau = ${g(adf.statistic)},\\quad \\text{valor crítico al 5 \\%} = ${g(adf.criticalValues['5%'])}`
    : cointegrated
      ? `y_t - ${g(beta)}\\,x_t = ${MARGIN} + u_t,\\quad u_t = ${g(rho)}\\,u_{t-1} + \\varepsilon_t`
      : `y_t\\ \\text{y}\\ x_t\\ \\text{caminatas independientes}`;
  const rejects = adf.statistic < adf.criticalValues['5%'];
  const description =
    `${cointegrated ? 'Series cointegradas' : 'Caminatas independientes'} con β = ${g(beta)} y persistencia ${g(rho)}. ` +
    `La combinación y - βx tiene media ${g(meanCombo, 0)}; la prueba de Dickey-Fuller sobre ella da τ = ${g(adf.statistic)} frente a ${g(adf.criticalValues['5%'])}: ` +
    (rejects ? 'se rechaza la raíz unitaria.' : 'no se rechaza la raíz unitaria.');
  const all = [...x, ...y];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Media de y - βx', value: g(meanCombo, 0) },
        {
          label: 'Dickey-Fuller sobre y - βx',
          value: done ? `τ = ${g(adf.statistic)}` : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Valor crítico al 5 %', value: g(adf.criticalValues['5%']) },
        {
          label: 'Conclusión',
          value: done ? (rejects ? 'combinación estacionaria' : 'raíz unitaria') : 'al terminar',
        },
      ]}
      legend={[
        { label: 'Precio x', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Precio y', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Combinación y - βx', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Primeros meses',
        columns: ['mes', 'x', 'y', 'y - βx'],
        rows: x.slice(0, 15).map((v, t) => [t + 1, g(v, 0), g(y[t] ?? 0, 0), g(combo[t] ?? 0, 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Los dos precios"
        series={[
          {
            points: x.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 1.3,
          },
          {
            points: y.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1.3,
          },
        ]}
        xDomain={[1, length]}
        yDomain={[Math.min(...all) - 20, Math.max(...all) + 20]}
        xLabel="mes t"
        yLabel="pesos por tonelada"
        aspect={0.3}
      />
      <p className={styles.panelTitle}>Combinación y - βx</p>
      <SeriesChart
        label="Combinación lineal de los precios"
        series={[
          {
            points: combo.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.highlight,
            width: 1.3,
          },
        ]}
        xDomain={[1, length]}
        yDomain={[Math.min(...combo) - 10, Math.max(...combo) + 10]}
        xLabel="mes t"
        yLabel="pesos"
        aspect={0.24}
        minHeight={150}
      />
    </VizFrame>
  );
}
