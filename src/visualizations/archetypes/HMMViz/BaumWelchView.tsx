import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { baumWelchStep, forward, sampleHmm, type Hmm } from '../../../lib/stochastic/hmm.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { RowBars } from '../MarkovAnalysis/RowBars.tsx';
import styles from './HMMViz.module.css';
import { SCENARIO_OPTIONS, SCENARIOS, type ScenarioId } from './scenarios.ts';
import type { ModeConfig } from './schema.ts';

/** Iterations shown per second at 1x. */
const ITERATIONS_PER_SECOND = 3;

interface BaumWelchViewProps {
  config: ModeConfig<'baum-welch'>;
  title: string;
  seed: number;
}

/** Largest absolute difference between two matrices of the same shape. */
function maxDifference(a: readonly number[][], b: readonly number[][]): number {
  let largest = 0;
  a.forEach((row, i) =>
    row.forEach((value, j) => {
      largest = Math.max(largest, Math.abs(value - (b[i]?.[j] ?? 0)));
    }),
  );
  return largest;
}

/**
 * Baum-Welch as expectation-maximization: from a rough starting model, each
 * iteration computes the expected visits and transitions of the hidden chain
 * with forward-backward and replaces the parameters by their expected
 * relative frequencies. The log-likelihood never decreases, and the estimated
 * matrices approach the ones that generated the data.
 */
export function BaumWelchView({ config, title, seed: initialSeed }: BaumWelchViewProps) {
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
        min: 50,
        max: 2000,
        step: 50,
        default: config.pasos ?? 1000,
      },
      {
        type: 'number',
        key: 'iteraciones',
        label: 'Iteraciones',
        symbol: 'K',
        min: 5,
        max: 200,
        step: 5,
        default: config.iteraciones ?? 40,
      },
    ],
    [config.escenario, config.pasos, config.iteraciones],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const scenario = SCENARIOS[values.escenario as ScenarioId];
  const length = Number(values.pasos);
  const iterations = Number(values.iteraciones);
  const seed = useSeed(initialSeed);
  const { model: truth, guess, states: stateNames, symbols } = scenario;

  const run = useMemo(() => {
    const sample = sampleHmm(truth, length, new Random(seed.seed));
    const models: Hmm[] = [guess];
    const logLikelihoods: number[] = [];
    let current = guess;
    for (let k = 0; k < iterations; k += 1) {
      const step = baumWelchStep(current, sample.observations);
      logLikelihoods.push(step.logLikelihood);
      current = step.model;
      models.push(current);
    }
    logLikelihoods.push(forward(current, sample.observations).logLikelihood);
    const trueLog = forward(truth, sample.observations).logLikelihood;
    return { models, logLikelihoods, trueLog };
  }, [truth, guess, length, iterations, seed.seed]);
  const { models, logLikelihoods, trueLog } = run;

  const { index, playback } = useStepTimeline({
    count: iterations,
    labels: Array.from({ length: iterations + 1 }, (_, k) =>
      k === 0 ? 'Modelo inicial' : `Iteración ${k}`,
    ),
    rate: ITERATIONS_PER_SECOND,
    resetKey: `${scenario.id}|${length}|${iterations}|${seed.seed}`,
  });
  const model = models[index] ?? guess;
  const logL = logLikelihoods[index] ?? 0;
  const gain = index > 0 ? logL - (logLikelihoods[index - 1] ?? 0) : 0;
  const transitionError = maxDifference(model.transition, truth.transition);
  const emissionError = maxDifference(model.emission, truth.emission);
  const f = (v: number, d = 3) => formatNumber(v, d);
  const a12 = model.transition[0]?.[1] ?? 0;
  const a21 = model.transition[1]?.[0] ?? 0;

  const header = `\\hat{a}_{12} = \\frac{\\sum_t \\xi_t(1, 2)}{\\sum_t \\gamma_t(1)} = ${f(a12)}, \\quad \\hat{a}_{21} = ${f(a21)}, \\qquad \\log L^{(${index})} = ${f(logL, 2)} \\;\\; (\\text{modelo real: } ${f(trueLog, 2)})`;

  const description =
    `${scenario.label}, ${length} observaciones. Iteración ${index} de ${iterations}: log-verosimilitud ${f(logL, 2)}` +
    (index > 0 ? `, que subió ${f(gain, 3)} respecto a la iteración anterior` : '') +
    `. La mayor diferencia con la matriz de transición real es ${f(transitionError)} y con la de emisión ${f(emissionError)}.`;

  const transitionRows = [0, 1].flatMap((i) => [
    model.transition[i] ?? [],
    truth.transition[i] ?? [],
  ]);
  const emissionRows = [0, 1].flatMap((i) => [model.emission[i] ?? [], truth.emission[i] ?? []]);
  const rowLabels = stateNames.flatMap((_, i) => [`Est. ${i + 1}`, `Real ${i + 1}`]);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Iteración', value: `${index} de ${iterations}` },
        { label: 'log-verosimilitud', value: f(logL, 2), color: DATA_COLORS.highlight },
        { label: 'Aumento en la última iteración', value: f(gain, 3) },
        {
          label: 'log-verosimilitud del modelo real',
          value: f(trueLog, 2),
          color: DATA_COLORS.secondary,
        },
        { label: 'â₁₂ / a₁₂ real', value: `${f(a12)} / ${f(truth.transition[0]?.[1] ?? 0)}` },
        { label: 'â₂₁ / a₂₁ real', value: `${f(a21)} / ${f(truth.transition[1]?.[0] ?? 0)}` },
        { label: 'Mayor error en transiciones', value: f(transitionError) },
        { label: 'Mayor error en emisiones', value: f(emissionError) },
      ]}
      legend={[
        { label: 'log-verosimilitud por iteración', color: DATA_COLORS.highlight, shape: 'line' },
        {
          label: 'log-verosimilitud del modelo real',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>log-verosimilitud en cada iteración</p>
      <SeriesChart
        series={[
          {
            points: logLikelihoods.slice(0, index + 1).map((y, k) => ({ x: k, y })),
            color: DATA_COLORS.highlight,
            width: 2.2,
            dots: true,
          },
          {
            points: [
              { x: 0, y: trueLog },
              { x: iterations, y: trueLog },
            ],
            color: DATA_COLORS.secondary,
            width: 1.4,
            dashed: true,
          },
        ]}
        xDomain={[0, iterations]}
        yDomain={[
          Math.min(...logLikelihoods, trueLog) - 2,
          Math.max(...logLikelihoods, trueLog) + 2,
        ]}
        label="log-verosimilitud de las observaciones bajo el modelo de cada iteración"
        xLabel="iteración"
        yLabel="log L"
        aspect={0.4}
        minHeight={200}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>
            Transiciones desde 1 = {stateNames[0]} y 2 = {stateNames[1]}
          </p>
          <RowBars
            rowLabels={rowLabels}
            rows={transitionRows}
            label={`Filas de la matriz de transición estimada en la iteración ${index} junto a las reales`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Leyes de emisión ({symbols.join(', ')})</p>
          <RowBars
            rowLabels={rowLabels}
            rows={emissionRows}
            label={`Leyes de emisión estimadas en la iteración ${index} junto a las reales`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
