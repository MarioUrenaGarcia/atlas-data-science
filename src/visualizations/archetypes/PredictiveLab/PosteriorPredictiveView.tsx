import { useMemo } from 'react';
import { betaBinomialPredictive } from '../../../lib/bayes/conjugate.ts';
import { beta, binomial } from '../../../lib/distributions/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { densityTop, f2, f3, fHyper } from '../ConjugateLab/shared.ts';
import { CountChart } from './CountChart.tsx';
import styles from './PredictiveLab.module.css';
import type { PredictiveLabConfig } from './schema.ts';

type PosteriorConfig = Extract<PredictiveLabConfig, { modo: 'posterior' }>;

const STEPS = 40;
const PER_STEP = 10;
const RATE = 4;

/**
 * Posterior predictive by two-stage simulation: draw p from the posterior,
 * then the number of successes in the next m trials with that p. The
 * histogram approaches the beta-binomial predictive, which is wider than the
 * binomial obtained by plugging in the posterior mean.
 */
export function PosteriorPredictiveView({
  title,
  config,
  conceptId,
}: {
  title: string;
  config: PosteriorConfig;
  conceptId: string;
}) {
  const m = config.futuros;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draws = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: STEPS * PER_STEP }, () => {
      const p = random.beta(config.a, config.b);
      return { p, y: random.binomial(m, p) };
    });
  }, [config.a, config.b, m, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: RATE,
    labels: Array.from({ length: STEPS + 1 }, (_, i) => `${i * PER_STEP} simulaciones`),
    resetKey: `${JSON.stringify(config)}|${seed.seed}`,
  });
  const k = index * PER_STEP;
  const seen = draws.slice(0, k);
  const last = seen.at(-1) ?? null;
  const frequencies = Array.from({ length: m + 1 }, () => 0);
  for (const d of seen) frequencies[d.y] = (frequencies[d.y] ?? 0) + 1 / Math.max(1, k);

  const post = useMemo(() => beta(config.a, config.b), [config.a, config.b]);
  const mean = config.a / (config.a + config.b);
  const exact = useMemo(
    () => Array.from({ length: m + 1 }, (_, y) => betaBinomialPredictive(config, m, y)),
    [config, m],
  );
  const plugin = useMemo(() => {
    const b = binomial(m, mean);
    return Array.from({ length: m + 1 }, (_, y) => b.pmf(y));
  }, [m, mean]);
  const predMean = m * mean;
  const predVar =
    (m * config.a * config.b * (config.a + config.b + m)) /
    ((config.a + config.b) ** 2 * (config.a + config.b + 1));
  const pluginVar = m * mean * (1 - mean);
  const simMean = k > 0 ? seen.reduce((s, d) => s + d.y, 0) / k : null;
  const yMax = Math.max(...exact, ...plugin, ...frequencies) * 1.15;
  const densTop = densityTop([(x) => post.pdf(x)], [0.002, 0.998]);

  const description =
    `Posterior Beta(${fHyper(config.a)}, ${fHyper(config.b)}); se predicen los éxitos en ${m} ensayos futuros. ` +
    `${k} simulaciones` +
    (last ? `; la última usó p = ${f3(last.p)} y dio ${last.y} éxitos` : '') +
    `. Predictiva beta-binomial: media ${f2(predMean)} y desviación ${f2(Math.sqrt(predVar))}; ` +
    `binomial con p fija en ${f3(mean)}: desviación ${f2(Math.sqrt(pluginVar))}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Simulaciones', value: String(k) },
        {
          label: 'Último p extraído',
          value: last ? f3(last.p) : 'sin datos',
          color: DATA_COLORS.highlight,
        },
        { label: 'Últimos éxitos simulados', value: last ? String(last.y) : 'sin datos' },
        {
          label: 'Media predictiva',
          value: `${f2(predMean)} (simulada ${simMean === null ? 'sin datos' : f2(simMean)})`,
        },
        {
          label: 'Desviación predictiva',
          value: f2(Math.sqrt(predVar)),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Desviación con p fija',
          value: f2(Math.sqrt(pluginVar)),
          color: DATA_COLORS.neutral,
        },
      ]}
      legend={[
        { label: 'Frecuencia simulada', color: DATA_COLORS.primary, shape: 'square' },
        {
          label: 'Predictiva posterior (beta-binomial)',
          color: DATA_COLORS.secondary,
          shape: 'circle',
        },
        { label: `Binomial con p = ${f3(mean)} fija`, color: DATA_COLORS.neutral, shape: 'ring' },
        {
          label: 'p extraído en la última simulación',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Probabilidades del número de éxitos futuros',
        columns: ['éxitos', 'predictiva posterior', 'binomial con p fija', 'frecuencia simulada'],
        rows: exact.map((p, y) => [String(y), f3(p), f3(plugin[y] ?? 0), f3(frequencies[y] ?? 0)]),
      }}
    >
      <FormulaLine
        tex={`p(\\tilde{y} \\mid x) = \\int_0^1 \\tbinom{${m}}{\\tilde{y}} p^{\\tilde{y}}(1-p)^{${m} - \\tilde{y}}\\, \\operatorname{Beta}(p;\\ ${fHyper(config.a)},\\ ${fHyper(config.b)})\\,dp${last ? `\\qquad p = ${f3(last.p)} \\to \\tilde{y} = ${last.y}` : ''}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>1. Se extrae p de la posterior</figcaption>
          <FunctionPlot
            label={`Posterior de p. ${description}`}
            xDomain={[0, 1]}
            yDomain={[0, densTop]}
            xLabel="probabilidad de éxito p"
            minHeight={200}
            maxHeight={300}
            curves={[{ f: (x: number) => post.pdf(x), color: DATA_COLORS.secondary, width: 3 }]}
          >
            {({ x, y }) =>
              last ? (
                <line
                  aria-hidden="true"
                  x1={x(last.p)}
                  x2={x(last.p)}
                  y1={y(0)}
                  y2={y(post.pdf(last.p))}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={3}
                />
              ) : null
            }
          </FunctionPlot>
        </figure>
        <figure className={styles.panel}>
          <figcaption
            className={styles.panelTitle}
          >{`2. Se simulan ${m} ensayos con ese p`}</figcaption>
          <CountChart
            label={`Predictiva. ${description}`}
            xLabel={`éxitos en ${m} ensayos futuros`}
            frequencies={frequencies}
            barColor={DATA_COLORS.primary}
            series={[
              { key: 'exacta', values: exact, color: DATA_COLORS.secondary },
              { key: 'fija', values: plugin, color: DATA_COLORS.neutral, hollow: true },
            ]}
            yMax={yMax}
            mark={last ? { at: last.y, color: DATA_COLORS.highlight } : null}
          />
        </figure>
      </div>
      <p className={styles.caption}>
        Izquierda: densidad posterior de p (área 1). Derecha: probabilidad de cada número de éxitos;
        las barras son frecuencias simuladas y los puntos, probabilidades exactas.
      </p>
    </VizFrame>
  );
}
