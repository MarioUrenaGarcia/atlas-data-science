import { useMemo } from 'react';
import {
  linearPosterior,
  linearPredictive,
  logisticLaplace,
  logisticPredictive,
  type Gaussian2,
} from '../../../lib/bayes/regression.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { f2, f3 } from '../ConjugateLab/shared.ts';
import styles from './BayesRegressionLab.module.css';
import type { BayesRegressionConfig } from './schema.ts';

const SAMPLED_LINES = 12;
const Z95 = 1.959963984540054;
const ELLIPSE_POINTS = 90;
const LEVELS = [1, 2];
const PAD = 0.08;
const RATE = 2;

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Points of the ellipse (w - m)' C^-1 (w - m) = r^2 for a 2 x 2 covariance. */
function ellipse(g: Gaussian2, r: number): { x: number; y: number }[] {
  const [[a, b], [, d]] = g.cov;
  const tr = a + d;
  const disc = Math.sqrt(Math.max(0, (a - d) ** 2 / 4 + b * b));
  const l1 = tr / 2 + disc;
  const l2 = Math.max(0, tr / 2 - disc);
  const angle = Math.abs(b) < 1e-15 ? (a >= d ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  return Array.from({ length: ELLIPSE_POINTS + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / ELLIPSE_POINTS;
    const u = r * Math.sqrt(l1) * Math.cos(t);
    const v = r * Math.sqrt(l2) * Math.sin(t);
    return {
      x: g.mean[0] + u * Math.cos(angle) - v * Math.sin(angle),
      y: g.mean[1] + u * Math.sin(angle) + v * Math.cos(angle),
    };
  });
}

/** Draws from N(mean, cov) by the Cholesky factor of a 2 x 2 matrix. */
function sampleGaussian2(g: Gaussian2, random: Random, count: number): [number, number][] {
  const [[a, b], [, d]] = g.cov;
  const l11 = Math.sqrt(a);
  const l21 = b / l11;
  const l22 = Math.sqrt(Math.max(0, d - l21 * l21));
  return Array.from({ length: count }, () => {
    const z1 = random.normal();
    const z2 = random.normal();
    return [g.mean[0] + l11 * z1, g.mean[1] + l21 * z1 + l22 * z2];
  });
}

/**
 * Bayesian regression with an intercept and a slope, fitted as the points
 * arrive. Left: the data, the posterior mean curve, curves drawn from the
 * posterior and, in the linear case, the credible and predictive bands.
 * Right: the posterior of (intercept, slope) as ellipses of one and two
 * standard deviations, shrinking with each new point.
 */
export default function BayesRegressionLab({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as BayesRegressionConfig;
  const logistic = config.modo === 'logistica';
  const n = config.datos.length;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: RATE,
    labels: config.datos.map(([x, y], i) => `Punto ${i + 1}: (${f2(x)}, ${f2(y)})`),
    resetKey: `${JSON.stringify(config)}|${seed.seed}`,
  });
  const seen = config.datos.slice(0, k);
  const priorVar = config.escalaPrior ** 2;
  const sigma2 = (config.sigma ?? 1) ** 2;
  const post = useMemo<Gaussian2>(() => {
    const sx = config.datos.slice(0, k).map(([x]) => x);
    const sy = config.datos.slice(0, k).map(([, y]) => y);
    if (k === 0)
      return {
        mean: [0, 0],
        cov: [
          [priorVar, 0],
          [0, priorVar],
        ],
      };
    return logistic ? logisticLaplace(sx, sy, priorVar) : linearPosterior(sx, sy, sigma2, priorVar);
  }, [config.datos, k, logistic, priorVar, sigma2]);
  const draws = useMemo(() => {
    const random = new Random(seed.seed + k);
    return sampleGaussian2(post, random, SAMPLED_LINES);
  }, [post, seed.seed, k]);

  const allX = config.datos.map(([x]) => x);
  const allY = config.datos.map(([, y]) => y);
  const xPad = (Math.max(...allX) - Math.min(...allX)) * PAD;
  const xRange: [number, number] = [Math.min(...allX) - xPad, Math.max(...allX) + xPad];
  const yPad = (Math.max(...allY) - Math.min(...allY)) * PAD * 2;
  const yRange: [number, number] = logistic
    ? [-0.05, 1.05]
    : [Math.min(...allY) - yPad, Math.max(...allY) + yPad];

  // Parameter-space window: the final posterior with room to see the prior shrink into it.
  const finalPost = useMemo(() => {
    const fx = config.datos.map(([x]) => x);
    const fy = config.datos.map(([, y]) => y);
    return logistic ? logisticLaplace(fx, fy, priorVar) : linearPosterior(fx, fy, sigma2, priorVar);
  }, [config.datos, logistic, priorVar, sigma2]);
  const spanW0 = Math.max(
    Math.sqrt(finalPost.cov[0][0]) * 8,
    Math.abs(finalPost.mean[0]) * 0.6,
    1e-3,
  );
  const spanW1 = Math.max(
    Math.sqrt(finalPost.cov[1][1]) * 8,
    Math.abs(finalPost.mean[1]) * 0.6,
    1e-3,
  );
  const w0Range: [number, number] = [finalPost.mean[0] - spanW0, finalPost.mean[0] + spanW0];
  const w1Range: [number, number] = [finalPost.mean[1] - spanW1, finalPost.mean[1] + spanW1];

  const meanCurve = (x: number) =>
    logistic ? logisticPredictive(post, x) : post.mean[0] + post.mean[1] * x;
  const band = (x: number, kind: 'media' | 'prediccion', side: 1 | -1) => {
    const p = linearPredictive(post, x, kind === 'prediccion' ? sigma2 : 0);
    return p.mean + side * Z95 * Math.sqrt(p.variance);
  };
  const sd0 = Math.sqrt(post.cov[0][0]);
  const sd1 = Math.sqrt(post.cov[1][1]);
  const corr = post.cov[0][1] / (sd0 * sd1);
  const xMid = (xRange[0] + xRange[1]) / 2;
  const atMid = logistic ? logisticPredictive(post, xMid) : linearPredictive(post, xMid, sigma2);

  const description =
    `${k} puntos. Posterior de la ordenada w0: media ${f3(post.mean[0])}, desviación ${f3(sd0)}; ` +
    `de la pendiente w1: media ${f3(post.mean[1])}, desviación ${f3(sd1)}; correlación ${f2(corr)}. ` +
    (logistic
      ? `Probabilidad predictiva en x = ${f2(xMid)}: ${f3(atMid as number)}.`
      : `Predicción en x = ${f2(xMid)}: ${f2((atMid as { mean: number }).mean)} con desviación ${f2(Math.sqrt((atMid as { variance: number }).variance))}.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Puntos', value: String(k) },
        {
          label: 'Ordenada w0',
          value: `${f3(post.mean[0])} ± ${f3(sd0)}`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Pendiente w1',
          value: `${f3(post.mean[1])} ± ${f3(sd1)}`,
          color: DATA_COLORS.primary,
        },
        { label: 'Correlación posterior', value: f2(corr) },
        logistic
          ? {
              label: `P(y = 1) en x = ${f2(xMid)}`,
              value: f3(atMid as number),
              color: DATA_COLORS.secondary,
            }
          : {
              label: `Predicción en x = ${f2(xMid)}`,
              value: `${f2((atMid as { mean: number }).mean)} ± ${f2(Math.sqrt((atMid as { variance: number }).variance))}`,
              color: DATA_COLORS.secondary,
            },
      ]}
      legend={[
        { label: 'Datos observados', color: DATA_COLORS.text, shape: 'circle' },
        {
          label: logistic ? 'Probabilidad predictiva' : 'Recta con la media posterior',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        { label: 'Curvas extraídas de la posterior', color: DATA_COLORS.primary, shape: 'line' },
        ...(logistic
          ? []
          : [
              {
                label: 'Banda creíble al 95 % de la media',
                color: DATA_COLORS.secondary,
                shape: 'square' as const,
              },
              {
                label: 'Banda predictiva al 95 %',
                color: DATA_COLORS.neutral,
                shape: 'dashed' as const,
              },
            ]),
        {
          label: 'Posterior de (w0, w1): elipses de 1 y 2 desviaciones',
          color: DATA_COLORS.highlight,
          shape: 'ring',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Puntos usados hasta ahora',
        columns: [config.ejeX, config.ejeY],
        rows: seen.map(([x, y]) => [f2(x), logistic ? String(y) : f2(y)]),
      }}
    >
      <FormulaLine
        tex={
          logistic
            ? `P(y = 1 \\mid x) = \\sigma(w_0 + w_1 x),\\quad \\mathbf{w} \\mid y \\approx \\mathcal{N}\\big((${f2(post.mean[0])},\\ ${f2(post.mean[1])}),\\ \\boldsymbol{\\Sigma}\\big),\\quad n = ${k}`
            : `y = w_0 + w_1 x + \\varepsilon,\\ \\varepsilon \\sim \\mathcal{N}(0, ${f2(config.sigma ?? 1)}^2):\\quad \\mathbb{E}[\\mathbf{w} \\mid y] = (${f2(post.mean[0])},\\ ${f2(post.mean[1])}),\\ n = ${k}`
        }
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Datos y curvas posibles</figcaption>
          <FunctionPlot
            label={`Datos y ajuste. ${description}`}
            xDomain={xRange}
            yDomain={yRange}
            xLabel={config.ejeX}
            minHeight={230}
            maxHeight={320}
            curves={[
              ...draws.map(([w0, w1]) => ({
                f: (x: number) => (logistic ? sigmoid(w0 + w1 * x) : w0 + w1 * x),
                color: DATA_COLORS.primary,
                width: 1,
              })),
              ...(logistic || k === 0
                ? []
                : [
                    {
                      f: (x: number) => band(x, 'prediccion', 1),
                      color: DATA_COLORS.neutral,
                      dashed: true,
                      width: 1.5,
                    },
                    {
                      f: (x: number) => band(x, 'prediccion', -1),
                      color: DATA_COLORS.neutral,
                      dashed: true,
                      width: 1.5,
                    },
                  ]),
              { f: meanCurve, color: DATA_COLORS.secondary, width: 3 },
            ]}
            background={({ x, y }) =>
              logistic || k === 0 ? null : (
                <polygon
                  aria-hidden="true"
                  points={[
                    ...Array.from({ length: 61 }, (_, i) => {
                      const xv = xRange[0] + ((xRange[1] - xRange[0]) * i) / 60;
                      return `${x(xv)},${y(band(xv, 'media', 1))}`;
                    }),
                    ...Array.from({ length: 61 }, (_, i) => {
                      const xv = xRange[1] - ((xRange[1] - xRange[0]) * i) / 60;
                      return `${x(xv)},${y(band(xv, 'media', -1))}`;
                    }),
                  ].join(' ')}
                  fill={DATA_COLORS.secondary}
                  opacity={0.2}
                />
              )
            }
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                {seen.map(([px, py], i) => (
                  <circle
                    key={i}
                    cx={x(px)}
                    cy={y(py)}
                    r={i === k - 1 ? 6 : 4}
                    fill={i === k - 1 ? DATA_COLORS.highlight : DATA_COLORS.text}
                    opacity={0.85}
                  />
                ))}
              </g>
            )}
          </FunctionPlot>
        </figure>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>
            Posterior de la ordenada y la pendiente
          </figcaption>
          <FunctionPlot
            label={`Posterior de los coeficientes. ${description}`}
            xDomain={w0Range}
            yDomain={w1Range}
            xLabel="ordenada w0"
            minHeight={230}
            maxHeight={320}
            curves={[]}
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                {LEVELS.map((r) => (
                  <polygon
                    key={r}
                    points={ellipse(post, r)
                      .map((p) => `${x(p.x)},${y(p.y)}`)
                      .join(' ')}
                    fill={DATA_COLORS.highlight}
                    fillOpacity={r === 1 ? 0.25 : 0.1}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2}
                  />
                ))}
                {draws.map(([w0, w1], i) => (
                  <circle key={i} cx={x(w0)} cy={y(w1)} r={3} fill={DATA_COLORS.primary} />
                ))}
                <circle
                  cx={x(post.mean[0])}
                  cy={y(post.mean[1])}
                  r={5}
                  fill={DATA_COLORS.secondary}
                />
              </g>
            )}
          </FunctionPlot>
        </figure>
      </div>
      <p className={styles.caption}>
        Izquierda: datos (el último en ámbar) y curvas compatibles con ellos; cada curva azul
        delgada corresponde a un punto azul de la derecha. Derecha: eje horizontal, ordenada w0; eje
        vertical, pendiente w1. La posterior empieza como el prior y se encoge con cada punto.
      </p>
    </VizFrame>
  );
}
