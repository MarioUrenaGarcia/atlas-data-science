import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { difference, integrate, psiWeights } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { FanChart } from '../ForecastViz/FanChart.tsx';
import styles from './ARMAGenerator.module.css';

const LENGTH = 120;
const HORIZON = 24;
const CHUNKS = 12;
const Z80 = 1.2816;
const Z95 = 1.96;

/** Coefficients of the product of two polynomials given in increasing degree. */
function multiplyPolynomials(a: readonly number[], b: readonly number[]): number[] {
  const out = Array.from({ length: a.length + b.length - 1 }, () => 0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = (out[i + j] ?? 0) + x * y)));
  return out;
}

/** AR coefficients of phi(B) (1 - B)^d, written as y_t = sum c_i y_{t-i} + ... */
function integratedAr(phi: number, d: number): number[] {
  let poly = [1, -phi];
  for (let k = 0; k < d; k += 1) poly = multiplyPolynomials(poly, [1, -1]);
  return poly.slice(1).map((c) => -c);
}

/**
 * An ARIMA(1, d, 1) series built from an ARMA of its differences: the series
 * appears in stretches above its d-th difference, and at the end the
 * forecasts extend with intervals that widen without bound when d is at least 1.
 */
export function ArimaView({
  title,
  d: d0,
  phi: phi0,
  theta: theta0,
  drift: drift0,
  data,
  seed: seed0,
}: {
  title: string;
  d: number;
  phi: number;
  theta: number;
  drift: number;
  /** Observed series to forecast instead of a simulated one. */
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'd',
      label: 'Orden de diferenciación',
      min: 0,
      max: 2,
      step: 1,
      default: d0,
      symbol: 'd',
    },
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente AR de las diferencias',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'theta',
      label: 'Coeficiente MA de las diferencias',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: theta0,
      symbol: 'θ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'c',
      label: 'Constante de las diferencias',
      min: -0.5,
      max: 0.5,
      step: 0.05,
      default: drift0,
      symbol: 'c',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const d = Number(parameters.values.d);
  const phi = Number(parameters.values.phi);
  const theta = Number(parameters.values.theta);
  const c = Number(parameters.values.c);
  const seed = useSeed(seed0);
  const { series, lastShock } = useMemo(() => {
    if (data) return { series: [...data], lastShock: 0 };
    const random = new Random(seed.seed);
    const burnIn = 200;
    const w: number[] = [];
    let previous = 0;
    let shock = 0;
    for (let t = 0; t < LENGTH - d + burnIn; t += 1) {
      const e = random.normal(0, 1);
      previous = c + phi * previous + e + theta * shock;
      shock = e;
      if (t >= burnIn) w.push(previous);
    }
    return {
      series: integrate(
        w,
        Array.from({ length: d }, () => 0),
      ).map((v) => v + 50),
      lastShock: shock,
    };
  }, [data, seed.seed, phi, theta, c, d]);
  const len = series.length;
  const offset = data ? 0 : 50;
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 1,
    labels: [
      ...Array.from(
        { length: CHUNKS + 1 },
        (_, k) => `Serie hasta t = ${Math.round((k * len) / CHUNKS)}`,
      ),
      'Pronóstico',
    ],
    rate: 2.5,
    resetKey: `${seed.seed}|${d}|${phi}|${theta}|${c}`,
  });
  const upTo = Math.min(len, Math.round((index * len) / CHUNKS));
  const done = index > CHUNKS;
  const diffs = d > 0 ? difference(series, d) : series;
  // Forecast with the integrated AR polynomial; the last shock enters through theta.
  const arFull = integratedAr(phi, d);
  const forecast = useMemo(() => {
    const coefficients = integratedAr(phi, d);
    const y = [...series];
    let shock = lastShock;
    const out: number[] = [];
    const cTerm = c * 1;
    for (let h = 1; h <= HORIZON; h += 1) {
      const t = y.length;
      let f = d === 0 ? cTerm + offset * (1 - phi) : cTerm;
      coefficients.forEach((coef, i) => {
        f += coef * (y[t - i - 1] ?? 0);
      });
      f += theta * shock;
      shock = 0;
      y.push(f);
      out.push(f);
    }
    return out;
  }, [series, lastShock, d, phi, theta, c, offset]);
  const psi = psiWeights(arFull, [theta], HORIZON);
  const sds = psi.map((_, h) => Math.sqrt(psi.slice(0, h + 1).reduce((a, p) => a + p * p, 0)));
  const band = (z: number) => ({
    start: len + 1,
    lower: forecast.map((f, h) => f - z * (sds[h] ?? 0)),
    upper: forecast.map((f, h) => f + z * (sds[h] ?? 0)),
  });
  const g = (v: number) => formatNumber(v, 2);
  const tex = `(1 - ${g(phi)}B)(1 - B)^{${d}}\\,y_t = ${g(c)} + (1 ${theta < 0 ? '-' : '+'} ${g(Math.abs(theta))}B)\\,\\varepsilon_t`;
  const all = [...series, ...(done ? [...band(Z95).lower, ...band(Z95).upper] : [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.05;
  const description =
    `ARIMA(1, ${d}, 1) con φ = ${g(phi)}, θ = ${g(theta)} y constante ${g(c)}. ` +
    (done
      ? `Desviación del error de pronóstico: ${g(sds[0] ?? 0)} a un paso y ${g(sds[HORIZON - 1] ?? 0)} a ${HORIZON} pasos.`
      : `Serie dibujada hasta t = ${upTo}.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Desviación del error a 1 paso', value: done ? g(sds[0] ?? 0) : 'al terminar' },
        {
          label: `Desviación del error a ${HORIZON} pasos`,
          value: done ? g(sds[HORIZON - 1] ?? 0) : 'al terminar',
          color: DATA_COLORS.secondary,
        },
        {
          label: `Pronóstico a ${HORIZON} pasos`,
          value: done ? g(forecast[HORIZON - 1] ?? 0) : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Pronóstico', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Intervalos del 80 % y 95 %', color: DATA_COLORS.secondary, shape: 'square' },
        { label: `Diferencia de orden ${d}`, color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pronósticos y desviación del error',
        columns: ['h', 'pronóstico', 'desviación'],
        rows: forecast.map((f, h) => [h + 1, g(f), g(sds[h] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <FanChart
        label={description}
        series={[
          {
            points: series.slice(0, upTo).map((y, t) => ({ x: t + 1, y })),
            color: DATA_COLORS.primary,
            width: 1.3,
          },
          ...(done
            ? [
                {
                  points: [
                    { x: len, y: series[len - 1] ?? 0 },
                    ...forecast.map((y, h) => ({ x: len + h + 1, y })),
                  ],
                  color: DATA_COLORS.highlight,
                  width: 2.4,
                },
              ]
            : []),
        ]}
        bands={
          done
            ? [
                { ...band(Z95), opacity: 0.15 },
                { ...band(Z80), opacity: 0.25 },
              ]
            : []
        }
        xDomain={[1, len + HORIZON]}
        yDomain={[lo - pad, hi + pad]}
        xLabel="tiempo t"
        yLabel="valor de la serie"
      />
      {d > 0 && (
        <>
          <p className={styles.panelTitle}>
            Diferencia de orden {d}: el ARMA(1,1) que genera la serie
          </p>
          <SeriesChart
            label="Serie diferenciada"
            series={[
              {
                points: diffs.slice(0, Math.max(0, upTo - d)).map((y, t) => ({ x: t + 1 + d, y })),
                color: DATA_COLORS.tertiary,
                width: 1.1,
              },
            ]}
            xDomain={[1, len]}
            yDomain={[Math.min(...diffs) - 0.3, Math.max(...diffs) + 0.3]}
            xLabel="tiempo t"
            yLabel="diferencia"
            aspect={0.24}
            minHeight={140}
          />
        </>
      )}
    </VizFrame>
  );
}
