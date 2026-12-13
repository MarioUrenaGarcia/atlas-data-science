import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  agreement,
  backward,
  forward,
  pointwiseArgmax,
  sampleHmm,
  smoothed,
} from '../../../lib/stochastic/hmm.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './HMMViz.module.css';
import { HmmStrip, type StripRow } from './HmmStrip.tsx';
import { SCENARIO_OPTIONS, SCENARIOS, type ScenarioId } from './scenarios.ts';
import type { ModeConfig } from './schema.ts';

/** Seconds the two passes take at 1x. */
const TARGET_SECONDS = 20;

interface ForwardBackwardViewProps {
  config: ModeConfig<'forward-backward'>;
  title: string;
  seed: number;
}

/**
 * The forward-backward algorithm in two passes. The forward pass runs left
 * to right and gives the filtered probability P(X_t | o_1..o_t), which only
 * uses the past; the backward pass runs right to left and turns it into the
 * smoothed probability P(X_t | o_1..o_T), which also uses the future. Both are
 * drawn against the true hidden states.
 */
export function ForwardBackwardView({
  config,
  title,
  seed: initialSeed,
}: ForwardBackwardViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'escenario',
        label: 'Escenario',
        options: SCENARIO_OPTIONS,
        default: config.escenario ?? 'casino',
      },
      {
        type: 'number',
        key: 'pasos',
        label: 'Observaciones',
        symbol: 'T',
        min: 10,
        max: 120,
        step: 1,
        default: config.pasos ?? 60,
      },
    ],
    [config.escenario, config.pasos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const scenario = SCENARIOS[values.escenario as ScenarioId];
  const length = Number(values.pasos);
  const seed = useSeed(initialSeed);
  const { model, states: stateNames, symbols } = scenario;

  const result = useMemo(() => {
    const sample = sampleHmm(model, length, new Random(seed.seed));
    const fwd = forward(model, sample.observations);
    const beta = backward(model, sample.observations, fwd.scales);
    const gamma = smoothed(fwd.alpha, beta);
    return { sample, fwd, beta, gamma };
  }, [model, length, seed.seed]);
  const { sample, fwd, beta, gamma } = result;

  const labels = useMemo(
    () => [
      'Inicio',
      ...Array.from({ length }, (_, k) => `Hacia adelante, t = ${k + 1}`),
      ...Array.from({ length }, (_, k) => `Hacia atrás, t = ${length - k}`),
    ],
    [length],
  );
  const { index, playback } = useStepTimeline({
    count: 2 * length,
    labels,
    rate: Math.max(2, (2 * length) / TARGET_SECONDS),
    resetKey: `${scenario.id}|${length}|${seed.seed}`,
  });
  const forwardDone = Math.min(index, length);
  const backwardDone = Math.max(0, index - length);
  const inBackward = index > length;
  // Time currently being computed, 1-based.
  const t = inBackward ? length - backwardDone + 1 : forwardDone;
  const firstSmoothed = length - backwardDone + 1;

  const filtered = fwd.alpha.map((row) => row[1] ?? 0);
  const smooth = gamma.map((row) => row[1] ?? 0);
  const truth = sample.states;
  const filteredGuess = pointwiseArgmax(fwd.alpha);
  const smoothedGuess = pointwiseArgmax(gamma);
  const filteredHits = agreement(filteredGuess.slice(0, forwardDone), truth.slice(0, forwardDone));
  const smoothedHits = agreement(
    smoothedGuess.slice(firstSmoothed - 1),
    truth.slice(firstSmoothed - 1),
  );
  const logLikelihood = fwd.scales.slice(0, forwardDone).reduce((sum, c) => sum + Math.log(c), 0);
  const f = (v: number, d = 3) => formatNumber(v, d);
  const name2 = stateNames[1] ?? '';

  const at = Math.max(1, t);
  const o = sample.observations[at - 1] ?? 0;
  const alphaPrev = fwd.alpha[at - 2];
  const predicted = alphaPrev
    ? [0, 1].map((j) =>
        alphaPrev.reduce((sum, a, i) => sum + a * (model.transition[i]?.[j] ?? 0), 0),
      )
    : model.initial;
  const header =
    index === 0
      ? `\\alpha_t(j) = P(X_t = j \\mid o_{1:t}) \\propto b_j(o_t) \\sum_i \\alpha_{t-1}(i)\\, a_{ij}, \\qquad \\gamma_t(j) \\propto \\alpha_t(j)\\, \\beta_t(j)`
      : inBackward
        ? `\\gamma_{${t}}(2) = \\frac{\\alpha_{${t}}(2)\\,\\beta_{${t}}(2)}{\\sum_i \\alpha_{${t}}(i)\\,\\beta_{${t}}(i)} = \\frac{${f(fwd.alpha[t - 1]?.[1] ?? 0)} \\cdot ${f(beta[t - 1]?.[1] ?? 0)}}{${f((fwd.alpha[t - 1]?.[0] ?? 0) * (beta[t - 1]?.[0] ?? 0) + (fwd.alpha[t - 1]?.[1] ?? 0) * (beta[t - 1]?.[1] ?? 0))}} = ${f(smooth[t - 1] ?? 0)}`
        : `\\alpha_{${t}}(2) = \\frac{b_2(${symbols[o]})\\, \\hat{p}_2}{\\sum_j b_j(${symbols[o]})\\, \\hat{p}_j} = \\frac{${f(model.emission[1]?.[o] ?? 0)} \\cdot ${f(predicted[1] ?? 0)}}{${f((model.emission[0]?.[o] ?? 0) * (predicted[0] ?? 0) + (model.emission[1]?.[o] ?? 0) * (predicted[1] ?? 0))}} = ${f(filtered[t - 1] ?? 0)}`;

  const rows: StripRow[] = [
    { label: 'Estado real', kind: 'state', values: truth },
    {
      label: 'Observación',
      kind: 'symbol',
      values: truth.map(() => null),
      texts: sample.observations.map((v) => symbols[v] ?? ''),
    },
    {
      label: 'Filtrada',
      kind: 'probability',
      values: filtered.map((p, k) => (k < forwardDone ? p : null)),
    },
    {
      label: 'Suavizada',
      kind: 'probability',
      values: smooth.map((p, k) => (inBackward && k >= firstSmoothed - 1 ? p : null)),
    },
  ];

  const series = [
    {
      points: truth.map((s, k) => ({ x: k + 1, y: s })),
      color: DATA_COLORS.neutral,
      width: 1.2,
      step: true,
      dashed: true,
    },
    {
      points: filtered.slice(0, forwardDone).map((p, k) => ({ x: k + 1, y: p })),
      color: seriesColor(0),
      width: 1.8,
    },
    {
      points: smooth
        .map((p, k) => ({ x: k + 1, y: p }))
        .filter((point) => inBackward && point.x >= firstSmoothed),
      color: seriesColor(1),
      width: 2.4,
    },
  ];

  const description =
    index === 0
      ? `${scenario.label}: ${length} observaciones listas para las dos pasadas.`
      : inBackward
        ? `Pasada hacia atrás en t = ${t}: la probabilidad suavizada de ${name2} es ${f(smooth[t - 1] ?? 0)}, contra ${f(filtered[t - 1] ?? 0)} filtrada. ` +
          `Desde t = ${t} hasta el final, la suavizada acierta el estado real en ${f(smoothedHits * 100, 1)} % de los pasos.`
        : `Pasada hacia adelante en t = ${t}: la probabilidad filtrada de ${name2} es ${f(filtered[t - 1] ?? 0)}. ` +
          `La filtrada acierta el estado real en ${f(filteredHits * 100, 1)} % de los pasos hasta ahora; log-verosimilitud ${f(logLikelihood, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        {
          label: 'Pasada',
          value: index === 0 ? 'sin iniciar' : inBackward ? 'hacia atrás' : 'hacia adelante',
        },
        { label: 'Tiempo t', value: String(t) },
        {
          label: `Filtrada P(Xₜ = ${name2} | o₁..ₜ)`,
          value: t > 0 ? f(filtered[t - 1] ?? 0) : 'sin calcular',
          color: seriesColor(0),
        },
        {
          label: `Suavizada P(Xₜ = ${name2} | o₁..T)`,
          value: inBackward ? f(smooth[t - 1] ?? 0) : 'sin calcular',
          color: seriesColor(1),
        },
        { label: 'log P(o₁..ₜ)', value: f(logLikelihood, 2) },
        { label: 'Aciertos de la filtrada', value: `${f(filteredHits * 100, 1)} %` },
        {
          label: 'Aciertos de la suavizada',
          value: inBackward ? `${f(smoothedHits * 100, 1)} %` : 'sin calcular',
        },
      ]}
      legend={[
        { label: `Estado real (1 = ${name2})`, color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Probabilidad filtrada', color: seriesColor(0), shape: 'line' },
        { label: 'Probabilidad suavizada', color: seriesColor(1), shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <HmmStrip
        rows={rows}
        length={length}
        shown={length}
        current={t > 0 ? t - 1 : null}
        label={description}
      />
      <p className={styles.panelTitle}>Probabilidad de {name2} en cada tiempo</p>
      <SeriesChart
        series={series}
        xDomain={[1, length]}
        yDomain={[-0.05, 1.05]}
        label={`Probabilidad filtrada y suavizada de ${name2} contra el estado real`}
        xLabel="tiempo t"
        yLabel={`P(Xₜ = ${name2})`}
        aspect={0.42}
        minHeight={220}
      />
    </VizFrame>
  );
}
