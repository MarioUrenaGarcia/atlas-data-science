import { useMemo } from 'react';
import {
  nigDensity,
  nigMean,
  nigPosterior,
  nigVariance,
  type NormalInverseGamma,
} from '../../../lib/bayes/conjugate.ts';
import { studentT } from '../../../lib/distributions/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Scene, sceneFont, WeighScale } from '../../core/illustrations/index.ts';
import { SurfacePlot3D, type AxisDef } from '../../core/three/index.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ConjugateLab.module.css';
import type { ConjugateLabConfig } from './schema.ts';
import { centralInterval, f1, f2, f3, fHyper, stepRate } from './shared.ts';

type NigConfig = Extract<ConjugateLabConfig, { modo: 'normal-gamma-inversa' }>;

const WIDTH = 640;
const HEIGHT = 96;
const FLOOR = 76;
const VISIBLE = 8;
const SLOT = 72;
const FIRST_X = 60;
/** Half width of the mu axis in prior scale units of the Student t marginal. */
const MU_SPAN = 4;
/** Upper quantile of the prior variance shown on the sigma2 axis. */
const SIGMA_QUANTILE = 0.9;
const HEADROOM = 1.15;
const PROBE = 60;
const LEVEL_FRACTIONS = [0.1, 0.3, 0.6, 0.9];

function stateAfter(config: NigConfig, k: number): NormalInverseGamma {
  return nigPosterior(
    { mu: config.mu0, kappa: config.kappa0, alpha: config.alpha0, beta: config.beta0 },
    config.datos.slice(0, k),
  );
}

function peak(s: NormalInverseGamma, x: AxisDef, y: AxisDef): number {
  let top = 0;
  for (let j = 1; j <= PROBE; j += 1) {
    for (let i = 0; i <= PROBE; i += 1) {
      const mu = x.min + ((x.max - x.min) * i) / PROBE;
      const s2 = y.min + ((y.max - y.min) * j) / PROBE;
      top = Math.max(top, nigDensity(s, mu, s2));
    }
  }
  return top;
}

/**
 * Joint posterior of the mean and the variance of normal data under a
 * normal-inverse-gamma prior, as a 3D surface that narrows as the weighings
 * arrive, with the hyperparameter update and both marginal summaries.
 */
export function NigView({ title, config }: { title: string; config: NigConfig }) {
  const n = config.datos.length;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    labels: config.datos.map((w, i) => `Medición ${i + 1}: ${f1(w)} ${config.unidad}`),
    resetKey: JSON.stringify(config),
  });

  const prior = useMemo(() => stateAfter(config, 0), [config]);
  const final = useMemo(() => stateAfter(config, n), [config, n]);
  const axes = useMemo(() => {
    const t = nigMean(prior);
    const x: AxisDef = {
      name: `media μ (${config.unidad})`,
      min: t.location - MU_SPAN * t.scale,
      max: t.location + MU_SPAN * t.scale,
    };
    const y: AxisDef = {
      name: `varianza σ² (${config.unidad}²)`,
      min: 0,
      max: Math.max(nigVariance(prior).quantile(SIGMA_QUANTILE), nigVariance(final).quantile(0.99)),
    };
    const z: AxisDef = { name: 'densidad conjunta', min: 0, max: peak(final, x, y) * HEADROOM };
    return { x, y, z };
  }, [config.unidad, prior, final]);

  const post = stateAfter(config, k);
  const f = useMemo(() => (mu: number, s2: number) => nigDensity(post, mu, s2), [post]);
  const top = peak(post, axes.x, axes.y);
  const levels = useMemo(() => LEVEL_FRACTIONS.map((p) => p * top), [top]);

  const marginalMu = nigMean(post);
  const tq = studentT(marginalMu.degrees).quantile(0.975);
  const muInterval: [number, number] = [
    post.mu - tq * marginalMu.scale,
    post.mu + tq * marginalMu.scale,
  ];
  const variance = nigVariance(post);
  const varInterval = centralInterval(variance);
  const expectedVariance = post.alpha > 1 ? post.beta / (post.alpha - 1) : Infinity;
  const latest = k > 0 ? config.datos[k - 1] : undefined;

  const postText = `NIG(${f2(post.mu)}, ${fHyper(post.kappa)}, ${fHyper(post.alpha)}, ${f2(post.beta)})`;
  const description =
    `Posterior conjunta ${postText} después de ${k} mediciones. Media posterior de μ ${f2(post.mu)} ${config.unidad}` +
    ` con intervalo al 95 % de ${f2(muInterval[0])} a ${f2(muInterval[1])}; media posterior de σ² ` +
    `${f2(expectedVariance)} con intervalo de ${f2(varInterval[0])} a ${f2(varInterval[1])}.`;

  const first = Math.max(0, k - VISIBLE);
  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      readouts={[
        { label: 'Mediciones', value: String(k) },
        { label: 'Posterior', value: postText, color: DATA_COLORS.primary },
        {
          label: 'μ: media e intervalo 95 %',
          value: `${f2(post.mu)} [${f2(muInterval[0])}, ${f2(muInterval[1])}]`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'σ²: media e intervalo 95 %',
          value: `${f2(expectedVariance)} [${f2(varInterval[0])}, ${f2(varInterval[1])}]`,
        },
        { label: 'Grados de libertad de la t de μ', value: fHyper(marginalMu.degrees) },
      ]}
      legend={[
        { label: 'Densidad posterior conjunta de (μ, σ²)', color: DATA_COLORS.primary },
        { label: 'Curvas de nivel', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Punto (media de μ, media de σ²)', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Hiperparámetros después de cada medición',
        columns: ['mediciones', 'μₙ', 'κₙ', 'αₙ', 'βₙ'],
        rows: Array.from({ length: n + 1 }, (_, step) => {
          const s = stateAfter(config, step);
          return [String(step), f2(s.mu), fHyper(s.kappa), fHyper(s.alpha), f2(s.beta)];
        }),
      }}
    >
      <FormulaLine
        tex={`\\kappa_n = ${fHyper(post.kappa)},\\ \\mu_n = ${f2(post.mu)},\\ \\alpha_n = ${fHyper(post.alpha)},\\ \\beta_n = ${f2(post.beta)} \\;\\Rightarrow\\; \\mathbb{E}[\\sigma^2 \\mid x] = \\tfrac{\\beta_n}{\\alpha_n - 1} = ${f2(expectedVariance)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <Scene
        width={WIDTH}
        height={HEIGHT}
        floor={FLOOR}
        label={
          latest === undefined ? 'Sin mediciones' : `Medición ${k}: ${f1(latest)} ${config.unidad}`
        }
      >
        <text
          x={WIDTH / 2}
          y={20}
          textAnchor="middle"
          style={{ fontSize: sceneFont(13) }}
          fontWeight={600}
          fill="var(--color-text)"
        >
          {latest === undefined
            ? 'Antes de pesar: solo el prior'
            : `Medición ${k}: ${f1(latest)} ${config.unidad}`}
        </text>
        {config.datos.slice(first, k).map((w, i) => (
          <WeighScale
            key={first + i}
            x={FIRST_X + i * SLOT}
            y={FLOOR}
            reading={f1(w)}
            tone={first + i === k - 1 ? 1 : 'neutral'}
            highlighted={first + i === k - 1}
            animate
            title={`Medición ${first + i + 1}: ${f1(w)} ${config.unidad}`}
          />
        ))}
      </Scene>
      <SurfacePlot3D
        label={description}
        f={f}
        x={axes.x}
        y={axes.y}
        z={axes.z}
        levels={levels}
        point={{
          x: post.mu,
          y: Math.min(expectedVariance, axes.y.max),
          label: `μ = ${f2(post.mu)}, σ² = ${f2(expectedVariance)}`,
          tone: 'highlight',
        }}
        describe={(mu, s2, z) => [
          `μ = ${f2(mu)} ${config.unidad}`,
          `σ² = ${f2(s2)}`,
          `densidad = ${f3(z)}`,
        ]}
      />
      <p className={styles.caption}>
        Altura: densidad posterior conjunta de la media y la varianza; el volumen bajo la superficie
        vale 1. Con cada medición la montaña se angosta y se acerca al punto que describen los
        datos.
      </p>
    </VizFrame>
  );
}
