import { useMemo } from 'react';
import { jeffreysScale } from '../../../lib/bayes/summaries.ts';
import { beta } from '../../../lib/distributions/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import svgStyles from '../../core/svg/svg.module.css';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { densityTop, f2, f3, stepRate } from '../ConjugateLab/shared.ts';
import styles from './ModelLab.module.css';
import type { ModelLabConfig } from './schema.ts';
import { track } from './shared.ts';

/** Bayes factors that mark Jeffreys' verbal categories, on the log10 scale. */
const BANDS = [
  { at: Math.log10(3), label: '3' },
  { at: 1, label: '10' },
  { at: Math.log10(30), label: '30' },
  { at: 2, label: '100' },
];

/**
 * The Bayes factor of a composite model (a beta prior on p) against a point
 * model, recomputed after each trial, drawn on the log10 scale with Jeffreys'
 * reference lines. Below, the Savage-Dickey reading: the factor equals the
 * ratio of prior to posterior density at the point value.
 */
export function FactorView({ title, config }: { title: string; config: ModelLabConfig }) {
  const n = config.datos.length;
  const history = useMemo(() => track(config), [config]);
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    labels: config.datos.map((y, i) => `Ensayo ${i + 1}: ${y === 1 ? 'éxito' : 'fracaso'}`),
    resetKey: JSON.stringify(config),
  });
  const [m1, m2] = config.modelos;
  // The factor is reported in favor of the second model (the composite one in the examples).
  const log10Bf = history.logEvidences.map((logs) => ((logs[1] ?? 0) - (logs[0] ?? 0)) / Math.LN10);
  const current = log10Bf[k] ?? 0;
  const factor = 10 ** current;
  const s = history.successes[k] ?? 0;
  const pointModel = config.modelos.find((m) => m.valor !== undefined);
  const betaModel = config.modelos.find((m) => m.valor === undefined);
  const prior = betaModel ? beta(betaModel.a ?? 1, betaModel.b ?? 1) : null;
  const post = betaModel ? beta((betaModel.a ?? 1) + s, (betaModel.b ?? 1) + k - s) : null;
  const yAbs = Math.max(2.2, ...log10Bf.map((v) => Math.abs(v))) * 1.1;
  const finalSuccesses = history.successes[n] ?? 0;
  const finalPost = betaModel
    ? beta((betaModel.a ?? 1) + finalSuccesses, (betaModel.b ?? 1) + n - finalSuccesses)
    : null;
  const densTop =
    prior && finalPost
      ? densityTop([(x) => finalPost.pdf(x), (x) => prior.pdf(x)], [0.01, 0.99])
      : 1;
  const series = (x: number) => {
    const i = Math.max(0, Math.min(k, Math.floor(x)));
    const j = Math.min(k, i + 1);
    const t = x - i;
    return (log10Bf[i] ?? 0) * (1 - t) + (log10Bf[j] ?? 0) * t;
  };
  const verdict =
    factor >= 1
      ? `a favor de ${m2?.nombre ?? ''}: ${jeffreysScale(factor)}`
      : `a favor de ${m1?.nombre ?? ''}: ${jeffreysScale(1 / factor)}`;

  const description =
    `${s} éxitos en ${k} ensayos. Factor de Bayes de ${m2?.nombre ?? ''} contra ${m1?.nombre ?? ''}: ${f3(factor)} (log10 = ${f2(current)}), evidencia ${verdict}.` +
    (prior && post && pointModel?.valor !== undefined
      ? ` Densidad en p = ${pointModel.valor}: a priori ${f3(prior.pdf(pointModel.valor))}, posterior ${f3(post.pdf(pointModel.valor))}.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Datos', value: `${s} de ${k}` },
        {
          label: `B = p(y | ${m2?.nombre ?? ''}) / p(y | ${m1?.nombre ?? ''})`,
          value: f3(factor),
          color: DATA_COLORS.primary,
        },
        { label: 'log10 B', value: f2(current) },
        { label: 'Escala de Jeffreys', value: verdict },
        ...(prior && post && pointModel?.valor !== undefined
          ? [
              {
                label: `Densidad en p = ${pointModel.valor}: prior / posterior`,
                value: `${f3(prior.pdf(pointModel.valor))} / ${f3(post.pdf(pointModel.valor))} = ${f3(prior.pdf(pointModel.valor) / post.pdf(pointModel.valor))}`,
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'log10 del factor de Bayes', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Umbrales de Jeffreys (3, 10, 30, 100)',
          color: DATA_COLORS.neutral,
          shape: 'dashed',
        },
        {
          label: `Prior de p bajo ${betaModel?.nombre ?? ''}`,
          color: DATA_COLORS.neutral,
          shape: 'dashed',
        },
        {
          label: `Posterior de p bajo ${betaModel?.nombre ?? ''}`,
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Factor de Bayes después de cada ensayo',
        columns: ['ensayos', 'éxitos', 'factor de Bayes', 'log10'],
        rows: log10Bf
          .map((v, i) => [String(i), String(history.successes[i] ?? 0), f3(10 ** v), f2(v)])
          .filter((_, i) => i % Math.max(1, Math.ceil(n / 20)) === 0 || i === n),
      }}
    >
      <FormulaLine
        tex={`B = \\frac{p(y \\mid M_2)}{p(y \\mid M_1)} = ${f3(factor)}\\quad (${s} \\text{ de } ${k}),\\quad \\log_{10} B = ${f2(current)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Factor de Bayes en escala log10</figcaption>
          <FunctionPlot
            label={`Trayectoria del factor de Bayes. ${description}`}
            xDomain={[0, n]}
            yDomain={[-yAbs, yAbs]}
            xLabel="ensayos observados"
            minHeight={210}
            maxHeight={300}
            curves={
              k > 0 ? [{ f: series, color: DATA_COLORS.primary, width: 3, from: 0, to: k }] : []
            }
          >
            {({ x, y, box }) => (
              <g aria-hidden="true">
                {BANDS.flatMap((band) => [band.at, -band.at]).map((v) => (
                  <line
                    key={v}
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(v)}
                    y2={y(v)}
                    stroke={DATA_COLORS.neutral}
                    strokeDasharray="4 4"
                    strokeWidth={1}
                  />
                ))}
                {BANDS.map((band) => (
                  <text
                    key={band.label}
                    x={box.inner.left + 4}
                    y={y(band.at) - 3}
                    className={svgStyles.label}
                    fill={DATA_COLORS.muted}
                  >
                    {`B = ${band.label}`}
                  </text>
                ))}
                <circle cx={x(k)} cy={y(current)} r={5} fill={DATA_COLORS.primary} />
              </g>
            )}
          </FunctionPlot>
        </figure>
        {prior && post && (
          <figure className={styles.panel}>
            <figcaption
              className={styles.panelTitle}
            >{`Prior y posterior de p bajo ${betaModel?.nombre ?? ''}`}</figcaption>
            <FunctionPlot
              label={`Prior y posterior de p. ${description}`}
              xDomain={[0, 1]}
              yDomain={[0, densTop]}
              xLabel="probabilidad p"
              minHeight={210}
              maxHeight={300}
              curves={[
                {
                  f: (x: number) => prior.pdf(x),
                  color: DATA_COLORS.neutral,
                  dashed: true,
                  width: 2,
                },
                { f: (x: number) => post.pdf(x), color: DATA_COLORS.secondary, width: 3 },
              ]}
            >
              {({ x, y }) =>
                pointModel?.valor !== undefined ? (
                  <g aria-hidden="true">
                    <line
                      x1={x(pointModel.valor)}
                      x2={x(pointModel.valor)}
                      y1={y(0)}
                      y2={y(Math.max(prior.pdf(pointModel.valor), post.pdf(pointModel.valor)))}
                      stroke={DATA_COLORS.highlight}
                      strokeWidth={2}
                    />
                    <circle
                      cx={x(pointModel.valor)}
                      cy={y(prior.pdf(pointModel.valor))}
                      r={4}
                      fill={DATA_COLORS.neutral}
                    />
                    <circle
                      cx={x(pointModel.valor)}
                      cy={y(post.pdf(pointModel.valor))}
                      r={5}
                      fill={DATA_COLORS.highlight}
                    />
                  </g>
                ) : null
              }
            </FunctionPlot>
          </figure>
        )}
      </div>
      <p className={styles.caption}>
        Izquierda: arriba de 0 los datos favorecen a {m2?.nombre}, abajo a {m1?.nombre}. Derecha:
        densidades de p (área 1); el cociente entre la altura del prior y la de la posterior en el
        valor puntual es el factor de Bayes.
      </p>
    </VizFrame>
  );
}
