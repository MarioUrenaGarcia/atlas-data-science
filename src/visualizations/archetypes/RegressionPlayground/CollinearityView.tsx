import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const MAX_SAMPLES = 1000;
const SAMPLES_PER_SECOND = 6;
const INITIAL_SAMPLES = 100;
const QUICK = 200;
const B1 = 1;
const B2 = 1;
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

interface CollinearityViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Multicollinearity through repeated samples. Two standardized predictors
 * with correlation rho both have true coefficient 1. Each sample gives a
 * pair of estimates (b1, b2), a point in the chart. With independent
 * predictors the cloud is round and tight; as rho grows it stretches along
 * the line b1 + b2 = 2: the sum is well determined, but how to split it
 * between the two predictors is not.
 */
export function CollinearityView({ config, conceptId, title }: CollinearityViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('rho', 'Correlación entre los predictores', 'ρ', -0.95, 0.99, 0.01, initial.rho ?? 0.9, 2),
      num('n', 'Observaciones por muestra', 'n', 10, 200, 1, initial.n ?? 40, 0),
      num('ruido', 'Desviación del error', 'σ', 0.2, 3, 0.1, initial.ruido ?? 1, 1),
    ],
    [initial.rho, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const rho = Number(v.rho);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random) => {
      const x1 = Array.from({ length: n }, () => random.normal(0, 1));
      const x2 = x1.map((value) => rho * value + Math.sqrt(1 - rho * rho) * random.normal(0, 1));
      const y = x1.map((value, i) => B1 * value + B2 * (x2[i] ?? 0) + random.normal(0, sigma));
      const fit = ols(designMatrix([x1, x2]), y);
      return { b1: fit?.coefficients[1] ?? NaN, b2: fit?.coefficients[2] ?? NaN, se1: fit?.standardErrors[1] ?? NaN, p1: fit?.pValues[1] ?? NaN, pF: fit?.fPValue ?? NaN };
    },
    [n, rho, sigma],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${n}|${rho}|${sigma}`, draw, { max: MAX_SAMPLES, rate: SAMPLES_PER_SECOND, initial: INITIAL_SAMPLES });
  const mean = (values: number[]) => values.reduce((s, x) => s + x, 0) / Math.max(1, values.length);
  const sd = (values: number[]) => {
    const m = mean(values);
    return Math.sqrt(values.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, values.length - 1));
  };
  const b1s = samples.map((s) => s.b1);
  const b2s = samples.map((s) => s.b2);
  const sums = samples.map((s) => s.b1 + s.b2);
  // Var(b_j) = sigma^2 / ((n - 1) (1 - rho^2)) for standardized predictors; the factor 1 / (1 - rho^2) is the VIF.
  const vif = 1 / (1 - rho * rho);
  const theoreticalSd = Math.sqrt((sigma * sigma * vif) / (n - 1));
  const last = samples[samples.length - 1];
  const insignificant = samples.filter((s) => s.p1 > 0.05 && s.pF < 0.05).length;
  const span = Math.max(1, 4 * theoreticalSd);
  const domain: [number, number] = [1 - span, 1 + span];
  const description =
    `${samples.length} muestras con correlación ${f2(rho)} entre los predictores. Desviación de b₁ entre muestras ${f3(sd(b1s))} (teórica ${f3(theoreticalSd)}), ` +
    `de b₂ ${f3(sd(b2s))} y de la suma b₁ + b₂ solo ${f3(sd(sums))}. En ${insignificant} muestras la prueba F global rechaza pero b₁ no es significativo.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: 'Desviación de b₁ entre muestras', value: f3(sd(b1s)), color: DATA_COLORS.secondary },
        { label: 'Desviación de la suma b₁ + b₂', value: f3(sd(sums)), color: DATA_COLORS.tertiary },
        { label: 'Factor de inflación 1/(1 - ρ²)', value: f2(vif) },
        { label: 'F significativa con b₁ no significativo', value: `${insignificant} de ${samples.length}` },
      ]}
      legend={[
        { label: 'Estimaciones (b₁, b₂) de cada muestra', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Última muestra', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Recta b₁ + b₂ = 2', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\operatorname{Var}(\\hat\\beta_j) = \\frac{\\sigma^2}{(n - 1)\\,s_j^2}\\cdot\\frac{1}{1 - \\rho^2} \\;\\Rightarrow\\; \\operatorname{sd} = ${f3(theoreticalSd)},\\qquad \\text{VIF} = ${f2(vif)}`}
      />
      <FunctionPlot
        xDomain={domain}
        yDomain={domain}
        aspect={0.9}
        maxHeight={480}
        xLabel="estimación de b₁"
        label={description}
        curves={[{ f: (x) => 2 - x, color: DATA_COLORS.muted, width: 1.2, dashed: true }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text="estimación de b₂" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {samples.map((s, i) => (
              <circle key={i} cx={x(s.b1)} cy={y(s.b2)} r={2.8} fill={DATA_COLORS.primary} fillOpacity={0.5} />
            ))}
            <circle cx={x(B1)} cy={y(B2)} r={5} fill="none" stroke={DATA_COLORS.text} strokeWidth={2} />
            {last && <circle cx={x(last.b1)} cy={y(last.b2)} r={6} fill={DATA_COLORS.secondary} stroke="var(--color-surface)" strokeWidth={1.5} />}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
