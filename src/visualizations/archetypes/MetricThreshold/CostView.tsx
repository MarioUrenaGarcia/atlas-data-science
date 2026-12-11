import { useMemo } from 'react';
import { confusionAt, costThreshold, expectedCost } from '../../../lib/ml/metrics.ts';
import { sigmoid } from '../../../lib/ml/classifiers.ts';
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
import { ConfusionTable } from './ConfusionTable.tsx';
import type { MetricThresholdConfig } from './schema.ts';
import { scoredData } from './scores.ts';

const GRID = 99;
const STEP = 0.01;
const STEPS_PER_SECOND = 10;
const f3 = (x: number) => formatNumber(x, 3);

interface CostViewProps {
  config: MetricThresholdConfig;
  conceptId: string;
  title: string;
}

/**
 * Decisions with unequal error costs. The model gives the probability
 * that a case is positive; acting when that probability exceeds t costs,
 * per case, the false positives times their cost plus the false
 * negatives times theirs. With calibrated probabilities the cheapest
 * threshold is c_FP / (c_FP + c_FN), far from 0.5 when one error is much
 * more expensive than the other.
 */
export function CostView({ config, conceptId, title }: CostViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('umbral', 'Umbral de probabilidad', 't', 0.01, 0.99, STEP, initial.umbral ?? 0.5, 2),
      num('cfp', 'Costo de un falso positivo', 'c_FP', 0.1, 20, 0.1, initial.cfp ?? 1, 1),
      num('cfn', 'Costo de un falso negativo', 'c_FN', 0.1, 20, 0.1, initial.cfn ?? 9, 1),
      num('prevalencia', 'Proporción de positivos', 'π', 0.02, 0.6, 0.01, initial.prevalencia ?? 0.1, 2),
      num('separacion', 'Separación entre clases', 'd', 0.5, 4, 0.1, initial.separacion ?? 2, 1),
    ],
    [initial.umbral, initial.cfp, initial.cfn, initial.prevalencia, initial.separacion],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const t = Number(v.umbral);
  const cfp = Number(v.cfp);
  const cfn = Number(v.cfn);
  const prevalence = Number(v.prevalencia);
  const d = Number(v.separacion);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => {
    const raw = scoredData(seed.seed, 2000, d, prevalence);
    // Exact posterior of the two normal model, so the probabilities are calibrated.
    const offset = Math.log(prevalence / (1 - prevalence)) - (d * d) / 2;
    return { probs: raw.scores.map((s) => sigmoid(d * s + offset)), labels: raw.labels };
  }, [seed.seed, d, prevalence]);
  const thresholds = Array.from({ length: GRID }, (_, i) => (i + 1) / (GRID + 1));
  const costs = thresholds.map((th) => expectedCost(confusionAt(data.probs, data.labels, th), cfp, cfn));
  const c = confusionAt(data.probs, data.labels, t);
  const cost = expectedCost(c, cfp, cfn);
  const optimal = costThreshold(cfp, cfn);
  const optimalCost = expectedCost(confusionAt(data.probs, data.labels, optimal), cfp, cfn);
  const halfCost = expectedCost(confusionAt(data.probs, data.labels, 0.5), cfp, cfn);
  const yMax = Math.max(...costs) * 1.1;
  const playback = usePlayback({
    step: () => parameters.set('umbral', Math.min(0.99, Number((t + STEP).toFixed(4)))),
    reset: () => parameters.set('umbral', 0.01),
    rate: STEPS_PER_SECOND,
    done: t >= 0.99 - 1e-9,
    autoplay: false,
  });
  const description =
    `Costos: falso positivo ${formatNumber(cfp, 1)}, falso negativo ${formatNumber(cfn, 1)}. Con umbral ${formatNumber(t, 2)} el costo medio por caso es ${f3(cost)}. ` +
    `El umbral óptimo teórico es ${f3(optimal)}, con costo ${f3(optimalCost)}; el umbral 0.5 cuesta ${f3(halfCost)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Costo medio con el umbral actual', value: f3(cost), color: DATA_COLORS.secondary },
        { label: 'Umbral óptimo c_FP / (c_FP + c_FN)', value: f3(optimal) },
        { label: 'Costo medio en el óptimo', value: f3(optimalCost), color: DATA_COLORS.primary },
        { label: 'Costo medio con umbral 0.5', value: f3(halfCost) },
        { label: 'Falsos positivos / falsos negativos', value: `${c.fp} / ${c.fn}` },
      ]}
      legend={[
        { label: 'Costo medio por caso', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Umbral óptimo', color: DATA_COLORS.primary, shape: 'dashed' as const },
        { label: 'Umbral actual', color: DATA_COLORS.text, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{costo}(t) = \\frac{${formatNumber(cfp, 1)} \\cdot FP + ${formatNumber(cfn, 1)} \\cdot FN}{n} = \\frac{${formatNumber(cfp, 1)} \\cdot ${c.fp} + ${formatNumber(cfn, 1)} \\cdot ${c.fn}}{${data.probs.length}} = ${f3(cost)},\\quad t^{*} = ${f3(optimal)}`}
      />
      <FunctionPlot
        xDomain={[0, 1]}
        yDomain={[0, yMax]}
        xLabel="umbral de probabilidad t"
        label={description}
        curves={[{ f: interpolate(thresholds, costs), color: DATA_COLORS.secondary, width: 2.5, from: thresholds[0], to: thresholds[GRID - 1] }]}
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            <line x1={x(optimal)} x2={x(optimal)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.primary} strokeWidth={2} strokeDasharray="6 4" />
            <circle cx={x(t)} cy={y(cost)} r={7} fill={DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={2} />
          </g>
        )}
      </FunctionPlot>
      <ConfusionTable confusion={c} positiveLabel="Positivo" negativeLabel="Negativo" />
    </VizFrame>
  );
}
