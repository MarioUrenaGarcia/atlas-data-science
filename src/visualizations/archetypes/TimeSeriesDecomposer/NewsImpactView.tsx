import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { simulateEgarch, simulateGarch } from '../../../lib/timeseries/index.ts';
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
const MEAN_ABS = Math.sqrt(2 / Math.PI);
const SHOCK = 2;
const OMEGA = 0.02;

export type AsymmetricModel = 'egarch' | 'gjr';

/**
 * News impact curve of an asymmetric volatility model and a simulated
 * series. For EGARCH the curve is the change in log sigma^2 against the
 * standardized shock z; for GJR-GARCH it is sigma_t^2 against yesterday's
 * shock with sigma_{t-1}^2 = 1. The readouts compare shocks of -2 and +2.
 */
export function NewsImpactView({
  title,
  model,
  alpha: alpha0,
  gamma: gamma0,
  beta: beta0,
  seed: seed0,
}: {
  title: string;
  model: AsymmetricModel;
  alpha: number;
  gamma: number;
  beta: number;
  seed: number;
}) {
  const egarch = model === 'egarch';
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'alpha',
      label: 'Efecto del tamaño del choque',
      min: 0,
      max: egarch ? 0.4 : 0.2,
      step: 0.01,
      default: alpha0,
      symbol: 'α',
      digits: 2,
    },
    {
      type: 'number',
      key: 'gamma',
      label: 'Efecto adicional del signo',
      min: egarch ? -0.3 : 0,
      max: egarch ? 0.3 : 0.3,
      step: 0.01,
      default: gamma0,
      symbol: 'γ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'beta',
      label: 'Persistencia',
      min: 0.5,
      max: 0.99,
      step: 0.01,
      default: beta0,
      symbol: 'β',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const alpha = Number(parameters.values.alpha);
  const gamma = Number(parameters.values.gamma);
  const beta = Number(parameters.values.beta);
  const persistence = egarch ? beta : alpha + gamma / 2 + beta;
  const seed = useSeed(seed0);
  const path = useMemo(() => {
    const random = new Random(seed.seed);
    if (egarch) return simulateEgarch({ omega: 0, alpha, beta, gamma }, DAYS, random);
    if (alpha + gamma / 2 + beta >= 1) return { returns: [], variance: [] };
    return simulateGarch({ omega: OMEGA, alpha: [alpha], beta: [beta], gamma }, DAYS, random);
  }, [egarch, alpha, gamma, beta, seed.seed]);
  const impact = (z: number) =>
    egarch
      ? alpha * (Math.abs(z) - MEAN_ABS) + gamma * z
      : OMEGA + (alpha + (z < 0 ? gamma : 0)) * z * z + beta;
  const down = impact(-SHOCK);
  const up = impact(SHOCK);
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from({ length: CHUNKS + 1 }, (_, k) => `Días hasta ${(k * DAYS) / CHUNKS}`),
    rate: 2,
    resetKey: `${seed.seed}|${alpha}|${gamma}|${beta}`,
  });
  const upTo = (index * DAYS) / CHUNKS;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex = egarch
    ? `\\Delta\\log\\sigma^2(z = -2) = ${g(alpha, 2)}(2 - ${g(MEAN_ABS)}) ${gamma < 0 ? '+' : '-'} ${g(Math.abs(2 * gamma), 2)} = ${g(down)},\\quad e^{${g(down)}} = ${g(Math.exp(down), 2)}`
    : `\\sigma_t^2(a = -2) = ${OMEGA} + ${g(alpha + gamma, 2)} \\times 4 + ${g(beta, 2)} = ${g(down, 2)},\\quad \\sigma_t^2(a = 2) = ${g(up, 2)}`;
  const description = egarch
    ? `EGARCH con α = ${g(alpha, 2)}, γ = ${g(gamma, 2)} y β = ${g(beta, 2)}: un choque de -2 multiplica la varianza por ${g(Math.exp(down), 2)} y uno de +2 por ${g(Math.exp(up), 2)}.`
    : `GJR-GARCH con α = ${g(alpha, 2)}, γ = ${g(gamma, 2)} y β = ${g(beta, 2)}: tras un choque de -2 la varianza es ${g(down, 2)} y tras uno de +2, ${g(up, 2)}; persistencia ${g(persistence, 2)}.`;
  const zs = Array.from({ length: 81 }, (_, i) => -4 + i * 0.1);
  const curve = zs.map((z) => ({ x: z, y: impact(z) }));
  const ys = curve.map((p) => p.y);
  const a = path.returns;
  const sigma = path.variance.map((v) => Math.sqrt(v));
  const lim = Math.max(1, ...a.map((v) => Math.abs(v)), ...sigma.map((s) => 2 * s)) * 1.05;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={
        egarch
          ? [
              {
                label: 'Factor de la varianza tras z = -2',
                value: g(Math.exp(down), 2),
                color: DATA_COLORS.negative,
              },
              {
                label: 'Factor de la varianza tras z = +2',
                value: g(Math.exp(up), 2),
                color: DATA_COLORS.primary,
              },
              { label: 'Persistencia β', value: g(beta, 2) },
            ]
          : [
              { label: 'σₜ² tras a = -2', value: g(down, 2), color: DATA_COLORS.negative },
              { label: 'σₜ² tras a = +2', value: g(up, 2), color: DATA_COLORS.primary },
              { label: 'Persistencia α + γ/2 + β', value: g(persistence, 2) },
              {
                label: 'Varianza de largo plazo',
                value: persistence < 1 ? g(OMEGA / (1 - persistence), 2) : 'infinita',
              },
            ]
      }
      legend={[
        { label: 'Curva de impacto de noticias', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Rendimiento', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Banda ±2σₜ', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Curva de impacto de noticias',
        columns: [egarch ? 'z' : 'choque', egarch ? 'cambio en log σ²' : 'σₜ²'],
        rows: [-3, -2, -1, 0, 1, 2, 3].map((z) => [z, g(impact(z))]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Curva de impacto de noticias</p>
          <SeriesChart
            label="Curva de impacto de noticias"
            series={[{ points: curve, color: DATA_COLORS.secondary, width: 2.5 }]}
            xDomain={[-4, 4]}
            yDomain={[Math.min(0, ...ys) - 0.05, Math.max(...ys) * 1.1]}
            xLabel={egarch ? 'choque estandarizado z' : 'choque de ayer a'}
            yLabel={egarch ? 'cambio en log σ²' : 'σₜ² con σ²ₜ₋₁ = 1'}
            aspect={0.8}
          >
            {({ x, y }) => (
              <g>
                <circle cx={x(-SHOCK)} cy={y(down)} r={6} fill={DATA_COLORS.negative} />
                <circle cx={x(SHOCK)} cy={y(up)} r={6} fill={DATA_COLORS.primary} />
              </g>
            )}
          </SeriesChart>
        </div>
        <div>
          <p className={styles.panelTitle}>Serie simulada</p>
          <SeriesChart
            label="Rendimientos simulados con su banda"
            series={[
              {
                points: a.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
                color: DATA_COLORS.primary,
                width: 0.8,
              },
              {
                points: sigma.slice(0, upTo).map((s, t) => ({ x: t + 1, y: 2 * s })),
                color: DATA_COLORS.highlight,
                width: 1.2,
                dashed: true,
              },
              {
                points: sigma.slice(0, upTo).map((s, t) => ({ x: t + 1, y: -2 * s })),
                color: DATA_COLORS.highlight,
                width: 1.2,
                dashed: true,
              },
            ]}
            xDomain={[1, DAYS]}
            yDomain={[-lim, lim]}
            xLabel="día t"
            yLabel="rendimiento"
            aspect={0.8}
          />
        </div>
      </div>
    </VizFrame>
  );
}
