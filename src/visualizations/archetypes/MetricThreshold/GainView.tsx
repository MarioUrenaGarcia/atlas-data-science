import { useMemo, useState } from 'react';
import { gainCurve } from '../../../lib/ml/metrics.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { interpolate } from '../BiasVarianceViz/common.ts';
import type { MetricThresholdConfig } from './schema.ts';
import { scoredData } from './scores.ts';

const STEP = 0.01;
const STEPS_PER_SECOND = 8;
const f3 = (x: number) => formatNumber(x, 3);

interface GainViewProps {
  config: MetricThresholdConfig;
  conceptId: string;
  title: string;
}

/**
 * Gain and lift for campaigns: cases are sorted by score and contacted
 * from the top. The gain curve gives the share of all positives reached
 * after contacting a fraction of the list; the lift divides it by that
 * fraction, how many times better than contacting at random.
 */
export function GainView({ config, conceptId, title }: GainViewProps) {
  const initial = config.valores ?? {};
  const [view, setView] = useState<string>('ganancia');
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('fraccion', 'Fracción contactada', 'q', 0.01, 1, STEP, initial.fraccion ?? 0.2, 2),
      num('separacion', 'Separación entre clases', 'd', 0, 4, 0.1, initial.separacion ?? 1.5, 1),
      num('prevalencia', 'Proporción de positivos', 'π', 0.02, 0.5, 0.01, initial.prevalencia ?? 0.1, 2),
    ],
    [initial.fraccion, initial.separacion, initial.prevalencia],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const q = Number(v.fraccion);
  const d = Number(v.separacion);
  const prevalence = Number(v.prevalencia);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => scoredData(seed.seed, 2000, d, prevalence), [seed.seed, d, prevalence]);
  const gain = useMemo(() => gainCurve(data.scores, data.labels), [data]);
  const gainAt = interpolate(gain.map((p) => p.x), gain.map((p) => p.y));
  const g = gainAt(q);
  const lift = g / q;
  const perfect = (x: number) => Math.min(1, x / prevalence);
  const playback = usePlayback({
    step: () => parameters.set('fraccion', Math.min(1, Number((q + STEP).toFixed(4)))),
    reset: () => parameters.set('fraccion', STEP),
    rate: STEPS_PER_SECOND,
    done: q >= 1 - 1e-9,
    autoplay: false,
  });
  const description =
    `Contactando al ${formatNumber(q * 100, 0)} % de mayor puntuación se alcanza el ${formatNumber(g * 100, 1)} % de los positivos: ` +
    `un lift de ${formatNumber(lift, 2)} sobre contactar al azar. El modelo perfecto alcanzaría ${formatNumber(perfect(q) * 100, 1)} %.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      views={{
        options: [
          { value: 'ganancia', label: 'Curva de ganancia' },
          { value: 'lift', label: 'Curva de lift' },
        ],
        value: view,
        onChange: setView,
      }}
      readouts={[
        { label: 'Fracción contactada', value: `${formatNumber(q * 100, 0)} %` },
        { label: 'Positivos alcanzados (ganancia)', value: `${formatNumber(g * 100, 1)} %`, color: DATA_COLORS.secondary },
        { label: 'Lift', value: f3(lift), color: DATA_COLORS.primary },
        { label: 'Ganancia del modelo perfecto', value: `${formatNumber(perfect(q) * 100, 1)} %` },
        { label: 'Lift máximo posible 1/π', value: f3(1 / prevalence) },
      ]}
      legend={[
        { label: 'Modelo', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Al azar', color: DATA_COLORS.muted, shape: 'dashed' as const },
        { label: 'Modelo perfecto', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`G(${formatNumber(q, 2)}) = \\frac{\\text{positivos en el primer } ${formatNumber(q * 100, 0)}\\,\\%}{\\text{positivos totales}} = ${f3(g)},\\qquad \\text{lift} = \\frac{G(q)}{q} = ${f3(lift)}`}
      />
      {view === 'ganancia' ? (
        <FunctionPlot
          xDomain={[0, 1]}
          yDomain={[0, 1.02]}
          aspect={0.75}
          xLabel="fracción de la lista contactada"
          label={description}
          curves={[
            { f: (x) => x, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
            { f: perfect, color: DATA_COLORS.tertiary, dashed: true, width: 1.5 },
            { f: gainAt, color: DATA_COLORS.secondary, width: 2.5 },
          ]}
        >
          {({ x, y }) => <circle aria-hidden="true" cx={x(q)} cy={y(g)} r={7} fill={DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={2} />}
        </FunctionPlot>
      ) : (
        <FunctionPlot
          xDomain={[0.01, 1]}
          yDomain={[0, Math.min(1 / prevalence, 12) * 1.05]}
          aspect={0.75}
          xLabel="fracción de la lista contactada"
          label={description}
          curves={[
            { f: () => 1, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
            { f: (x) => perfect(x) / x, color: DATA_COLORS.tertiary, dashed: true, width: 1.5 },
            { f: (x) => gainAt(x) / x, color: DATA_COLORS.secondary, width: 2.5 },
          ]}
        >
          {({ x, y }) => <circle aria-hidden="true" cx={x(q)} cy={y(lift)} r={7} fill={DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={2} />}
        </FunctionPlot>
      )}
    </VizFrame>
  );
}
