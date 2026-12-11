import { useMemo } from 'react';
import { initialValues } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { ALGORITHMS } from './algorithms/index.ts';
import { PseudocodePanel } from './PseudocodePanel.tsx';
import { traceStates } from './traceStates.ts';
import type { AlgorithmStepperConfig } from './schema.ts';

const DEFAULT_RATE = 1.5;

/** Generic stepper: pseudocode with the current line, variables and a drawing of the state. */
export default function AlgorithmStepper({ params, title }: VisualizationProps) {
  const config = params as unknown as AlgorithmStepperConfig;
  const algorithm = ALGORITHMS[config.algoritmo];
  const definitions = useMemo(() => {
    const overrides = initialValues(algorithm.parameters, config.valores ?? {});
    return algorithm.parameters.map((definition) => ({
      ...definition,
      default: overrides[definition.key as keyof typeof overrides],
    })) as typeof algorithm.parameters;
  }, [algorithm, config.valores]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, unknown>;
  // The algorithms are pure state machines, so every state is computed up
  // front and the step index alone selects what is shown.
  const states = useMemo(() => traceStates(algorithm, values), [algorithm, values]);
  const labels = useMemo(
    () => states.map((state) => algorithm.describe(state as never)),
    [algorithm, states],
  );
  const { index, playback } = useStepTimeline({
    count: states.length - 1,
    labels,
    rate: config.ritmo ?? DEFAULT_RATE,
    resetKey: JSON.stringify(values),
  });
  const state = states[index] as never;

  const description = algorithm.describe(state);
  const variables = algorithm.variables(state);
  const Scene = algorithm.Scene;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={variables.map((variable) => ({ label: variable.name, value: variable.value }))}
      description={description}
    >
      <Scene state={state} values={values} label={description} />
      <PseudocodePanel lines={algorithm.pseudocode} active={algorithm.line(state)} />
      <p
        aria-hidden="true"
        style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}
      >
        {description}
      </p>
    </VizFrame>
  );
}
