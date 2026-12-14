import { useMemo } from 'react';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f2, f3, stepRate } from '../ConjugateLab/shared.ts';
import { CountChart } from '../PredictiveLab/CountChart.tsx';
import styles from './ModelLab.module.css';
import type { ModelLabConfig } from './schema.ts';
import { modelColor, modelPredictive, modelText, priorWeights, track } from './shared.ts';

const DEFAULT_FUTURE = 10;

/**
 * Comparing several models of the same data by their posterior
 * probabilities, which evolve as the trials arrive. In the averaging mode
 * the predictions of the models are mixed with those probabilities as
 * weights, and the mixture is compared with each model's own prediction.
 */
export function ComparisonView({ title, config }: { title: string; config: ModelLabConfig }) {
  const n = config.datos.length;
  const averaging = config.modo === 'promedio';
  const m = config.futuros ?? DEFAULT_FUTURE;
  const history = useMemo(() => track(config), [config]);
  const weights = useMemo(() => priorWeights(config), [config]);
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    labels: config.datos.map((y, i) => `Ensayo ${i + 1}: ${y === 1 ? 'éxito' : 'fracaso'}`),
    resetKey: JSON.stringify(config),
  });
  const s = history.successes[k] ?? 0;
  const probs = history.probabilities[k] ?? weights;
  const best = probs.indexOf(Math.max(...probs));
  const curve = (j: number) => (x: number) => {
    const i = Math.max(0, Math.min(k, Math.floor(x)));
    const t = x - i;
    const a = history.probabilities[i]?.[j] ?? 0;
    const b = history.probabilities[Math.min(k, i + 1)]?.[j] ?? a;
    return a * (1 - t) + b * t;
  };
  const predictions = config.modelos.map((model) => modelPredictive(model, s, k, m));
  const mixture = Array.from({ length: m + 1 }, (_, y) =>
    predictions.reduce((acc, pred, j) => acc + (probs[j] ?? 0) * (pred[y] ?? 0), 0),
  );
  const mixtureMean = mixture.reduce((acc, p, y) => acc + p * y, 0);
  const modelMeans = predictions.map((pred) => pred.reduce((acc, p, y) => acc + p * y, 0));

  const description =
    `${s} éxitos en ${k} ensayos. Probabilidades posteriores: ` +
    config.modelos.map((model, j) => `${model.nombre} ${f3(probs[j] ?? 0)}`).join(', ') +
    '.' +
    (averaging
      ? ` Predicción promediada para ${m} ensayos futuros: media ${f2(mixtureMean)} éxitos.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Datos', value: `${s} de ${k}` },
        ...config.modelos.map((model, j) => ({
          label: `P(${model.nombre} | datos)`,
          value: `${f3(probs[j] ?? 0)} (a priori ${f2(weights[j] ?? 0)})`,
          color: modelColor(j),
        })),
        ...(averaging
          ? [
              { label: `Media promediada de éxitos en ${m}`, value: f2(mixtureMean) },
              {
                label: `Media del modelo más probable (${config.modelos[best]?.nombre ?? ''})`,
                value: f2(modelMeans[best] ?? 0),
              },
            ]
          : []),
      ]}
      legend={[
        ...config.modelos.map((model, j) => ({
          label: modelText(model),
          color: modelColor(j),
          shape: 'line' as const,
        })),
        ...(averaging
          ? [
              {
                label: 'Predicción promediada',
                color: 'var(--color-text)',
                shape: 'square' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: 'Probabilidad posterior de cada modelo',
        columns: ['ensayos', 'éxitos', ...config.modelos.map((model) => model.nombre)],
        rows: history.probabilities
          .map((row, i) => [String(i), String(history.successes[i] ?? 0), ...row.map((p) => f3(p))])
          .filter((_, i) => i % Math.max(1, Math.ceil(n / 20)) === 0 || i === n),
      }}
    >
      <FormulaLine
        tex={`P(M_j \\mid y) = \\frac{p(y \\mid M_j)\\,P(M_j)}{\\sum_i p(y \\mid M_i)\\,P(M_i)}:\\ ${config.modelos.map((_, j) => `${f3(probs[j] ?? 0)}`).join(',\\ ')}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>
            Probabilidad posterior de cada modelo
          </figcaption>
          <FunctionPlot
            label={`Probabilidades de los modelos. ${description}`}
            xDomain={[0, n]}
            yDomain={[0, 1]}
            xLabel="ensayos observados"
            minHeight={210}
            maxHeight={300}
            curves={
              k > 0
                ? config.modelos.map((_, j) => ({
                    f: curve(j),
                    color: modelColor(j),
                    width: 3,
                    from: 0,
                    to: k,
                  }))
                : []
            }
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                {config.modelos.map((model, j) => (
                  <circle
                    key={model.nombre}
                    cx={x(k)}
                    cy={y(probs[j] ?? 0)}
                    r={5}
                    fill={modelColor(j)}
                  />
                ))}
              </g>
            )}
          </FunctionPlot>
        </figure>
        {averaging && (
          <figure className={styles.panel}>
            <figcaption
              className={styles.panelTitle}
            >{`Predicción de éxitos en ${m} ensayos futuros`}</figcaption>
            <CountChart
              label={`Predicciones. ${description}`}
              xLabel={`éxitos en ${m} ensayos futuros`}
              frequencies={mixture}
              barColor="var(--color-text)"
              series={predictions.map((pred, j) => ({
                key: config.modelos[j]?.nombre ?? String(j),
                values: pred,
                color: modelColor(j),
                hollow: true,
              }))}
              yMax={Math.max(...mixture, ...predictions.flat()) * 1.15}
            />
          </figure>
        )}
      </div>
      <p className={styles.caption}>
        {averaging
          ? 'Izquierda: probabilidad posterior de cada modelo. Derecha: barras grises, predicción promediada con esos pesos; puntos huecos, predicción de cada modelo.'
          : 'Probabilidad posterior de cada modelo después de cada ensayo; las curvas suman 1 en todo momento.'}
      </p>
    </VizFrame>
  );
}
