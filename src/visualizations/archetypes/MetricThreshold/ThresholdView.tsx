import { useMemo, useState } from 'react';
import {
  accuracy,
  auc,
  averagePrecision,
  cohenKappa,
  confusionAt,
  fBeta,
  matthews,
  prCurve,
  precision,
  recall,
  rocCurve,
  specificity,
  type Confusion,
} from '../../../lib/ml/metrics.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Bars } from '../../core/svg/Bars.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { interpolate } from '../BiasVarianceViz/common.ts';
import { ConfusionTable } from './ConfusionTable.tsx';
import type { MetricId, MetricThresholdConfig } from './schema.ts';
import { classHistogram, scoredData } from './scores.ts';

const BINS = 40;
const THRESHOLD_STEP = 0.05;
const STEPS_PER_SECOND = 8;
/** Width in pixels the "se predice positivo" label needs to the right of the threshold. */
const THRESHOLD_LABEL_ROOM = 130;
const f3 = (x: number) => formatNumber(x, 3);

const METRIC_LABELS: Record<MetricId, string> = {
  exactitud: 'Exactitud',
  precision: 'Precisión',
  sensibilidad: 'Sensibilidad (recall)',
  especificidad: 'Especificidad',
  f1: 'F1',
  fbeta: 'F-beta',
  mcc: 'Coeficiente de Matthews',
  kappa: 'Kappa de Cohen',
  auc: 'Área bajo la curva ROC',
  ap: 'Precisión promedio',
};

/** Header formula of each metric with the counts of the current threshold. */
function metricFormula(id: MetricId, c: Confusion, beta: number, value: number): string {
  const { tp, fp, tn, fn } = c;
  switch (id) {
    case 'exactitud':
      return `\\text{exactitud} = \\frac{VP + VN}{n} = \\frac{${tp} + ${tn}}{${tp + fp + tn + fn}} = ${f3(value)}`;
    case 'precision':
      return `\\text{precisión} = \\frac{VP}{VP + FP} = \\frac{${tp}}{${tp} + ${fp}} = ${f3(value)}`;
    case 'sensibilidad':
      return `\\text{sensibilidad} = \\frac{VP}{VP + FN} = \\frac{${tp}}{${tp} + ${fn}} = ${f3(value)}`;
    case 'especificidad':
      return `\\text{especificidad} = \\frac{VN}{VN + FP} = \\frac{${tn}}{${tn} + ${fp}} = ${f3(value)}`;
    case 'f1':
      return `F_1 = \\frac{2\\,VP}{2\\,VP + FP + FN} = \\frac{2 \\cdot ${tp}}{2 \\cdot ${tp} + ${fp} + ${fn}} = ${f3(value)}`;
    case 'fbeta':
      return `F_{\\beta} = \\frac{(1 + \\beta^2)\\,VP}{(1 + \\beta^2)\\,VP + \\beta^2 FN + FP},\\quad \\beta = ${formatNumber(beta, 1)},\\quad F_{\\beta} = ${f3(value)}`;
    case 'mcc':
      return `\\text{MCC} = \\frac{VP \\cdot VN - FP \\cdot FN}{\\sqrt{(VP + FP)(VP + FN)(VN + FP)(VN + FN)}} = \\frac{${tp} \\cdot ${tn} - ${fp} \\cdot ${fn}}{\\cdots} = ${f3(value)}`;
    case 'kappa':
      return `\\kappa = \\frac{p_o - p_e}{1 - p_e},\\quad p_o = ${f3(accuracy(c))},\\quad \\kappa = ${f3(value)}`;
    case 'auc':
      return `\\text{AUC} = P(S^{+} > S^{-}) = ${f3(value)}`;
    case 'ap':
      return `\\text{AP} = \\sum_{k} (R_k - R_{k-1})\\,P_k = ${f3(value)}`;
  }
}

interface ThresholdViewProps {
  config: MetricThresholdConfig;
  conceptId: string;
  title: string;
}

/**
 * A classifier that outputs a score and a threshold that turns scores into
 * decisions. Moving the threshold trades false positives for false
 * negatives: the confusion matrix, every metric derived from it, the
 * point on the ROC curve and the point on the precision-recall curve all
 * move together. Playback sweeps the threshold from high to low.
 */
export function ThresholdView({ config, conceptId, title }: ThresholdViewProps) {
  const initial = config.valores ?? {};
  const metric: MetricId = config.metrica ?? 'exactitud';
  const [view, setView] = useState<string>(config.vista ?? 'distribuciones');
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('umbral', 'Umbral de decisión', 't', -3, 6, THRESHOLD_STEP, initial.umbral ?? 1, 2),
      num('separacion', 'Separación entre clases', 'd', 0, 5, 0.1, initial.separacion ?? 2, 1),
      num('prevalencia', 'Proporción de positivos', 'π', 0.02, 0.9, 0.01, initial.prevalencia ?? 0.3, 2),
      num('n', 'Casos evaluados', 'n', 50, 2000, 50, initial.n ?? 500, 0),
      ...(metric === 'fbeta' ? [num('beta', 'Peso del recall', 'β', 0.25, 4, 0.25, initial.beta ?? 2, 2)] : []),
    ],
    [metric, initial.umbral, initial.separacion, initial.prevalencia, initial.n, initial.beta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const threshold = Number(v.umbral);
  const separation = Number(v.separacion);
  const prevalence = Number(v.prevalencia);
  const n = Number(v.n);
  const beta = Number(v.beta ?? 2);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => scoredData(seed.seed, n, separation, prevalence), [seed.seed, n, separation, prevalence]);
  const roc = useMemo(() => rocCurve(data.scores, data.labels), [data]);
  const pr = useMemo(() => prCurve(data.scores, data.labels), [data]);
  const areaRoc = useMemo(() => auc(data.scores, data.labels), [data]);
  const ap = useMemo(() => averagePrecision(data.scores, data.labels), [data]);
  const c = confusionAt(data.scores, data.labels, threshold);
  const values: Record<MetricId, number> = {
    exactitud: accuracy(c),
    precision: precision(c),
    sensibilidad: recall(c),
    especificidad: specificity(c),
    f1: fBeta(c, 1),
    fbeta: fBeta(c, beta),
    mcc: matthews(c),
    kappa: cohenKappa(c),
    auc: areaRoc,
    ap,
  };
  const domain: [number, number] = [-4, Math.max(4, separation + 4)];
  const negatives = classHistogram(data, 0, domain, BINS);
  const positives = classHistogram(data, 1, domain, BINS);
  const top = Math.max(1, ...negatives.map((b) => b.value), ...positives.map((b) => b.value)) * 1.1;
  const playback = usePlayback({
    step: () => parameters.set('umbral', Math.max(-3, Number((threshold - THRESHOLD_STEP).toFixed(4)))),
    reset: () => parameters.set('umbral', 6),
    rate: STEPS_PER_SECOND,
    done: threshold <= -3 + 1e-9,
    autoplay: false,
  });
  const fpr = 1 - values.especificidad;
  const tpr = values.sensibilidad;
  const shown: MetricId[] = ['exactitud', 'precision', 'sensibilidad', 'especificidad', 'f1', 'mcc'];
  const extra: MetricId[] = metric === 'fbeta' || metric === 'kappa' || metric === 'auc' || metric === 'ap' ? [metric] : [];
  const description =
    `Umbral ${formatNumber(threshold, 2)} sobre ${n} casos con ${formatNumber(prevalence * 100, 0)} % de positivos y separación ${formatNumber(separation, 1)}. ` +
    `VP ${c.tp}, FP ${c.fp}, VN ${c.tn}, FN ${c.fn}. ${METRIC_LABELS[metric]}: ${f3(values[metric])}. AUC ${f3(areaRoc)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      views={{
        options: [
          { value: 'distribuciones', label: 'Puntuaciones y umbral' },
          { value: 'roc', label: 'Curva ROC' },
          { value: 'pr', label: 'Curva precisión-recall' },
        ],
        value: view,
        onChange: setView,
      }}
      readouts={[...extra, ...shown.filter((id) => !extra.includes(id))].map((id) => ({
        label: METRIC_LABELS[id],
        value: f3(values[id]),
        color: id === metric ? DATA_COLORS.secondary : undefined,
      }))}
      legend={
        view === 'distribuciones'
          ? [
              { label: 'Negativos', color: DATA_COLORS.primary },
              { label: 'Positivos', color: DATA_COLORS.secondary },
              { label: 'Umbral', color: DATA_COLORS.text, shape: 'dashed' as const },
            ]
          : [
              { label: view === 'roc' ? 'Curva ROC' : 'Curva precisión-recall', color: DATA_COLORS.secondary, shape: 'line' as const },
              { label: view === 'roc' ? 'Clasificador al azar' : 'Proporción de positivos', color: DATA_COLORS.muted, shape: 'dashed' as const },
              { label: 'Umbral actual', color: DATA_COLORS.text, shape: 'circle' as const },
            ]
      }
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={metricFormula(metric, c, beta, values[metric])} />
      {view === 'distribuciones' && (
        <FunctionPlot
          xDomain={domain}
          yDomain={[0, top]}
          xLabel="puntuación del clasificador"
          label={description}
          curves={[]}
          background={({ x, y, box }) => (
            <g>
              <rect
                aria-hidden="true"
                x={x(threshold)}
                y={box.inner.top}
                width={Math.max(0, box.inner.left + box.inner.width - x(threshold))}
                height={box.inner.height}
                fill={DATA_COLORS.secondary}
                fillOpacity={0.06}
              />
              <Bars bars={negatives} xScale={x} yScale={y} color={DATA_COLORS.primary} opacity={0.55} gap={0} animate={false} />
              <Bars bars={positives} xScale={x} yScale={y} color={DATA_COLORS.secondary} opacity={0.55} gap={0} animate={false} />
            </g>
          )}
        >
          {({ x, box }) => (
            <g aria-hidden="true">
              <line x1={x(threshold)} x2={x(threshold)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.text} strokeWidth={2} strokeDasharray="6 4" />
              {/* Near the right edge the label goes to the left of the line so it stays inside the chart. */}
              <text
                x={x(threshold) + (x(threshold) > box.inner.left + box.inner.width - THRESHOLD_LABEL_ROOM ? -6 : 6)}
                y={box.inner.top + 14}
                fontSize={12}
                textAnchor={x(threshold) > box.inner.left + box.inner.width - THRESHOLD_LABEL_ROOM ? 'end' : 'start'}
                fill="var(--color-text-muted)"
              >
                {x(threshold) > box.inner.left + box.inner.width - THRESHOLD_LABEL_ROOM ? 'positivo a la derecha' : 'se predice positivo'}
              </text>
            </g>
          )}
        </FunctionPlot>
      )}
      {view === 'roc' && (
        <FunctionPlot
          xDomain={[0, 1]}
          yDomain={[0, 1]}
          aspect={0.8}
          xLabel="tasa de falsos positivos (1 - especificidad)"
          label={description}
          curves={[
            { f: (x) => x, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
            { f: interpolate(roc.map((p) => p.x), roc.map((p) => p.y)), color: DATA_COLORS.secondary, width: 2.5 },
          ]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              <circle cx={x(fpr)} cy={y(tpr)} r={7} fill={DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={2} />
              <text x={x(0.55)} y={y(0.12)} fontSize={13} fill="var(--color-text)">{`AUC = ${f3(areaRoc)}`}</text>
            </g>
          )}
        </FunctionPlot>
      )}
      {view === 'pr' && (
        <FunctionPlot
          xDomain={[0, 1]}
          yDomain={[0, 1.02]}
          aspect={0.8}
          xLabel="sensibilidad (recall)"
          label={description}
          curves={[
            { f: () => prevalence, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
            { f: interpolate(pr.map((p) => p.x), pr.map((p) => p.y)), color: DATA_COLORS.secondary, width: 2.5, from: pr[0]?.x ?? 0 },
          ]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              <circle cx={x(tpr)} cy={y(values.precision)} r={7} fill={DATA_COLORS.text} stroke="var(--color-surface)" strokeWidth={2} />
              {/* The label sits clear of the dashed prevalence line, above it when the line is low and below it otherwise. */}
              <text x={x(0.05)} y={y(prevalence < 0.5 ? Math.min(0.95, prevalence + 0.1) : prevalence - 0.08)} fontSize={13} fill="var(--color-text)">{`AP = ${f3(ap)}`}</text>
            </g>
          )}
        </FunctionPlot>
      )}
      <ConfusionTable confusion={c} positiveLabel="Positivo" negativeLabel="Negativo" />
    </VizFrame>
  );
}
