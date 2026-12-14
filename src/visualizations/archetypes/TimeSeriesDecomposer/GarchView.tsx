import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { garchVarianceForecast, simulateGarch } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './TimeSeriesDecomposer.module.css';

const DAYS = 500;
const CHUNKS = 10;
const HORIZON = 60;

/**
 * GARCH(1,1) returns in percent with their +/- 2 sigma_t band, appearing in
 * stretches, and the variance forecast for the next 60 days, which returns
 * to the long-run level at rate alpha + beta. With a given state (yesterday's
 * variance and shock) the forecast starts from it instead of from the simulation.
 */
export function GarchView({
  title,
  omega: omega0,
  alpha: alpha0,
  beta: beta0,
  previousVariance,
  previousShock,
  seed: seed0,
}: {
  title: string;
  omega: number;
  alpha: number;
  beta: number;
  previousVariance?: number;
  previousShock?: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'omega',
      label: 'Constante de la varianza',
      min: 0.01,
      max: 0.5,
      step: 0.01,
      default: omega0,
      symbol: 'ω',
      digits: 2,
    },
    {
      type: 'number',
      key: 'alpha',
      label: 'Peso del choque de ayer',
      min: 0,
      max: 0.5,
      step: 0.01,
      default: alpha0,
      symbol: 'α',
      digits: 2,
    },
    {
      type: 'number',
      key: 'beta',
      label: 'Peso de la varianza de ayer',
      min: 0,
      max: 0.99,
      step: 0.01,
      default: beta0,
      symbol: 'β',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const omega = Number(parameters.values.omega);
  const alpha = Number(parameters.values.alpha);
  const beta = Number(parameters.values.beta);
  const persistence = alpha + beta;
  const stable = persistence < 1;
  const seed = useSeed(seed0);
  const path = useMemo(
    () =>
      alpha + beta < 1
        ? simulateGarch({ omega, alpha: [alpha], beta: [beta] }, DAYS, new Random(seed.seed))
        : { returns: [], variance: [] },
    [omega, alpha, beta, seed.seed],
  );
  const lastVar = previousVariance ?? path.variance[DAYS - 1] ?? omega;
  const lastShock = previousShock ?? path.returns[DAYS - 1] ?? 0;
  const next = omega + alpha * lastShock * lastShock + beta * lastVar;
  const forecast = garchVarianceForecast(next, omega, alpha, beta, HORIZON);
  const longRun = stable ? omega / (1 - persistence) : Number.NaN;
  const halfLife = stable ? Math.log(0.5) / Math.log(persistence) : Number.NaN;
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 1,
    labels: [
      ...Array.from({ length: CHUNKS + 1 }, (_, k) => `Días hasta ${(k * DAYS) / CHUNKS}`),
      'Pronóstico de la varianza',
    ],
    rate: 2,
    resetKey: `${seed.seed}|${omega}|${alpha}|${beta}`,
  });
  const upTo = Math.min(DAYS, (index * DAYS) / CHUNKS);
  const done = index > CHUNKS;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex = done
    ? `\\sigma_{t+1}^2 = ${g(omega, 2)} + ${g(alpha, 2)}(${g(lastShock, 2)})^2 + ${g(beta, 2)} \\times ${g(lastVar, 2)} = ${g(next, 2)},\\quad \\hat{\\sigma}^2_{t+30} = ${g(forecast[29] ?? 0, 2)}`
    : `\\sigma_t^2 = ${g(omega, 2)} + ${g(alpha, 2)}\\,a_{t-1}^2 + ${g(beta, 2)}\\,\\sigma_{t-1}^2,\\quad \\bar{\\sigma}^2 = ${stable ? g(longRun, 3) : '\\infty'}`;
  const description =
    `GARCH(1,1) con ω = ${g(omega, 2)}, α = ${g(alpha, 2)} y β = ${g(beta, 2)}: persistencia ${g(persistence, 2)}, varianza de largo plazo ${stable ? g(longRun) : 'infinita'} y vida media de un choque de ${stable ? g(halfLife, 1) : 'infinitos'} días. ` +
    `Desde σ² = ${g(lastVar, 2)} y un choque de ${g(lastShock, 2)}, la varianza de mañana es ${g(next, 2)} y el pronóstico a 30 días ${g(forecast[29] ?? 0, 2)}.`;
  const a = path.returns;
  const sigma = path.variance.map((v) => Math.sqrt(v));
  const lim = Math.max(1, ...a.map((v) => Math.abs(v)), ...sigma.map((s) => 2 * s)) * 1.05;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Persistencia α + β', value: g(persistence, 2) },
        {
          label: 'Varianza de largo plazo',
          value: stable ? g(longRun) : 'infinita',
          color: DATA_COLORS.tertiary,
        },
        { label: 'Vida media de un choque', value: stable ? `${g(halfLife, 1)} días` : 'infinita' },
        {
          label: 'Varianza de mañana',
          value: done ? g(next, 2) : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Pronóstico a 30 días', value: done ? g(forecast[29] ?? 0, 2) : 'al terminar' },
      ]}
      legend={[
        { label: 'Rendimiento', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Banda ±2σₜ', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Pronóstico de la varianza', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Varianza de largo plazo', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pronóstico de la varianza',
        columns: ['días adelante', 'varianza'],
        rows: forecast.map((v, h) => [h + 1, g(v)]).filter((_, h) => h % 5 === 0 || h === 29),
      }}
    >
      <FormulaLine tex={tex} />
      {stable ? (
        <SeriesChart
          label="Rendimientos GARCH con su banda"
          series={[
            {
              points: a.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
              color: DATA_COLORS.primary,
              width: 0.9,
            },
            {
              points: sigma.slice(0, upTo).map((s, t) => ({ x: t + 1, y: 2 * s })),
              color: DATA_COLORS.highlight,
              width: 1.3,
              dashed: true,
            },
            {
              points: sigma.slice(0, upTo).map((s, t) => ({ x: t + 1, y: -2 * s })),
              color: DATA_COLORS.highlight,
              width: 1.3,
              dashed: true,
            },
          ]}
          xDomain={[1, DAYS]}
          yDomain={[-lim, lim]}
          xLabel="día t"
          yLabel="rendimiento (%)"
          aspect={0.3}
        />
      ) : (
        <p className={styles.stage}>
          Con α + β ≥ 1 la varianza no tiene nivel de largo plazo y no se simula.
        </p>
      )}
      <p className={styles.panelTitle}>
        Pronóstico de la varianza para los próximos {HORIZON} días
      </p>
      <SeriesChart
        label="Pronóstico de la varianza"
        series={[
          ...(done
            ? [
                {
                  points: forecast.map((v, h) => ({ x: h + 1, y: v })),
                  color: DATA_COLORS.secondary,
                  width: 2.4,
                },
              ]
            : []),
          ...(stable
            ? [
                {
                  points: [
                    { x: 1, y: longRun },
                    { x: HORIZON, y: longRun },
                  ],
                  color: DATA_COLORS.tertiary,
                  width: 1.5,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[1, HORIZON]}
        yDomain={[0, Math.max(...forecast.filter(Number.isFinite), stable ? longRun : 0) * 1.15]}
        xLabel="días adelante h"
        yLabel="varianza"
        aspect={0.26}
        minHeight={150}
      />
    </VizFrame>
  );
}
