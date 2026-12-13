import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  acf,
  pacfFromAcf,
  theoreticalAcf,
  theoreticalPacf,
  whiteNoiseBand,
} from '../../../lib/timeseries/index.ts';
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
import { HIDDEN_MODELS, simulateModel } from './fitting.ts';

const LAGS = 20;
const STAGES = [
  'Serie del modelo oculto',
  'ACF y PACF muestrales',
  'Se revela el modelo y sus funciones teóricas',
];

/**
 * A series from a model chosen by the seed: the sample ACF and PACF appear
 * first, the reader proposes p and q with the controls, and the last step
 * reveals the model and overlays its theoretical functions.
 */
export function IdentificationView({
  title,
  model: model0,
  length,
  seed: seed0,
}: {
  title: string;
  model?: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'p',
      label: 'Orden AR propuesto',
      min: 0,
      max: 3,
      step: 1,
      default: 0,
      symbol: 'p',
    },
    {
      type: 'number',
      key: 'q',
      label: 'Orden MA propuesto',
      min: 0,
      max: 3,
      step: 1,
      default: 0,
      symbol: 'q',
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de la serie',
      min: 50,
      max: 1000,
      step: 50,
      default: length,
      symbol: 'n',
    },
  ];
  const parameters = useParameters(definitions);
  const p = Number(parameters.values.p);
  const q = Number(parameters.values.q);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const model = HIDDEN_MODELS[(model0 ?? seed.seed) % HIDDEN_MODELS.length] ?? HIDDEN_MODELS[0];
  const series = useMemo(
    () => (model ? simulateModel(model, n, seed.seed) : []),
    [model, n, seed.seed],
  );
  const sample = acf(series, LAGS);
  const sampleP = pacfFromAcf(sample, LAGS);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.5,
    resetKey: `${seed.seed}|${n}`,
  });
  const reveal = index >= 2;
  const theory = model && reveal ? theoreticalAcf(model.ar, model.ma, LAGS).slice(1) : undefined;
  const theoryP = model && reveal ? theoreticalPacf(model.ar, model.ma, LAGS) : undefined;
  const band = whiteNoiseBand(n);
  const correct = model ? p === model.ar.length && q === model.ma.length : false;
  const g = (v: number) => formatNumber(v, 3);
  const tex =
    reveal && model
      ? `\\text{Modelo: ARMA}(${model.ar.length}, ${model.ma.length});\\ \\text{propuesta: ARMA}(${p}, ${q})`
      : `\\text{Propuesta: ARMA}(${p}, ${q}),\\quad \\pm 1.96/\\sqrt{${n}} = \\pm ${g(band)}`;
  const description =
    reveal && model
      ? `El modelo oculto era ${model.name}; la propuesta ARMA(${p}, ${q}) ${correct ? 'coincide' : 'no coincide'} con sus órdenes.`
      : `Serie de ${n} datos de un modelo oculto. ACF muestral en el rezago 1: ${g(sample[1] ?? 0)}; PACF en el rezago 2: ${g(sampleP[1] ?? 0)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Etapa', value: STAGES[index] ?? '' },
        { label: 'Propuesta', value: `ARMA(${p}, ${q})`, color: DATA_COLORS.highlight },
        { label: 'Modelo oculto', value: reveal && model ? model.name : 'al terminar' },
        { label: 'Órdenes acertados', value: reveal ? (correct ? 'sí' : 'no') : 'al terminar' },
      ]}
      legend={[
        { label: 'Muestral', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Teórica del modelo oculto', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'ACF y PACF muestrales',
        columns: ['rezago', 'ACF', 'PACF'],
        rows: sample.slice(1).map((r, k) => [k + 1, g(r), g(sampleP[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie del modelo oculto"
        series={[
          { points: series.map((y, t) => ({ x: t + 1, y })), color: DATA_COLORS.primary, width: 1 },
        ]}
        xDomain={[1, n]}
        yDomain={[Math.min(...series) - 0.3, Math.max(...series) + 0.3]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.26}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>ACF</p>
          <Correlogram
            values={index >= 1 ? sample.slice(1) : []}
            theory={theory}
            band={band}
            label="ACF muestral"
            aspect={0.6}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>PACF</p>
          <Correlogram
            values={index >= 1 ? sampleP : []}
            theory={theoryP}
            band={band}
            label="PACF muestral"
            yLabel="autocorrelación parcial"
            aspect={0.6}
          />
        </div>
      </div>
    </VizFrame>
  );
}
