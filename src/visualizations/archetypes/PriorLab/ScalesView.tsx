import { useMemo } from 'react';
import { betaOnLogit, jeffreysOnLogit } from '../../../lib/bayes/priors.ts';
import { beta } from '../../../lib/distributions/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import type { PlotCurve } from '../../core/svg/plotDomain.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { centralInterval, densityTop, f2, f3, fHyper, stepRate } from '../ConjugateLab/shared.ts';
import styles from './PriorLab.module.css';
import type { PriorLabConfig } from './schema.ts';

type ScalesConfig = Extract<PriorLabConfig, { modo: 'no-informativo' | 'jeffreys' }>;

const P_RANGE: [number, number] = [0, 1];
const THETA_RANGE: [number, number] = [-7, 7];
const DENSITY_CAP = 4;

interface PriorSpec {
  key: string;
  name: string;
  a: number;
  b: number;
  color: string;
}

const UNIFORM: PriorSpec = {
  key: 'u',
  name: 'Uniforme Beta(1, 1)',
  a: 1,
  b: 1,
  color: DATA_COLORS.primary,
};
const JEFFREYS: PriorSpec = {
  key: 'j',
  name: 'Jeffreys Beta(1/2, 1/2)',
  a: 0.5,
  b: 0.5,
  color: DATA_COLORS.tertiary,
};
const UNIFORM_ONLY = [UNIFORM];
const JEFFREYS_AND_UNIFORM = [JEFFREYS, UNIFORM];

/**
 * The same prior seen on two scales, the proportion p and the log-odds
 * theta = log(p / (1 - p)). A uniform prior on p is not uniform on theta;
 * Jeffreys' prior, built from the Fisher information, gives the same answer
 * whichever scale it is computed on.
 */
export function ScalesView({ title, config }: { title: string; config: ScalesConfig }) {
  const n = config.ensayos;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    resetKey: JSON.stringify(config),
  });
  const s = Math.round((k * config.exitos) / n);
  const priors = config.modo === 'jeffreys' ? JEFFREYS_AND_UNIFORM : UNIFORM_ONLY;

  const yTop = useMemo(() => {
    const finals = priors.map((p) => beta(p.a + config.exitos, p.b + n - config.exitos));
    return Math.min(
      DENSITY_CAP * 2,
      Math.max(
        DENSITY_CAP / 2,
        densityTop(
          finals.map((d) => (x: number) => d.pdf(x)),
          [0.01, 0.99],
        ),
      ),
    );
  }, [priors, config.exitos, n]);
  const thetaTop = useMemo(() => {
    const finals = priors.map((p) => betaOnLogit(p.a + config.exitos, p.b + n - config.exitos));
    return Math.max(0.35, densityTop(finals, THETA_RANGE));
  }, [priors, config.exitos, n]);

  const posts = priors.map((p) => ({ ...p, pa: p.a + s, pb: p.b + k - s }));
  const summaries = posts.map((p) => {
    const d = beta(p.pa, p.pb);
    return {
      ...p,
      mean: p.pa / (p.pa + p.pb),
      median: d.quantile(0.5),
      interval: centralInterval(d),
    };
  });

  const pCurves: PlotCurve[] = posts.flatMap((p) => {
    const prior = beta(p.a, p.b);
    const post = beta(p.pa, p.pb);
    return [
      { f: (x: number) => prior.pdf(x), color: p.color, dashed: true, width: 2 },
      { f: (x: number) => post.pdf(x), color: p.color, width: 3 },
    ];
  });
  const thetaCurves: PlotCurve[] = posts.flatMap((p) => [
    { f: betaOnLogit(p.a, p.b), color: p.color, dashed: true, width: 2 },
    { f: betaOnLogit(p.pa, p.pb), color: p.color, width: 3 },
  ]);
  if (config.modo === 'jeffreys') {
    thetaCurves.push({
      f: jeffreysOnLogit,
      color: DATA_COLORS.highlight,
      dashed: true,
      width: 1.5,
    });
  }

  const description =
    `Datos: ${s} éxitos en ${k} ensayos. ` +
    summaries
      .map(
        (p) =>
          `Con prior ${p.name}, posterior Beta(${fHyper(p.pa)}, ${fHyper(p.pb)}), media ${f3(p.mean)}, mediana ${f3(p.median)}, intervalo al 95 % de ${f3(p.interval[0])} a ${f3(p.interval[1])}.`,
      )
      .join(' ') +
    (config.modo === 'no-informativo'
      ? ' En la escala logit el prior uniforme se vuelve una campana logística centrada en 0.'
      : ' En la escala logit, el prior de Jeffreys transformado coincide con la raíz de la información de Fisher calculada directamente en esa escala.');

  const tex =
    config.modo === 'jeffreys'
      ? `p(p) \\propto \\sqrt{I(p)} = \\frac{1}{\\sqrt{p(1-p)}} \\;\\Rightarrow\\; p \\mid x \\sim \\operatorname{Beta}(${fHyper(0.5 + s)},\\ ${fHyper(0.5 + k - s)})`
      : `p \\sim \\operatorname{U}(0, 1) \\;\\Rightarrow\\; f_\\theta(\\theta) = \\frac{e^{\\theta}}{(1 + e^{\\theta})^2} \\;\\text{en } \\theta = \\log\\tfrac{p}{1-p};\\quad p \\mid x \\sim \\operatorname{Beta}(${1 + s},\\ ${1 + k - s})`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Datos', value: `${s} de ${k}` },
        ...summaries.flatMap((p) => [
          {
            label: `Posterior (${p.name})`,
            value: `Beta(${fHyper(p.pa)}, ${fHyper(p.pb)})`,
            color: p.color,
          },
          { label: 'Media y mediana', value: `${f3(p.mean)} y ${f3(p.median)}` },
          { label: 'Intervalo 95 %', value: `[${f3(p.interval[0])}, ${f3(p.interval[1])}]` },
        ]),
      ]}
      legend={[
        ...priors.map((p) => ({
          label: `Prior ${p.name}`,
          color: p.color,
          shape: 'dashed' as const,
        })),
        ...priors.map((p) => ({
          label: `Posterior con ${p.name}`,
          color: p.color,
          shape: 'line' as const,
        })),
        ...(config.modo === 'jeffreys'
          ? [
              {
                label: '√I(θ)/π calculada en la escala logit',
                color: DATA_COLORS.highlight,
                shape: 'dashed' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: 'Densidades a priori en las dos escalas',
        columns: [
          'p',
          'θ = log(p/(1-p))',
          ...priors.flatMap((p) => [`${p.name} en p`, `${p.name} en θ`]),
        ],
        rows: [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95].map((p) => {
          const theta = Math.log(p / (1 - p));
          return [
            f2(p),
            f2(theta),
            ...priors.flatMap((prior) => [
              f3(beta(prior.a, prior.b).pdf(p)),
              f3(betaOnLogit(prior.a, prior.b)(theta)),
            ]),
          ];
        }),
      }}
    >
      <FormulaLine tex={tex} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Escala de la proporción p</figcaption>
          <FunctionPlot
            label={`Escala p. ${description}`}
            xDomain={P_RANGE}
            yDomain={[0, yTop]}
            xLabel="proporción p"
            minHeight={210}
            maxHeight={300}
            curves={pCurves}
          />
        </figure>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Escala de los log-momios θ</figcaption>
          <FunctionPlot
            label={`Escala logit. ${description}`}
            xDomain={THETA_RANGE}
            yDomain={[0, thetaTop]}
            xLabel="log-momios θ"
            minHeight={210}
            maxHeight={300}
            curves={thetaCurves}
          />
        </figure>
      </div>
      <p className={styles.caption}>
        Densidad en cada escala; el área bajo cada curva vale 1. Discontinuas: priors; continuas:
        posteriores. Es la misma creencia dibujada sobre dos ejes distintos.
      </p>
    </VizFrame>
  );
}
