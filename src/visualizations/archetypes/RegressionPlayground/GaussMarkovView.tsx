import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Bars } from '../../core/svg/Bars.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { designX, slopeEstimates, theoreticalSd, type Estimates } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const MAX_SAMPLES = 2000;
const SAMPLES_PER_SECOND = 6;
const INITIAL_SAMPLES = 100;
const QUICK = 200;
const INTERCEPT = 10;
const BINS = 32;
const f3 = (x: number) => formatNumber(x, 3);


interface GaussMarkovViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * The Gauss-Markov theorem by simulation: both estimators are linear in y
 * and unbiased, so their histograms are centered on the true slope, but the
 * least squares histogram is narrower. The ratio of variances shows how
 * much information the end point estimator throws away.
 */
export function GaussMarkovView({ config, conceptId, title }: GaussMarkovViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('pendiente', 'Pendiente verdadera', 'β₁', -2, 2, 0.1, initial.pendiente ?? 0.8, 1),
      num('ruido', 'Desviación del error', 'σ', 0.2, 4, 0.1, initial.ruido ?? 1.5, 1),
      num('n', 'Observaciones por muestra', 'n', 3, 40, 1, initial.n ?? 10, 0),
    ],
    [initial.pendiente, initial.ruido, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const beta1 = Number(v.pendiente);
  const sigma = Number(v.ruido);
  const n = Number(v.n);
  const xs = useMemo(() => designX(n), [n]);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Estimates => slopeEstimates(xs, xs.map((x) => INTERCEPT + beta1 * x + random.normal(0, sigma))),
    [xs, beta1, sigma],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${n}|${beta1}|${sigma}`, draw, { max: MAX_SAMPLES, rate: SAMPLES_PER_SECOND, initial: INITIAL_SAMPLES });
  const sd = theoreticalSd(xs, sigma);
  const width = 4 * sd.ends;
  const lo = beta1 - width;
  const hi = beta1 + width;
  const histogram = (key: keyof Estimates) => {
    const counts = Array.from({ length: BINS }, () => 0);
    samples.forEach((s) => {
      const b = Math.floor(((s[key] - lo) / (hi - lo)) * BINS);
      if (b >= 0 && b < BINS) counts[b] = (counts[b] ?? 0) + 1;
    });
    const binWidth = (hi - lo) / BINS;
    return counts.map((c, i) => ({ x0: lo + i * binWidth, x1: lo + (i + 1) * binWidth, value: c / Math.max(1, samples.length) / binWidth }));
  };
  const summary = (key: keyof Estimates) => {
    const values = samples.map((s) => s[key]);
    const mean = values.reduce((s, x) => s + x, 0) / Math.max(1, values.length);
    const spread = Math.sqrt(values.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, values.length - 1));
    return { mean, spread };
  };
  const ols = summary('ols');
  const ends = summary('ends');
  const density = (spread: number) => (x: number) => Math.exp(-0.5 * ((x - beta1) / spread) ** 2) / (spread * Math.sqrt(2 * Math.PI));
  const top = Math.max(density(sd.ols)(beta1), ...histogram('ols').map((b) => b.value)) * 1.1;
  const description =
    `${samples.length} muestras de ${n} observaciones. Mínimos cuadrados: media ${f3(ols.mean)} y desviación ${f3(ols.spread)} (teórica ${f3(sd.ols)}). ` +
    `Pendiente entre los extremos: media ${f3(ends.mean)} y desviación ${f3(ends.spread)} (teórica ${f3(sd.ends)}). Ambas centradas en ${f3(beta1)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: 'Mínimos cuadrados: media y desviación', value: `${f3(ols.mean)}, ${f3(ols.spread)}`, color: DATA_COLORS.secondary },
        { label: 'Extremos: media y desviación', value: `${f3(ends.mean)}, ${f3(ends.spread)}`, color: DATA_COLORS.primary },
        { label: 'Razón de varianzas teórica (extremos / MCO)', value: f3((sd.ends / sd.ols) ** 2) },
      ]}
      legend={[
        { label: 'Pendientes de mínimos cuadrados', color: DATA_COLORS.secondary },
        { label: 'Pendientes entre los extremos', color: DATA_COLORS.primary },
        { label: 'Pendiente verdadera', color: DATA_COLORS.text, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\operatorname{Var}(\\hat\\beta_1^{\\text{MCO}}) = \\frac{\\sigma^2}{S_{xx}} = ${f3(sd.ols ** 2)} \\;<\\; \\operatorname{Var}(\\tilde\\beta_1) = \\frac{2\\sigma^2}{(x_n - x_1)^2} = ${f3(sd.ends ** 2)}`}
      />
      <FunctionPlot
        xDomain={[lo, hi]}
        yDomain={[0, top]}
        aspect={0.5}
        xLabel="pendiente estimada en cada muestra"
        label={description}
        curves={[
          { f: density(sd.ends), color: DATA_COLORS.primary, width: 1.6 },
          { f: density(sd.ols), color: DATA_COLORS.secondary, width: 1.6 },
        ]}
        background={({ x, y }) => (
          <g>
            <Bars bars={histogram('ends')} xScale={x} yScale={y} color={DATA_COLORS.primary} opacity={0.35} animate={false} />
            <Bars bars={histogram('ols')} xScale={x} yScale={y} color={DATA_COLORS.secondary} opacity={0.45} animate={false} />
          </g>
        )}
        overlay={(scales) => <YAxisTitle box={scales.box} text="densidad" />}
      >
        {({ x, y }) => <line aria-hidden="true" x1={x(beta1)} x2={x(beta1)} y1={y(0)} y2={y(top)} stroke={DATA_COLORS.text} strokeDasharray="5 4" />}
      </FunctionPlot>
    </VizFrame>
  );
}
