import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { acf, theoreticalAcf, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const PERIOD = 12;
const YEARS = 12;
const LAGS = 26;

/** MA coefficients of (1 + theta B)(1 + Theta B^12), lags 1..13. */
function airlineMa(theta: number, seasonal: number): number[] {
  const out = Array.from({ length: PERIOD + 1 }, () => 0);
  out[0] = theta;
  out[PERIOD - 1] = seasonal;
  out[PERIOD] = theta * seasonal;
  return out;
}

/**
 * The airline model SARIMA(0,1,1)(0,1,1)12: a monthly series with trend and
 * seasonality, its double difference, and the autocorrelations of that
 * difference built lag by lag, with the lags 1, 11, 12 and 13 marked.
 */
export function SarimaView({
  title,
  theta: theta0,
  seasonal: seasonal0,
  seed: seed0,
}: {
  title: string;
  theta: number;
  seasonal: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'theta',
      label: 'MA ordinario',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: theta0,
      symbol: 'θ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'Theta',
      label: 'MA estacional',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: seasonal0,
      symbol: 'Θ',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const theta = Number(parameters.values.theta);
  const big = Number(parameters.values.Theta);
  const seed = useSeed(seed0);
  const ma = airlineMa(theta, big);
  const { y, w } = useMemo(() => {
    const random = new Random(seed.seed);
    const n = YEARS * PERIOD;
    const coefficients = airlineMa(theta, big);
    const e = Array.from({ length: n + PERIOD + 1 }, () => random.normal(0, 1));
    const ww = Array.from({ length: n - PERIOD - 1 }, (_, t) => {
      const i = t + PERIOD + 1;
      return (e[i] ?? 0) + coefficients.reduce((a, c, j) => a + c * (e[i - j - 1] ?? 0), 0);
    });
    // Undo the differences: u = (1 - B^12) y accumulates w, and y_t = y_{t-12} + u_t plus a yearly growth.
    const series = Array.from(
      { length: PERIOD },
      (_, t) => 100 + 15 * Math.cos((2 * Math.PI * (t - 6)) / PERIOD),
    );
    let u = 0;
    ww.forEach((x) => {
      u += x;
      series.push((series[series.length - PERIOD] ?? 0) + u + 4);
    });
    return { y: series, w: ww };
  }, [seed.seed, theta, big]);
  const theory = theoreticalAcf([], ma, LAGS).slice(1);
  const sample = acf(w, LAGS).slice(1);
  const { index, playback } = useStepTimeline({
    count: LAGS,
    rate: 4,
    resetKey: `${seed.seed}|${theta}|${big}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const r1 = theta / (1 + theta * theta);
  const r12 = big / (1 + big * big);
  const tex =
    index === 0
      ? `(1 - B)(1 - B^{12})\\,y_t = (1 ${theta < 0 ? '-' : '+'} ${formatNumber(Math.abs(theta), 2)}B)(1 ${big < 0 ? '-' : '+'} ${formatNumber(Math.abs(big), 2)}B^{12})\\,\\varepsilon_t`
      : `\\rho_w(${index}) = ${g(theory[index - 1] ?? 0)},\\quad r_${index} = ${g(sample[index - 1] ?? 0)}`;
  const description =
    `Modelo de aerolínea con θ = ${formatNumber(theta, 2)} y Θ = ${formatNumber(big, 2)}: autocorrelaciones teóricas de la doble diferencia ` +
    `${g(r1)} en el rezago 1, ${g(r12)} en el 12 y ${g(r1 * r12)} en el 11 y el 13.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'ρ_w(1) teórica', value: g(r1), color: DATA_COLORS.tertiary },
        { label: 'ρ_w(12) teórica', value: g(r12), color: DATA_COLORS.tertiary },
        { label: 'ρ_w(11) = ρ_w(13) teórica', value: g(r1 * r12) },
        {
          label: 'r_12 muestral',
          value: index >= 12 ? g(sample[11] ?? 0) : 'sin calcular',
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Serie mensual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Doble diferencia', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Muestral', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Rezagos 1, 11, 12 y 13', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Teórica', color: DATA_COLORS.tertiary, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones de la doble diferencia',
        columns: ['rezago', 'teórica', 'muestral'],
        rows: theory.map((r, k) => [k + 1, g(r), g(sample[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <SeriesChart
          label="Serie mensual del modelo de aerolínea"
          series={[
            {
              points: y.map((v, t) => ({ x: t + 1, y: v })),
              color: DATA_COLORS.primary,
              width: 1.2,
            },
          ]}
          xDomain={[1, y.length]}
          yDomain={[Math.min(...y) - 2, Math.max(...y) + 2]}
          xLabel="mes t"
          yLabel="pasajeros"
          aspect={0.55}
        />
        <SeriesChart
          label="Doble diferencia"
          series={[
            {
              points: w.map((v, t) => ({ x: t + PERIOD + 2, y: v })),
              color: DATA_COLORS.tertiary,
              width: 1.1,
            },
          ]}
          xDomain={[1, y.length]}
          yDomain={[Math.min(...w) - 0.3, Math.max(...w) + 0.3]}
          xLabel="mes t"
          yLabel="w_t"
          aspect={0.55}
        />
      </div>
      <Correlogram
        values={sample.map((r, k) => (k < index ? r : Number.NaN))}
        theory={theory}
        band={whiteNoiseBand(w.length)}
        label={description}
        highlight={index}
        marked={[1, 11, 12, 13]}
      />
    </VizFrame>
  );
}
