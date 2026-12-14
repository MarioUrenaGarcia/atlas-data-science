import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { excessKurtosis } from '../../../lib/stats/index.ts';
import { acf, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './TimeSeriesDecomposer.module.css';
import { densities, percentReturns, standardDeviation } from './volatilityScenarios.ts';

const DAYS = 2500;
const SD = 1.2;
const LAGS = 20;
const BINS = 40;
const STAGES = [
  'Rendimientos diarios',
  'ACF de los rendimientos',
  'ACF de los valores absolutos',
  'Histograma y colas',
];

/**
 * The stylized facts of daily returns, one per step: the series, a flat ACF
 * of the returns, a slowly decaying ACF of their absolute values and a
 * histogram with tails heavier than the normal of the same variance.
 */
export function StylizedFactsView({
  title,
  clustered: clustered0,
  seed: seed0,
}: {
  title: string;
  clustered: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'toggle',
      key: 'garch',
      label: 'Volatilidad agrupada (GARCH); si no, ruido normal',
      default: clustered0,
    },
  ];
  const parameters = useParameters(definitions);
  const clustered = Boolean(parameters.values.garch);
  const seed = useSeed(seed0);
  const r = useMemo(() => percentReturns(DAYS, SD, seed.seed, clustered), [seed.seed, clustered]);
  const sd = standardDeviation(r);
  const acfR = acf(r, LAGS).slice(1);
  const acfAbs = acf(
    r.map((v) => Math.abs(v)),
    LAGS,
  ).slice(1);
  const kurt = excessKurtosis(r) + 3;
  const extreme = r.filter((v) => Math.abs(v) > 4 * sd).length;
  const expected = DAYS * 2 * (1 - normal().cdf(4));
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${seed.seed}|${clustered}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const band = whiteNoiseBand(DAYS);
  const start = -8 * sd;
  const width = (16 * sd) / BINS;
  const tex =
    [
      `s = ${g(sd, 2)}\\,\\%,\\quad n = ${DAYS}`,
      `r_1 = ${g(acfR[0] ?? 0)}`,
      `r_1(|r_t|) = ${g(acfAbs[0] ?? 0)},\\quad r_{20}(|r_t|) = ${g(acfAbs[LAGS - 1] ?? 0)}`,
      `\\text{curtosis} = ${g(kurt, 2)},\\quad \\#\\{|r_t| > 4s\\} = ${extreme}\\ \\text{frente a}\\ ${g(expected, 2)}`,
    ][index] ?? '';
  const description =
    `${clustered ? 'Rendimientos GARCH' : 'Ruido normal independiente'} de ${DAYS} días con desviación ${g(sd, 2)} %. ` +
    `Autocorrelación en el rezago 1: ${g(acfR[0] ?? 0)} para los rendimientos y ${g(acfAbs[0] ?? 0)} para sus valores absolutos. ` +
    `Curtosis ${g(kurt, 2)}; ${extreme} días más allá de 4 desviaciones, contra ${g(expected, 2)} esperados con la normal.`;
  const reference = normal(0, sd);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'r₁ de los rendimientos',
          value: index >= 1 ? g(acfR[0] ?? 0) : 'en el paso 2',
          color: DATA_COLORS.primary,
        },
        {
          label: 'r₁ de los valores absolutos',
          value: index >= 2 ? g(acfAbs[0] ?? 0) : 'en el paso 3',
          color: DATA_COLORS.secondary,
        },
        { label: 'Curtosis', value: index >= 3 ? g(kurt, 2) : 'al terminar' },
        {
          label: 'Días más allá de 4 desviaciones',
          value: index >= 3 ? `${extreme} (normal: ${g(expected, 2)})` : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Rendimientos', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Normal de igual varianza', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones',
        columns: ['rezago', 'rendimientos', 'valores absolutos'],
        rows: acfR.map((v, k) => [k + 1, g(v), g(acfAbs[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Rendimientos diarios"
        series={[
          { points: r.map((v, t) => ({ x: t + 1, y: v })), color: DATA_COLORS.primary, width: 0.8 },
        ]}
        xDomain={[1, DAYS]}
        yDomain={[Math.min(...r) - 0.5, Math.max(...r) + 0.5]}
        xLabel="día t"
        yLabel="rendimiento (%)"
        aspect={0.24}
        minHeight={150}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>ACF de rₜ y de |rₜ|</p>
          <Correlogram
            values={index >= 1 ? acfR : []}
            band={band}
            label="ACF de los rendimientos"
            aspect={0.5}
            minHeight={140}
            domain={[-0.3, 0.5]}
          />
          <Correlogram
            values={index >= 2 ? acfAbs : []}
            band={band}
            label="ACF de los valores absolutos"
            color={DATA_COLORS.secondary}
            aspect={0.5}
            minHeight={140}
            domain={[-0.3, 0.5]}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Histograma de los rendimientos</p>
          <DensityHistogram
            start={start}
            width={width}
            densities={
              index >= 3 ? densities(r, start, width, BINS) : Array.from({ length: BINS }, () => 0)
            }
            curves={[{ f: (x) => reference.pdf(x), color: DATA_COLORS.tertiary }]}
            domain={[start, -start]}
            label="Histograma de los rendimientos con la normal"
            axisLabel="rendimiento (%)"
            minTop={0.45 / sd}
          />
          <p className={styles.caption}>
            Las barras más allá de ±4 desviaciones son las que la normal casi nunca produce.
          </p>
        </div>
      </div>
    </VizFrame>
  );
}
