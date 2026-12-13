import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { sampleHmm } from '../../../lib/stochastic/hmm.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './HMMViz.module.css';
import { HmmStrip, type StripRow } from './HmmStrip.tsx';
import { SCENARIO_OPTIONS, SCENARIOS, type ScenarioId } from './scenarios.ts';
import type { ModeConfig } from './schema.ts';
import { StateDiagram } from './StateDiagram.tsx';

/** Seconds a full sequence takes at 1x. */
const TARGET_SECONDS = 15;

interface ModelViewProps {
  config: ModeConfig<'modelo'>;
  title: string;
  seed: number;
}

/**
 * The generative mechanism of a hidden Markov model, one time step per
 * animation step: the hidden chain jumps between states following its
 * transition matrix and each state emits a symbol with its own law. With the
 * hidden states switched off, the strip shows only what an observer sees.
 */
export function ModelView({ config, title, seed: initialSeed }: ModelViewProps) {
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
        default: config.pasos ?? 40,
      },
      {
        type: 'toggle',
        key: 'mostrarEstados',
        label: 'Mostrar los estados ocultos',
        default: config.mostrarEstados ?? true,
      },
    ],
    [config.escenario, config.pasos, config.mostrarEstados],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number | boolean>;
  const scenario = SCENARIOS[values.escenario as ScenarioId];
  const length = Number(values.pasos);
  const showStates = Boolean(values.mostrarEstados);
  const seed = useSeed(initialSeed);
  const { model, states: stateNames, symbols, symbolNames } = scenario;

  const sample = useMemo(
    () => sampleHmm(model, length, new Random(seed.seed)),
    [model, length, seed.seed],
  );
  const { index, playback } = useStepTimeline({
    count: length,
    rate: Math.max(2, length / TARGET_SECONDS),
    resetKey: `${scenario.id}|${length}|${seed.seed}`,
  });
  const t = index;
  const state = t > 0 ? (sample.states[t - 1] ?? 0) : null;
  const previous = t > 1 ? (sample.states[t - 2] ?? 0) : null;
  const observation = t > 0 ? (sample.observations[t - 1] ?? 0) : null;
  const seenStates = sample.states.slice(0, t);
  const secondShare = t > 0 ? seenStates.filter((s) => s === 1).length / t : 0;
  const a01 = model.transition[0]?.[1] ?? 0;
  const a10 = model.transition[1]?.[0] ?? 0;
  const stationary = a01 / (a01 + a10);
  const switches = seenStates.reduce(
    (count, s, k) => (k > 0 && s !== seenStates[k - 1] ? count + 1 : count),
    0,
  );
  const meanStay = (i: number) => 1 / (1 - (model.transition[i]?.[i] ?? 0));
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header =
    state === null || observation === null
      ? `X_1 \\sim \\pi, \\qquad X_t \\mid X_{t-1} = i \\sim a_{i\\cdot}, \\qquad O_t \\mid X_t = j \\sim b_{j\\cdot}`
      : previous === null
        ? `P(X_1 = \\text{${stateNames[state]}}) \\, P(O_1 = ${symbols[observation]} \\mid X_1) = \\pi_{${state + 1}}\\, b_{${state + 1}}(${symbols[observation]}) = ${f(model.initial[state] ?? 0)} \\cdot ${f(model.emission[state]?.[observation] ?? 0)} = ${f((model.initial[state] ?? 0) * (model.emission[state]?.[observation] ?? 0), 4)}`
        : `a_{${previous + 1}${state + 1}}\\, b_{${state + 1}}(${symbols[observation]}) = ${f(model.transition[previous]?.[state] ?? 0, 2)} \\cdot ${f(model.emission[state]?.[observation] ?? 0)} = ${f((model.transition[previous]?.[state] ?? 0) * (model.emission[state]?.[observation] ?? 0), 4)}`;

  const rows: StripRow[] = [
    {
      label: 'Estado oculto',
      kind: 'state',
      values: sample.states.map((s) => (showStates ? s : null)),
    },
    {
      label: 'Observación',
      kind: 'symbol',
      values: sample.observations.map((_, k) => (showStates ? (sample.states[k] ?? null) : null)),
      texts: sample.observations.map((o) => symbols[o] ?? ''),
    },
  ];

  const description =
    `${scenario.label}. Paso ${t} de ${length}` +
    (state !== null && observation !== null
      ? `: el estado oculto es ${stateNames[state]} y emite ${symbolNames[observation]}.`
      : '.') +
    ` Hasta ahora el estado ${stateNames[1]} ocupa ${f(secondShare * 100, 1)} % del tiempo, contra ${f(stationary * 100, 1)} % a largo plazo, y hubo ${switches} cambios de estado.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Paso t', value: `${t} de ${length}` },
        {
          label: 'Estado oculto Xₜ',
          value: state === null ? 'sin iniciar' : (stateNames[state] ?? ''),
          color: state === null ? undefined : seriesColor(state),
        },
        {
          label: 'Observación Oₜ',
          value: observation === null ? 'sin iniciar' : (symbolNames[observation] ?? ''),
          color: DATA_COLORS.highlight,
        },
        {
          label: `Fracción del tiempo en ${stateNames[1]}`,
          value: `${f(secondShare * 100, 1)} %`,
        },
        { label: 'Fracción estacionaria a₁₂ / (a₁₂ + a₂₁)', value: `${f(stationary * 100, 1)} %` },
        { label: 'Cambios de estado', value: String(switches) },
        {
          label: 'Duración media en cada estado',
          value: `${f(meanStay(0), 1)} y ${f(meanStay(1), 1)} pasos`,
        },
      ]}
      legend={[
        ...stateNames.map((name, i) => ({
          label: `Estado ${name}`,
          color: seriesColor(i),
          shape: 'square' as const,
        })),
        { label: 'Paso actual', color: DATA_COLORS.highlight, shape: 'ring' as const },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Cadena oculta y leyes de emisión</p>
      <StateDiagram
        model={model}
        states={stateNames}
        symbols={symbols}
        active={showStates ? state : null}
        emitted={observation}
        label={`Diagrama del modelo: dos estados ocultos, ${stateNames.join(' y ')}, con sus probabilidades de transición y sus leyes de emisión.`}
      />
      <p className={styles.panelTitle}>
        {showStates ? 'Secuencia generada' : 'Lo que ve un observador: solo las emisiones'}
      </p>
      <HmmStrip
        rows={rows}
        length={length}
        shown={t}
        current={t > 0 ? t - 1 : null}
        label={description}
      />
    </VizFrame>
  );
}
