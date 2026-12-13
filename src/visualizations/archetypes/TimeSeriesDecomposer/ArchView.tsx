import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { excessKurtosis } from '../../../lib/stats/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { acf, simulateGarch, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './TimeSeriesDecomposer.module.css';

const LENGTH = 1000;
const SHOWN = 300;
const LAGS = 15;

/**
 * ARCH(1) returns in percent: each step adds one day, whose variance comes
 * from yesterday's shock, so the band +/- 2 sigma_t jumps after large
 * shocks. The readouts give the unconditional variance, the theoretical
 * and sample kurtosis and the variance after a shock of 3 or of 0.1.
 */
export function ArchView({
  title,
  omega: omega0,
  alpha: alpha0,
  seed: seed0,
}: {
  title: string;
  omega: number;
  alpha: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'omega',
      label: 'Varianza base',
      min: 0.05,
      max: 1,
      step: 0.05,
      default: omega0,
      symbol: 'ω',
      digits: 2,
    },
    {
      type: 'number',
      key: 'alpha',
      label: 'Peso del choque de ayer',
      min: 0,
      max: 0.95,
      step: 0.05,
      default: alpha0,
      symbol: 'α₁',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const omega = Number(parameters.values.omega);
  const alpha = Number(parameters.values.alpha);
  const seed = useSeed(seed0);
  const path = useMemo(
    () => simulateGarch({ omega, alpha: [alpha] }, LENGTH, new Random(seed.seed)),
    [omega, alpha, seed.seed],
  );
  const { index, playback } = useStepTimeline({
    count: SHOWN,
    rate: 30,
    resetKey: `${seed.seed}|${omega}|${alpha}`,
  });
  const a = path.returns;
  const sigma = path.variance.map((v) => Math.sqrt(v));
  const g = (v: number, d = 3) => formatNumber(v, d);
  const unconditional = alpha < 1 ? omega / (1 - alpha) : Number.NaN;
  const kurtTheory =
    3 * alpha * alpha < 1
      ? (3 * (1 - alpha * alpha)) / (1 - 3 * alpha * alpha)
      : Number.POSITIVE_INFINITY;
  const kurtSample = excessKurtosis(a) + 3;
  const acfSq = acf(
    a.map((v) => v * v),
    LAGS,
  ).slice(1);
  const t = Math.max(1, index);
  const prev = a[t - 1] ?? 0;
  const tex = `\\sigma_{${t + 1}}^2 = ${g(omega, 2)} + ${g(alpha, 2)} \\times (${g(prev, 2)})^2 = ${g(omega + alpha * prev * prev)}`;
  const description =
    `ARCH(1) con ω = ${g(omega, 2)} y α₁ = ${g(alpha, 2)}: varianza incondicional ${g(unconditional)}, curtosis teórica ${Number.isFinite(kurtTheory) ? g(kurtTheory, 2) : 'infinita'} y muestral ${g(kurtSample, 2)} en ${LENGTH} días. ` +
    `Tras un choque de 3 la varianza es ${g(omega + 9 * alpha)}; tras uno de 0.1, ${g(omega + 0.01 * alpha)}.`;
  const lim =
    Math.max(
      ...a.slice(0, SHOWN).map((v) => Math.abs(v)),
      ...sigma.slice(0, SHOWN).map((s) => 2 * s),
    ) * 1.05;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Varianza incondicional', value: g(unconditional), color: DATA_COLORS.primary },
        {
          label: 'σₜ² tras un choque de 3',
          value: g(omega + 9 * alpha),
          color: DATA_COLORS.highlight,
        },
        { label: 'σₜ² tras un choque de 0.1', value: g(omega + 0.01 * alpha) },
        {
          label: 'Curtosis teórica',
          value: Number.isFinite(kurtTheory) ? g(kurtTheory, 2) : 'infinita',
        },
        { label: `Curtosis muestral (${LENGTH} días)`, value: g(kurtSample, 2) },
      ]}
      legend={[
        { label: 'Rendimiento aₜ', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Banda ±2σₜ', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Primeros días',
        columns: ['día', 'aₜ', 'σₜ²'],
        rows: a.slice(0, 20).map((v, i) => [i + 1, g(v), g(path.variance[i] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Rendimientos ARCH con su banda"
        series={[
          {
            points: a.slice(0, index).map((v, i) => ({ x: i + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 1,
          },
          {
            points: sigma.slice(0, index).map((s, i) => ({ x: i + 1, y: 2 * s })),
            color: DATA_COLORS.highlight,
            width: 1.3,
            dashed: true,
          },
          {
            points: sigma.slice(0, index).map((s, i) => ({ x: i + 1, y: -2 * s })),
            color: DATA_COLORS.highlight,
            width: 1.3,
            dashed: true,
          },
        ]}
        xDomain={[1, SHOWN]}
        yDomain={[-lim, lim]}
        xLabel={`día t (primeros ${SHOWN})`}
        yLabel="rendimiento (%)"
        aspect={0.32}
      />
      <p className={styles.panelTitle}>ACF de aₜ² con los {LENGTH} días</p>
      <Correlogram
        values={acfSq}
        theory={3 * alpha * alpha < 1 ? acfSq.map((_, k) => alpha ** (k + 1)) : undefined}
        band={whiteNoiseBand(LENGTH)}
        label="ACF de los cuadrados"
        aspect={0.3}
        minHeight={140}
        domain={[-0.2, 1]}
      />
    </VizFrame>
  );
}
