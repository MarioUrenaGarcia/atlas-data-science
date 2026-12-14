import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f2, f3, fHyper } from '../ConjugateLab/shared.ts';
import { CountChart } from './CountChart.tsx';
import styles from './PredictiveLab.module.css';
import type { PredictiveLabConfig } from './schema.ts';

type CheckConfig = Extract<PredictiveLabConfig, { modo: 'chequeo' }>;
type Statistic = CheckConfig['estadistico'];

const STEPS = 40;
const PER_STEP = 10;
const RATE = 4;

const NAMES: Record<Statistic, string> = {
  ceros: 'número de ceros',
  maximo: 'conteo máximo',
  varianza: 'varianza / media',
};

function statistic(kind: Statistic, ys: readonly number[]): number {
  switch (kind) {
    case 'ceros':
      return ys.filter((y) => y === 0).length;
    case 'maximo':
      return Math.max(...ys);
    case 'varianza': {
      const mean = ys.reduce((s, y) => s + y, 0) / ys.length;
      const variance = ys.reduce((s, y) => s + (y - mean) ** 2, 0) / (ys.length - 1);
      return mean > 0 ? variance / mean : 0;
    }
  }
}

function frequenciesOf(values: readonly number[], top: number): number[] {
  const counts = Array.from({ length: top + 1 }, () => 0);
  for (const v of values) {
    const k = Math.min(top, Math.round(v));
    counts[k] = (counts[k] ?? 0) + 1 / Math.max(1, values.length);
  }
  return counts;
}

/**
 * Posterior predictive check of a Poisson model: replicated data sets are
 * drawn from the posterior predictive and a statistic is compared with its
 * observed value. If the observed value sits in a tail of the replicated
 * ones, the model misses that feature of the data.
 */
export function CheckView({
  title,
  config,
  conceptId,
}: {
  title: string;
  config: CheckConfig;
  conceptId: string;
}) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const n = config.datos.length;
  const total = config.datos.reduce((s, y) => s + y, 0);
  const shape = config.alpha + total;
  const rate = config.beta + n;
  const observed = statistic(config.estadistico, config.datos);
  const replicates = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: STEPS * PER_STEP }, () => {
      const lambda = random.gamma(shape, rate);
      const ys = Array.from({ length: n }, () => random.poisson(lambda));
      return { lambda, ys, t: statistic(config.estadistico, ys) };
    });
  }, [seed.seed, shape, rate, n, config.estadistico]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: RATE,
    labels: Array.from({ length: STEPS + 1 }, (_, i) => `${i * PER_STEP} réplicas`),
    resetKey: `${JSON.stringify(config)}|${seed.seed}`,
  });
  const k = index * PER_STEP;
  const seen = replicates.slice(0, k);
  const last = seen.at(-1) ?? null;
  const exceed = seen.filter((r) => r.t >= observed).length;
  const pValue = k > 0 ? exceed / k : null;

  const countTop = Math.max(...config.datos, ...(last ? last.ys : [0]));
  const observedFreq = frequenciesOf(config.datos, countTop);
  const replicateFreq = last ? frequenciesOf(last.ys, countTop) : observedFreq.map(() => 0);
  const continuous = config.estadistico === 'varianza';
  // The ratio is continuous; it is shown in bins of width 0.25 on the same integer axis.
  const STAT_BIN = continuous ? 0.25 : 1;
  const statValues = seen.map((r) => r.t / STAT_BIN);
  const statTop = Math.ceil(Math.max(observed / STAT_BIN, ...statValues, 1)) + 1;
  const statFreq = frequenciesOf(statValues, statTop);

  const description =
    `Modelo de Poisson con prior Gamma(${fHyper(config.alpha)}, ${fHyper(config.beta)}); posterior Gamma(${fHyper(shape)}, ${fHyper(rate)}). ` +
    `Estadístico: ${NAMES[config.estadistico]}, observado ${continuous ? f2(observed) : observed}. ` +
    `${k} réplicas` +
    (pValue !== null
      ? `; en ${exceed} el estadístico iguala o supera al observado: valor p predictivo ${f3(pValue)}.`
      : '.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Posterior de λ', value: `Gamma(${fHyper(shape)}, ${fHyper(rate)})` },
        {
          label: `${NAMES[config.estadistico]} observado`,
          value: continuous ? f2(observed) : String(observed),
          color: DATA_COLORS.negative,
        },
        { label: 'Réplicas', value: String(k) },
        {
          label: `${NAMES[config.estadistico]} en la última réplica`,
          value: last ? (continuous ? f2(last.t) : String(last.t)) : 'sin datos',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Valor p predictivo P(T(ỹ) ≥ T(y))',
          value: pValue === null ? 'sin datos' : f3(pValue),
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Datos observados', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Última réplica', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Estadístico en las réplicas', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Estadístico observado', color: DATA_COLORS.negative, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Datos observados y última réplica',
        columns: ['observación', 'dato observado', 'réplica'],
        rows: config.datos.map((y, i) => [
          String(i + 1),
          String(y),
          last ? String(last.ys[i] ?? 0) : '',
        ]),
      }}
    >
      <FormulaLine
        tex={`p_{B} = P\\big(T(\\tilde{y}) \\ge T(y) \\mid y\\big) \\approx \\tfrac{${exceed}}{${Math.max(1, k)}}${pValue === null ? '' : ` = ${f3(pValue)}`},\\quad T = \\text{${NAMES[config.estadistico]}}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Datos observados y una réplica</figcaption>
          <CountChart
            label={`Datos y réplica. ${description}`}
            xLabel="conteo por día"
            frequencies={observedFreq}
            barColor={DATA_COLORS.secondary}
            series={[{ key: 'replica', values: replicateFreq, color: DATA_COLORS.highlight }]}
            yMax={Math.max(...observedFreq, ...replicateFreq) * 1.15}
          />
        </figure>
        <figure className={styles.panel}>
          <figcaption
            className={styles.panelTitle}
          >{`Distribución de ${NAMES[config.estadistico]}`}</figcaption>
          <CountChart
            label={`Estadístico. ${description}`}
            xLabel={
              continuous
                ? `${NAMES[config.estadistico]} (cada barra mide 0.25)`
                : NAMES[config.estadistico]
            }
            frequencies={statFreq}
            barColor={DATA_COLORS.primary}
            series={[]}
            yMax={Math.max(0.1, ...statFreq) * 1.15}
            mark={{ at: observed / STAT_BIN, color: DATA_COLORS.negative }}
          />
        </figure>
      </div>
      <p className={styles.caption}>
        Izquierda: fracción de días con cada conteo, observada (barras) y en la última réplica
        (puntos). Derecha: fracción de réplicas con cada valor del estadístico; la línea vertical es el
        valor observado.
      </p>
    </VizFrame>
  );
}
