import { useMemo } from 'react';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { acf, archLmTest, simulateGarch, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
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

const LENGTH = 500;
const ALPHA = 0.1;
const LAGS = 20;
const LM_LAGS = 5;
const CHUNKS = 10;

/**
 * A series with conditional heteroskedasticity (GARCH with alpha = 0.1 and
 * the chosen persistence) or with constant variance. The series appears in
 * stretches with its +/- 2 sigma_t band; at the end come the ACF of a_t and
 * of a_t^2 and Engle's ARCH test with five lags.
 */
export function HeteroskedasticityView({
  title,
  persistence: persistence0,
  active: active0,
  seed: seed0,
}: {
  title: string;
  persistence: number;
  active: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'persistencia',
      label: 'Persistencia de la volatilidad',
      min: 0.1,
      max: 0.99,
      step: 0.01,
      default: persistence0,
      symbol: 'α + β',
      digits: 2,
    },
    { type: 'toggle', key: 'activa', label: 'Volatilidad cambiante', default: active0 },
  ];
  const parameters = useParameters(definitions);
  const persistence = Number(parameters.values.persistencia);
  const active = Boolean(parameters.values.activa);
  const seed = useSeed(seed0);
  const path = useMemo(() => {
    const random = new Random(seed.seed);
    if (!active) {
      const returns = Array.from({ length: LENGTH }, () => random.normal());
      return { returns, variance: returns.map(() => 1) };
    }
    return simulateGarch(
      { omega: 1 - persistence, alpha: [ALPHA], beta: [Math.max(0, persistence - ALPHA)] },
      LENGTH,
      random,
    );
  }, [seed.seed, persistence, active]);
  const a = path.returns;
  const sigma = path.variance.map((v) => Math.sqrt(v));
  const acfA = acf(a, LAGS).slice(1);
  const acfSq = acf(
    a.map((v) => v * v),
    LAGS,
  ).slice(1);
  const lm = archLmTest(a, LM_LAGS);
  const band = whiteNoiseBand(LENGTH);
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 1,
    labels: [
      ...Array.from({ length: CHUNKS + 1 }, (_, k) => `Datos hasta t = ${(k * LENGTH) / CHUNKS}`),
      'Correlogramas y prueba ARCH',
    ],
    rate: 2,
    resetKey: `${seed.seed}|${persistence}|${active}`,
  });
  const upTo = Math.min(LENGTH, (index * LENGTH) / CHUNKS);
  const done = index > CHUNKS;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const outside = acfSq.filter((v) => Math.abs(v) > band).length;
  const tex = done
    ? `nR^2 = ${LENGTH - LM_LAGS} \\times ${g(lm.rSquared, 4)} = ${g(lm.statistic, 2)},\\quad \\chi^2_{${LM_LAGS}}:\\ \\text{valor p} = ${g(lm.pValue, 4)}`
    : `a_t = \\sigma_t\\,\\varepsilon_t,\\quad \\sigma_t^2 = ${g(1 - persistence, 2)} + ${g(ALPHA, 2)}\\,a_{t-1}^2 + ${g(Math.max(0, persistence - ALPHA), 2)}\\,\\sigma_{t-1}^2`;
  const description =
    `${active ? `Volatilidad con persistencia ${g(persistence, 2)}` : 'Varianza constante'}. ` +
    `ACF de a_t en el rezago 1: ${g(acfA[0] ?? 0)}; de a_t²: ${g(acfSq[0] ?? 0)}, con ${outside} de ${LAGS} barras fuera de la banda. ` +
    `Prueba ARCH con ${LM_LAGS} rezagos: nR² = ${g(lm.statistic, 2)}, valor p ${formatProbability(lm.pValue)}.`;
  const lim = Math.max(...a.map((v) => Math.abs(v)), ...sigma.map((s) => 2 * s)) * 1.05;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'r₁ de aₜ',
          value: done ? g(acfA[0] ?? 0) : 'al terminar',
          color: DATA_COLORS.primary,
        },
        {
          label: 'r₁ de aₜ²',
          value: done ? g(acfSq[0] ?? 0) : 'al terminar',
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Barras de aₜ² fuera de la banda',
          value: done ? `${outside} de ${LAGS}` : 'al terminar',
        },
        {
          label: 'Prueba ARCH (5 rezagos)',
          value: done
            ? `nR² = ${g(lm.statistic, 2)}, p = ${formatProbability(lm.pValue)}`
            : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Serie aₜ', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Banda ±2σₜ', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones',
        columns: ['rezago', 'aₜ', 'aₜ²'],
        rows: acfA.map((v, k) => [k + 1, g(v), g(acfSq[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie con su banda de volatilidad"
        series={[
          {
            points: a.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 0.9,
          },
          {
            points: sigma.slice(0, upTo).map((s, t) => ({ x: t + 1, y: 2 * s })),
            color: DATA_COLORS.highlight,
            width: 1.4,
            dashed: true,
          },
          {
            points: sigma.slice(0, upTo).map((s, t) => ({ x: t + 1, y: -2 * s })),
            color: DATA_COLORS.highlight,
            width: 1.4,
            dashed: true,
          },
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[-lim, lim]}
        xLabel="tiempo t"
        yLabel="aₜ"
        aspect={0.3}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>ACF de aₜ</p>
          <Correlogram
            values={done ? acfA : []}
            band={band}
            label="ACF de la serie"
            aspect={0.6}
            domain={[-0.3, 0.5]}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>ACF de aₜ²</p>
          <Correlogram
            values={done ? acfSq : []}
            band={band}
            label="ACF de los cuadrados"
            color={DATA_COLORS.secondary}
            aspect={0.6}
            domain={[-0.3, 0.5]}
          />
        </div>
      </div>
    </VizFrame>
  );
}
