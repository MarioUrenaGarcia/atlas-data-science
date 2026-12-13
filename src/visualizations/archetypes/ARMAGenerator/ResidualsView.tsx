import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { acf, fitArma, ljungBox, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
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
import styles from './ARMAGenerator.module.css';
import { HIDDEN_MODELS, simulateModel } from './fitting.ts';

const LAGS = 20;
const LB_LAGS = 10;
const CHUNKS = 10;

/**
 * Residual diagnostics of an ARMA(p, q) fitted to a series of a known model:
 * the residuals appear in stretches, then their correlogram, their histogram
 * against the normal and the Ljung-Box test with p + q degrees of freedom
 * discounted.
 */
export function ResidualsView({
  title,
  model: model0,
  p: p0,
  q: q0,
  length,
  seed: seed0,
}: {
  title: string;
  model: number;
  p: number;
  q: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'modelo',
      label: 'Modelo que genera la serie',
      options: HIDDEN_MODELS.map((m, i) => ({ value: String(i), label: m.name })),
      default: String(model0),
    },
    {
      type: 'number',
      key: 'p',
      label: 'Orden AR ajustado',
      min: 0,
      max: 3,
      step: 1,
      default: p0,
      symbol: 'p',
    },
    {
      type: 'number',
      key: 'q',
      label: 'Orden MA ajustado',
      min: 0,
      max: 3,
      step: 1,
      default: q0,
      symbol: 'q',
    },
  ];
  const parameters = useParameters(definitions);
  const modelIndex = Number(parameters.values.modelo);
  const p = Number(parameters.values.p);
  const q = Number(parameters.values.q);
  const model = HIDDEN_MODELS[modelIndex] ?? HIDDEN_MODELS[0];
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (model ? simulateModel(model, length, seed.seed) : []),
    [model, length, seed.seed],
  );
  const fit = useMemo(() => fitArma(series, p, q), [series, p, q]);
  const residuals = fit?.residuals ?? [];
  const m = residuals.length;
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 2,
    labels: [
      ...Array.from(
        { length: CHUNKS + 1 },
        (_, k) => `Residuos hasta ${Math.round((k * m) / CHUNKS)}`,
      ),
      'Diagnóstico completo',
    ],
    rate: 3,
    resetKey: `${seed.seed}|${modelIndex}|${p}|${q}`,
  });
  const shown = residuals.slice(0, Math.min(m, Math.round((index * m) / CHUNKS)));
  const done = index >= CHUNKS + 1;
  const rho = acf(residuals, LAGS).slice(1);
  const lb = ljungBox(residuals, LB_LAGS, p + q);
  const sd = Math.sqrt(fit?.sigma2 ?? 1);
  const mean = residuals.reduce((a, b) => a + b, 0) / Math.max(1, m);
  const band = whiteNoiseBand(m);
  const width = sd / 2;
  const start = -4 * sd;
  const bins = 16;
  const counts = Array.from({ length: bins }, () => 0);
  for (const e of residuals) {
    const b = Math.floor((e - start) / width);
    if (b >= 0 && b < bins) counts[b] = (counts[b] ?? 0) + 1;
  }
  const g = (v: number) => formatNumber(v, 3);
  const verdict =
    lb.pValue < 0.05
      ? 'se rechaza que los residuos sean ruido blanco'
      : 'no se rechaza que sean ruido blanco';
  const tex = done
    ? `Q = ${g(lb.statistic)},\\quad \\chi^2_{${lb.df}},\\quad \\text{valor p} = ${g(lb.pValue)}`
    : `e_t = y_t - \\hat{y}_{t|t-1},\\quad \\text{ARMA}(${p}, ${q})`;
  const description =
    `Residuos de un ARMA(${p}, ${q}) ajustado a ${model?.name ?? ''}. Media ${g(mean)}, desviación ${g(sd)}. ` +
    (done
      ? `Ljung-Box con ${LB_LAGS} rezagos y ${lb.df} grados de libertad: Q = ${g(lb.statistic)}, valor p ${formatProbability(lb.pValue)}; ${verdict}.`
      : '');
  const reference = normal(0, sd);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Media de los residuos', value: g(mean) },
        { label: 'Desviación de los residuos', value: g(sd) },
        {
          label: 'Autocorrelación en el rezago 1',
          value: g(rho[0] ?? 0),
          color: DATA_COLORS.primary,
        },
        {
          label: `Ljung-Box (h = ${LB_LAGS}, ${lb.df} g. l.)`,
          value: done
            ? `Q = ${g(lb.statistic)}, p = ${formatProbability(lb.pValue)}`
            : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Residuos', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Normal con la misma desviación', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones de los residuos',
        columns: ['rezago', 'r_k'],
        rows: rho.map((r, k) => [k + 1, g(r)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Residuos en el tiempo"
        series={[
          {
            points: shown.map((e, t) => ({ x: t + 1, y: e })),
            color: DATA_COLORS.neutral,
            width: 1,
          },
        ]}
        xDomain={[1, Math.max(2, m)]}
        yDomain={[-4 * sd, 4 * sd]}
        xLabel="tiempo t"
        yLabel="residuo"
        aspect={0.24}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Correlograma de los residuos</p>
          <Correlogram
            values={done ? rho : []}
            band={band}
            label="Correlograma de los residuos"
            aspect={0.6}
            domain={[-0.5, 0.5]}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Histograma de los residuos</p>
          <DensityHistogram
            start={start}
            width={width}
            densities={done ? counts.map((c) => c / (m * width)) : counts.map(() => 0)}
            curves={[{ f: (x) => reference.pdf(x), color: DATA_COLORS.tertiary }]}
            domain={[start, -start]}
            label="Histograma de los residuos"
            axisLabel="residuo"
            minTop={0.45 / sd}
            minHeight={180}
          />
        </div>
      </div>
    </VizFrame>
  );
}
