import { useMemo } from 'react';
import {
  brierScore,
  expectedCalibrationError,
  isotonicRegression,
  logLoss,
  plattScaling,
  reliabilityBins,
} from '../../../lib/ml/metrics.ts';
import { sigmoid } from '../../../lib/ml/classifiers.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { MetricThresholdConfig } from './schema.ts';

type MethodId = 'ninguno' | 'platt' | 'isotonica';
type ModelId = 'calibrado' | 'sobreconfiado' | 'subconfiado';

/** Factor applied to the log odds of the true probability: above 1 overconfident, below 1 underconfident. */
const SHARPNESS: Record<ModelId, number> = { calibrado: 1, sobreconfiado: 2.5, subconfiado: 0.4 };
const MODEL_LABELS: Record<ModelId, string> = {
  calibrado: 'bien calibrado',
  sobreconfiado: 'sobreconfiado',
  subconfiado: 'subconfiado',
};
const METHOD_LABELS: Record<MethodId, string> = {
  ninguno: 'sin recalibrar',
  platt: 'escalamiento de Platt',
  isotonica: 'regresión isotónica',
};
const f3 = (x: number) => formatNumber(x, 3);
/** Evaluation cases shown after a restart, and batches per full replay. */
const START_CASES = 40;
const BATCHES = 30;
const BATCHES_PER_SECOND = 4;

interface CalibrationViewProps {
  config: MetricThresholdConfig;
  conceptId: string;
  title: string;
}

/**
 * Calibration: a model is calibrated when, among the cases it scores 0.7,
 * about 70 % are positive. The reliability diagram plots the observed
 * frequency against the predicted probability by bins; overconfident
 * models fall below the diagonal at the top and above it at the bottom.
 * Platt scaling and isotonic regression, fitted on one half of the data
 * and evaluated on the other, bring the points back to the diagonal.
 */
export function CalibrationView({ config, conceptId, title }: CalibrationViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'modelo',
        label: 'Modelo sin recalibrar',
        options: (Object.keys(MODEL_LABELS) as ModelId[]).map((id) => ({ value: id, label: MODEL_LABELS[id] })),
        default: config.modelo ?? 'sobreconfiado',
      },
      {
        type: 'select' as const,
        key: 'metodo',
        label: 'Recalibración',
        options: (Object.keys(METHOD_LABELS) as MethodId[]).map((id) => ({ value: id, label: METHOD_LABELS[id] })),
        default: config.metodo ?? 'ninguno',
      },
      num('n', 'Casos (la mitad ajusta la recalibración)', 'n', 200, 4000, 100, initial.n ?? 2000, 0),
      num('bins', 'Intervalos del diagrama', 'B', 5, 20, 1, initial.bins ?? 10, 0),
    ],
    [config.modelo, config.metodo, initial.n, initial.bins],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const model = v.modelo as ModelId;
  const method = v.metodo as MethodId;
  const n = Number(v.n);
  const bins = Number(v.bins);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    const k = SHARPNESS[model];
    return Array.from({ length: n }, () => {
      const s = random.normal(0, 1.5);
      const label = random.uniform() < sigmoid(s) ? 1 : 0;
      return { raw: sigmoid(k * s), label };
    });
  }, [seed.seed, n, model]);
  const half = Math.floor(n / 2);
  const fitPart = data.slice(0, half);
  const allEval = data.slice(half);
  // The view opens with every evaluation case; a restart replays them in batches so the
  // reliability points can be seen settling as cases accumulate.
  const [shown, setShown] = useResettableState(`${seed.seed}|${n}|${model}|${method}|${bins}`, () => allEval.length);
  const evalPart = allEval.slice(0, Math.min(shown, allEval.length));
  const batch = Math.max(1, Math.ceil(allEval.length / BATCHES));
  const playback = usePlayback({
    step: () => setShown((c) => Math.min(allEval.length, c + batch)),
    reset: () => setShown(() => Math.min(START_CASES, allEval.length)),
    rate: BATCHES_PER_SECOND,
    done: shown >= allEval.length,
    autoplay: false,
  });
  const mapping = useMemo(() => {
    if (method === 'platt') {
      // Platt works on the raw log odds so that a calibrated model is a fixed point.
      const logit = (p: number) => Math.log(Math.max(1e-12, p) / Math.max(1e-12, 1 - p));
      const fit = plattScaling(fitPart.map((d) => logit(d.raw)), fitPart.map((d) => d.label));
      return { map: (p: number) => fit.map(logit(p)), text: `\\hat p = \\frac{1}{1 + e^{${f3(fit.a)}\\,\\text{logit}(p) + ${f3(fit.b)}}}` };
    }
    if (method === 'isotonica') {
      const iso = isotonicRegression(fitPart.map((d) => d.raw), fitPart.map((d) => d.label));
      return { map: iso.map, text: `\\hat p = g(p),\\ g \\text{ escalonada no decreciente con } ${iso.steps.length} \\text{ escalones}` };
    }
    return { map: (p: number) => p, text: '\\hat p = p' };
  }, [method, fitPart]);
  const probs = evalPart.map((d) => mapping.map(d.raw));
  const labels = evalPart.map((d) => d.label);
  const rawProbs = evalPart.map((d) => d.raw);
  const diagram = reliabilityBins(probs, labels, bins);
  const ece = expectedCalibrationError(diagram);
  const rawEce = expectedCalibrationError(reliabilityBins(rawProbs, labels, bins));
  const ll = logLoss(probs, labels);
  const brier = brierScore(probs, labels);
  const maxCount = Math.max(1, ...diagram.map((b) => b.count));
  const description =
    `Modelo ${MODEL_LABELS[model]}, ${METHOD_LABELS[method]}, evaluado en ${evalPart.length} casos. ` +
    `Error de calibración esperado ${f3(ece)} (sin recalibrar ${f3(rawEce)}), pérdida logarítmica ${f3(ll)} y puntuación de Brier ${f3(brier)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Error de calibración esperado', value: f3(ece), color: DATA_COLORS.secondary },
        { label: 'Sin recalibrar', value: f3(rawEce) },
        { label: 'Pérdida logarítmica', value: f3(ll) },
        { label: 'Puntuación de Brier', value: f3(brier) },
        { label: 'Casos de ajuste / evaluación', value: `${fitPart.length} / ${evalPart.length} de ${allEval.length}` },
      ]}
      legend={[
        { label: 'Frecuencia observada por intervalo', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Calibración perfecta', color: DATA_COLORS.muted, shape: 'dashed' as const },
        { label: 'Recalibración aplicada', color: DATA_COLORS.primary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={`${mapping.text},\\quad \\text{ECE} = \\sum_{b} \\frac{n_b}{n}\\,\\lvert \\bar p_b - \\bar y_b \\rvert = ${f3(ece)}`} />
      <FunctionPlot
        xDomain={[0, 1]}
        yDomain={[0, 1]}
        aspect={0.8}
        xLabel="probabilidad predicha"
        label={description}
        curves={[
          { f: (x) => x, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
          ...(method === 'ninguno' ? [] : [{ f: mapping.map, color: DATA_COLORS.primary, width: 1.8, from: 0.001, to: 0.999 }]),
        ]}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {diagram
              .filter((b) => b.count > 0)
              .map((b, i) => (
                <g key={i}>
                  <line x1={x(b.meanPredicted)} x2={x(b.meanPredicted)} y1={y(b.meanPredicted)} y2={y(b.observed)} stroke={DATA_COLORS.secondary} strokeOpacity={0.5} />
                  <circle cx={x(b.meanPredicted)} cy={y(b.observed)} r={3 + 7 * Math.sqrt(b.count / maxCount)} fill={DATA_COLORS.secondary} fillOpacity={0.8} />
                </g>
              ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
