import { useMemo } from 'react';
import { grid, logitLogLikelihood, sigmoid, trapezoid } from '../../../lib/bayes/priors.ts';
import { normal } from '../../../lib/distributions/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f2, f3, stepRate } from '../ConjugateLab/shared.ts';
import styles from './PriorLab.module.css';
import type { PriorLabConfig } from './schema.ts';

type WeakConfig = Extract<PriorLabConfig, { modo: 'debil' }>;

const RANGE: [number, number] = [-5, 9];
const GRID = grid(RANGE[0], RANGE[1], 701);
const Y_TOP = 0.9;

/** Normalized density on the grid, its quantile function and its mean. */
function onGrid(values: readonly number[]) {
  const area = trapezoid(GRID, values);
  const density = values.map((v) => v / area);
  const quantile = (q: number) => {
    let acc = 0;
    for (let i = 1; i < GRID.length; i += 1) {
      const step =
        (((density[i] ?? 0) + (density[i - 1] ?? 0)) / 2) * ((GRID[i] ?? 0) - (GRID[i - 1] ?? 0));
      if (acc + step >= q) return GRID[i] ?? 0;
      acc += step;
    }
    return GRID.at(-1) ?? 0;
  };
  const at = (theta: number) => {
    const t = ((theta - RANGE[0]) / (RANGE[1] - RANGE[0])) * (GRID.length - 1);
    const i = Math.max(0, Math.min(GRID.length - 2, Math.floor(t)));
    const u = t - i;
    return (density[i] ?? 0) * (1 - u) + (density[i + 1] ?? 0) * u;
  };
  return { at, quantile };
}

/**
 * Weakly informative prior on the log-odds against a flat one. With every
 * trial a success the flat prior leaves an increasing likelihood that never
 * comes down, so there is no posterior; a normal prior with a generous
 * standard deviation keeps the estimate finite without dictating it.
 */
export function WeakView({ title, config }: { title: string; config: WeakConfig }) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'escala',
        label: 'Desviación del prior normal en θ',
        symbol: 's',
        min: 0.5,
        max: 10,
        step: 0.5,
        digits: 1,
        default: config.escala,
      },
    ],
    [config.escala],
  );
  const parameters = useParameters(definitions);
  const scale = (parameters.values.escala as number | undefined) ?? config.escala;
  const n = config.ensayos;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    resetKey: JSON.stringify(config),
  });
  const s = Math.round((k * config.exitos) / n);
  const prior = normal(0, scale);
  const logLik = GRID.map((t) => logitLogLikelihood(t, s, k));
  const top = Math.max(...logLik);
  const likelihood = logLik.map((v) => Math.exp(v - top));
  const weak = onGrid(likelihood.map((l, i) => l * prior.pdf(GRID[i] ?? 0)));
  const flatProper = s > 0 && s < k;
  const flat = flatProper ? onGrid(likelihood) : null;
  const weakMedian = weak.quantile(0.5);
  const weakInterval: [number, number] = [weak.quantile(0.025), weak.quantile(0.975)];
  const flatMedian = flat?.quantile(0.5) ?? null;
  // The flat-prior curve is the likelihood itself: normalized when it can be, scaled to the axis otherwise.
  const flatCurve = (theta: number) => {
    if (flat) return flat.at(theta);
    const t = ((theta - RANGE[0]) / (RANGE[1] - RANGE[0])) * (GRID.length - 1);
    const i = Math.max(0, Math.min(GRID.length - 1, Math.round(t)));
    return (likelihood[i] ?? 0) * Y_TOP * 0.8;
  };

  const description =
    `Datos: ${s} éxitos en ${k} ensayos. Con prior normal de desviación ${f2(scale)} en los log-momios, la mediana posterior de θ es ${f2(weakMedian)} ` +
    `(p = ${f3(sigmoid(weakMedian))}) con intervalo al 95 % de ${f2(weakInterval[0])} a ${f2(weakInterval[1])}. ` +
    (flatMedian === null
      ? 'Con prior plano la posterior no existe: la verosimilitud no baja hacia un extremo y su área es infinita.'
      : `Con prior plano la mediana posterior es ${f2(flatMedian)} (p = ${f3(sigmoid(flatMedian))}).`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: { escala: scale } }}
      readouts={[
        { label: 'Datos', value: `${s} de ${k}` },
        {
          label: `Mediana de θ, prior N(0, ${f2(scale)}²)`,
          value: `${f2(weakMedian)} (p = ${f3(sigmoid(weakMedian))})`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Intervalo 95 % de p',
          value: `[${f3(sigmoid(weakInterval[0]))}, ${f3(sigmoid(weakInterval[1]))}]`,
        },
        {
          label: 'Mediana de θ, prior plano',
          value:
            flatMedian === null
              ? 'no existe'
              : `${f2(flatMedian)} (p = ${f3(sigmoid(flatMedian))})`,
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: `Prior N(0, ${f2(scale)}²) en θ`, color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Posterior con el prior normal', color: DATA_COLORS.secondary, shape: 'line' },
        {
          label: flatProper
            ? 'Posterior con prior plano'
            : 'Verosimilitud (prior plano, sin normalizar)',
          color: DATA_COLORS.highlight,
          shape: 'dashed',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Densidades en algunos valores de θ',
        columns: ['θ', 'p', 'prior normal', 'posterior con prior normal'],
        rows: [-4, -2, 0, 1, 2, 3, 4, 6, 8].map((t) => [
          String(t),
          f3(sigmoid(t)),
          f3(prior.pdf(t)),
          f3(weak.at(t)),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\theta = \\log\\tfrac{p}{1-p} \\sim \\mathcal{N}(0,\\ ${f2(scale)}^2),\\quad p(\\theta \\mid x) \\propto \\sigma(\\theta)^{${s}}\\,(1 - \\sigma(\\theta))^{${k - s}}\\,\\phi(\\theta / ${f2(scale)})`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={description}
        xDomain={RANGE}
        yDomain={[0, Y_TOP]}
        xLabel="log-momios θ"
        curves={[
          { f: (t: number) => prior.pdf(t), color: DATA_COLORS.neutral, dashed: true, width: 2 },
          { f: flatCurve, color: DATA_COLORS.highlight, dashed: true, width: 2.5 },
          { f: (t: number) => weak.at(t), color: DATA_COLORS.secondary, width: 3 },
        ]}
      >
        {({ x, y }) => (
          <line
            aria-hidden="true"
            x1={x(weakMedian)}
            x2={x(weakMedian)}
            y1={y(0)}
            y2={y(weak.at(weakMedian))}
            stroke={DATA_COLORS.secondary}
            strokeDasharray="3 3"
            strokeWidth={2}
          />
        )}
      </FunctionPlot>
      <p className={styles.caption}>
        Densidad de θ; el área bajo cada curva normalizada vale 1.{' '}
        {flatProper
          ? ''
          : 'Con todos éxitos (o todos fracasos) la curva ámbar sube sin bajar: no encierra un área finita.'}
      </p>
    </VizFrame>
  );
}
