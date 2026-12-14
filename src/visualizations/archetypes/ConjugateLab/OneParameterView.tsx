import { useMemo } from 'react';
import { beta, gamma, normal } from '../../../lib/distributions/index.ts';
import type { ContinuousDistribution } from '../../../lib/distributions/types.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ConjugateLab.module.css';
import type { ConjugateLabConfig } from './schema.ts';
import {
  areaPoints,
  centralInterval,
  densityTop,
  f1,
  f2,
  f3,
  fHyper,
  sharedRange,
  stepRate,
} from './shared.ts';
import { StoryScene, type StoryKind } from './StoryScene.tsx';

type OneParameterConfig = Extract<ConjugateLabConfig, { modo: StoryKind }>;

interface Posterior {
  /** Distribution of the parameter after the observations seen. */
  dist: ContinuousDistribution;
  /** Normalized likelihood of the observations seen, or null before any data. */
  likelihood: ContinuousDistribution | null;
  /** Hyperparameters in TeX and in plain text. */
  tex: string;
  text: string;
  /** Weight of the data in the posterior mean. */
  dataWeight: number;
  /** Estimate from the data alone. */
  dataEstimate: number | null;
}

/** Posterior and normalized likelihood after the first k observations. */
function posteriorAfter(config: OneParameterConfig, k: number): Posterior {
  const seen = config.datos.slice(0, k);
  const total = seen.reduce((s, x) => s + x, 0);
  switch (config.modo) {
    case 'beta-binomial': {
      const a = config.a + total;
      const b = config.b + k - total;
      return {
        dist: beta(a, b),
        likelihood: k > 0 ? beta(total + 1, k - total + 1) : null,
        tex: `\\operatorname{Beta}(${fHyper(a)},\\ ${fHyper(b)})`,
        text: `Beta(${fHyper(a)}, ${fHyper(b)})`,
        dataWeight: k / (config.a + config.b + k),
        dataEstimate: k > 0 ? total / k : null,
      };
    }
    case 'normal-normal': {
      const precision = 1 / config.tau0 ** 2 + k / config.sigma ** 2;
      const mean = (config.mu0 / config.tau0 ** 2 + total / config.sigma ** 2) / precision;
      const sd = Math.sqrt(1 / precision);
      return {
        dist: normal(mean, sd),
        likelihood: k > 0 ? normal(total / k, config.sigma / Math.sqrt(k)) : null,
        tex: `\\mathcal{N}(${f3(mean)},\\ ${f3(sd)}^2)`,
        text: `N(${f3(mean)}, ${f3(sd)}²)`,
        dataWeight: k / config.sigma ** 2 / precision,
        dataEstimate: k > 0 ? total / k : null,
      };
    }
    case 'gamma-poisson': {
      const shape = config.alpha + total;
      const rate = config.beta + k;
      return {
        dist: gamma(shape, rate),
        likelihood: k > 0 ? gamma(total + 1, k) : null,
        tex: `\\operatorname{Gamma}(${fHyper(shape)},\\ ${fHyper(rate)})`,
        text: `Gamma(${fHyper(shape)}, ${fHyper(rate)})`,
        dataWeight: k / rate,
        dataEstimate: k > 0 ? total / k : null,
      };
    }
  }
}

const AXIS: Record<StoryKind, string> = {
  'beta-binomial': 'tasa de defectos θ',
  'normal-normal': 'valor real μ',
  'gamma-poisson': 'tasa λ (llegadas por hora)',
};

const BOUNDS: Record<StoryKind, [number, number]> = {
  'beta-binomial': [0, 1],
  'normal-normal': [-Infinity, Infinity],
  'gamma-poisson': [0, Infinity],
};

const CAPTION: Record<StoryKind, string> = {
  'beta-binomial':
    'Cada pieza inspeccionada suma 1 a a si es defectuosa o 1 a b si no lo es. La posterior sigue siendo beta.',
  'normal-normal':
    'Cada lectura suma su precisión 1/σ² a la precisión del prior; la media posterior es el promedio de medias ponderado por precisión.',
  'gamma-poisson':
    'Cada hora suma su conteo a la forma α y 1 a la tasa β. La posterior sigue siendo gamma.',
};

function updateTex(config: OneParameterConfig, k: number, total: number, post: Posterior): string {
  switch (config.modo) {
    case 'beta-binomial':
      return `\\operatorname{Beta}(${fHyper(config.a)} + ${total},\\ ${fHyper(config.b)} + ${k - total}) = ${post.tex}`;
    case 'normal-normal':
      return `\\frac{1}{\\tau_n^2} = \\frac{1}{${f2(config.tau0)}^2} + \\frac{${k}}{${f2(config.sigma)}^2} \\;\\Rightarrow\\; \\mu \\mid x \\sim ${post.tex}`;
    case 'gamma-poisson':
      return `\\operatorname{Gamma}(${fHyper(config.alpha)} + ${total},\\ ${fHyper(config.beta)} + ${k}) = ${post.tex}`;
  }
}

/**
 * One-parameter conjugate updating with a story: the observations arrive one
 * at a time in the scene, and the chart shows the prior, the normalized
 * likelihood of the data seen so far and the posterior, whose
 * hyperparameters change by simple addition.
 */
export function OneParameterView({ title, config }: { title: string; config: OneParameterConfig }) {
  const n = config.datos.length;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    labels: config.datos.map((value, i) =>
      config.modo === 'beta-binomial'
        ? `Pieza ${i + 1}: ${value === 1 ? 'defectuosa' : 'sin defecto'}`
        : config.modo === 'normal-normal'
          ? `Lectura ${i + 1}: ${f1(value)} ${config.unidad}`
          : `Hora ${i + 1}: ${value}`,
    ),
    resetKey: JSON.stringify(config),
  });

  const prior = useMemo(() => posteriorAfter(config, 0), [config]);
  const final = useMemo(() => posteriorAfter(config, n), [config, n]);
  const range = useMemo(
    () => sharedRange([prior.dist, final.dist], BOUNDS[config.modo]),
    [prior, final, config.modo],
  );
  // The vertical axis stays fixed during playback: it fits every posterior and likelihood.
  const yMax = useMemo(() => {
    const functions: ((x: number) => number)[] = [];
    for (let step = 0; step <= n; step += 1) {
      const p = posteriorAfter(config, step);
      functions.push((x) => p.dist.pdf(x));
      if (p.likelihood && step >= Math.min(3, n)) {
        const like = p.likelihood;
        functions.push((x) => like.pdf(x));
      }
    }
    return densityTop(functions, range);
  }, [config, n, range]);

  const post = posteriorAfter(config, k);
  const total = config.datos.slice(0, k).reduce((s, x) => s + x, 0);
  const [lo, hi] = centralInterval(post.dist);
  const mean = post.dist.mean;
  const sd = Math.sqrt(post.dist.variance);
  const unit = config.modo === 'normal-normal' ? ` ${config.unidad}` : '';
  const axis =
    config.modo === 'normal-normal' ? `${AXIS[config.modo]} (${config.unidad})` : AXIS[config.modo];
  const digits = config.modo === 'beta-binomial' ? f3 : f2;

  const observed = (() => {
    switch (config.modo) {
      case 'beta-binomial':
        return `${total} defectuosas de ${k}`;
      case 'normal-normal':
        return k > 0 ? `${k} lecturas, media ${f2(total / k)}${unit}` : 'ninguna lectura';
      case 'gamma-poisson':
        return `${total} llegadas en ${k} ${k === 1 ? 'hora' : 'horas'}`;
    }
  })();

  const description =
    `Prior ${prior.text}. Observado: ${observed}. Posterior ${post.text} con media ${digits(mean)}` +
    ` e intervalo creíble al 95 % de ${digits(lo)} a ${digits(hi)}.` +
    (post.dataEstimate !== null
      ? ` Estimación solo con los datos: ${digits(post.dataEstimate)}; peso de los datos en la media: ${f2(post.dataWeight)}.`
      : '');

  const scale: [number, number] = [Math.min(...config.datos), Math.max(...config.datos)];
  const tablePoints = Array.from(
    { length: 9 },
    (_, i) => range[0] + ((range[1] - range[0]) * (i + 0.5)) / 9,
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Observado', value: observed },
        { label: 'Prior', value: prior.text, color: DATA_COLORS.neutral },
        { label: 'Posterior', value: post.text, color: DATA_COLORS.secondary },
        { label: 'Media posterior', value: `${digits(mean)}${unit}`, color: DATA_COLORS.secondary },
        { label: 'Desviación posterior', value: `${digits(sd)}${unit}` },
        { label: 'Intervalo creíble 95 %', value: `[${digits(lo)}, ${digits(hi)}]` },
        {
          label: 'Solo datos',
          value: post.dataEstimate === null ? 'sin datos' : digits(post.dataEstimate),
          color: DATA_COLORS.highlight,
        },
        { label: 'Peso de los datos en la media', value: f2(post.dataWeight) },
      ]}
      legend={[
        { label: `Prior ${prior.text}`, color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Verosimilitud normalizada', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Posterior e intervalo al 95 %', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Densidades a priori y posterior',
        columns: [axis, 'prior', 'posterior'],
        rows: tablePoints.map((x) => [digits(x), f3(prior.dist.pdf(x)), f3(post.dist.pdf(x))]),
      }}
    >
      <FormulaLine tex={updateTex(config, k, total, post)} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <StoryScene
        kind={config.modo}
        data={config.datos}
        seen={k}
        unit={config.modo === 'normal-normal' ? config.unidad : ''}
        scale={scale}
        label={`${observed}. Posterior ${post.text}.`}
      />
      <FunctionPlot
        label={description}
        xDomain={range}
        yDomain={[0, yMax]}
        xLabel={axis}
        curves={[
          { f: (x: number) => prior.dist.pdf(x), color: DATA_COLORS.neutral, dashed: true },
          ...(post.likelihood
            ? [
                {
                  f: (x: number) => post.likelihood?.pdf(x) ?? 0,
                  color: DATA_COLORS.highlight,
                  dashed: true,
                  width: 2,
                },
              ]
            : []),
          { f: (x: number) => post.dist.pdf(x), color: DATA_COLORS.secondary, width: 3 },
        ]}
        background={({ x, y }) => (
          <polygon
            aria-hidden="true"
            points={areaPoints((v) => post.dist.pdf(v), lo, hi)
              .map((p) => `${x(p.x)},${y(p.y)}`)
              .join(' ')}
            fill={DATA_COLORS.secondary}
            opacity={0.22}
          />
        )}
      >
        {({ x, y }) => (
          <line
            aria-hidden="true"
            x1={x(mean)}
            x2={x(mean)}
            y1={y(0)}
            y2={y(post.dist.pdf(mean))}
            stroke={DATA_COLORS.secondary}
            strokeWidth={2}
            strokeDasharray="3 3"
          />
        )}
      </FunctionPlot>
      <p className={styles.caption}>
        densidad: probabilidad por unidad de {AXIS[config.modo].split(' ')[0]}; el área bajo cada
        curva vale 1. {CAPTION[config.modo]}
      </p>
    </VizFrame>
  );
}
