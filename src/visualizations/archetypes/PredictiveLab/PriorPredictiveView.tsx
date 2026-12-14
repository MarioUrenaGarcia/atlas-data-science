import { useMemo } from 'react';
import { grid, logitLogLikelihood, sigmoid, trapezoid } from '../../../lib/bayes/priors.ts';
import { logChoose } from '../../../lib/distributions/special.ts';
import { normal } from '../../../lib/distributions/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f2, f3 } from '../ConjugateLab/shared.ts';
import { CountChart } from './CountChart.tsx';
import styles from './PredictiveLab.module.css';
import type { PredictiveLabConfig } from './schema.ts';

type PriorConfig = Extract<PredictiveLabConfig, { modo: 'previa' }>;

const STEPS = 40;
const PER_STEP = 10;
const RATE = 4;
const THETA_SPAN = 8;
const GRID_SIZE = 1601;

/** Exact prior predictive of y successes in n trials when logit(p) ~ N(0, s^2), by quadrature. */
function priorPredictive(scale: number, n: number): number[] {
  const thetas = grid(-THETA_SPAN * scale, THETA_SPAN * scale, GRID_SIZE);
  const prior = normal(0, scale);
  const weights = thetas.map((t) => prior.pdf(t));
  return Array.from({ length: n + 1 }, (_, y) =>
    trapezoid(
      thetas,
      thetas.map(
        (t, i) => (weights[i] ?? 0) * Math.exp(logChoose(n, y) + logitLogLikelihood(t, y, n)),
      ),
    ),
  );
}

/**
 * Prior predictive check: simulate data sets from the prior alone. A normal
 * prior on the log-odds with a huge standard deviation, which looks vague,
 * predicts that almost every trial succeeds or almost every trial fails; a
 * moderate one predicts every count as plausible.
 */
export function PriorPredictiveView({
  title,
  config,
  conceptId,
}: {
  title: string;
  config: PriorConfig;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'escala',
        label: 'Desviación del prior en los log-momios',
        symbol: 's',
        min: 0.25,
        max: 20,
        step: 0.25,
        digits: 2,
        default: config.escala,
      },
    ],
    [config.escala],
  );
  const parameters = useParameters(definitions);
  const scale = (parameters.values.escala as number | undefined) ?? config.escala;
  const n = config.ensayos;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draws = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: STEPS * PER_STEP }, () => {
      const p = sigmoid(random.normal(0, scale));
      return { p, y: random.binomial(n, p) };
    });
  }, [scale, n, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: RATE,
    labels: Array.from({ length: STEPS + 1 }, (_, i) => `${i * PER_STEP} conjuntos simulados`),
    resetKey: `${n}|${scale}|${seed.seed}`,
  });
  const k = index * PER_STEP;
  const seen = draws.slice(0, k);
  const last = seen.at(-1) ?? null;
  const frequencies = Array.from({ length: n + 1 }, () => 0);
  for (const d of seen) frequencies[d.y] = (frequencies[d.y] ?? 0) + 1 / Math.max(1, k);
  const exact = useMemo(() => priorPredictive(scale, n), [scale, n]);
  const extremes = (exact[0] ?? 0) + (exact[n] ?? 0);
  const yMax = Math.min(1, Math.max(...exact, ...frequencies) * 1.15);

  const description =
    `Prior normal con desviación ${f2(scale)} en los log-momios; se simulan ${n} ensayos por conjunto. ` +
    `${k} conjuntos simulados` +
    (last ? `; el último usó p = ${f3(last.p)} y dio ${last.y} éxitos` : '') +
    `. Probabilidad previa de 0 o de ${n} éxitos: ${f3(extremes)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: { escala: scale } }}
      readouts={[
        { label: 'Conjuntos simulados', value: String(k) },
        { label: 'Último p', value: last ? f3(last.p) : 'sin datos', color: DATA_COLORS.highlight },
        { label: 'Últimos éxitos', value: last ? `${last.y} de ${n}` : 'sin datos' },
        {
          label: `P(0 o ${n} éxitos) a priori`,
          value: f3(extremes),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Frecuencia simulada de 0 o todos',
          value: k > 0 ? f3((frequencies[0] ?? 0) + (frequencies[n] ?? 0)) : 'sin datos',
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Frecuencia simulada', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Predictiva previa exacta', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Último conjunto simulado', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Predictiva previa del número de éxitos',
        columns: ['éxitos', 'probabilidad exacta', 'frecuencia simulada'],
        rows: exact.map((p, y) => [String(y), f3(p), f3(frequencies[y] ?? 0)]),
      }}
    >
      <FormulaLine
        tex={`\\theta \\sim \\mathcal{N}(0,\\ ${f2(scale)}^2),\\ p = \\sigma(\\theta),\\ y \\sim \\operatorname{Bin}(${n}, p)${last ? `\\qquad p = ${f3(last.p)} \\to y = ${last.y}` : ''}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <CountChart
        label={description}
        xLabel={`éxitos simulados en ${n} ensayos`}
        frequencies={frequencies}
        barColor={DATA_COLORS.primary}
        series={[{ key: 'previa', values: exact, color: DATA_COLORS.secondary }]}
        yMax={yMax}
        mark={last ? { at: last.y, color: DATA_COLORS.highlight } : null}
      />
      <p className={styles.caption}>
        Probabilidad de cada número de éxitos antes de ver datos. Barras: frecuencias de los
        conjuntos simulados; puntos: probabilidad exacta.
      </p>
    </VizFrame>
  );
}
