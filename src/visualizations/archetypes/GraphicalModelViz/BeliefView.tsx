import { useMemo, useState } from 'react';
import { beliefPropagation, mrfExact } from '../../../lib/ml/graphical.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GraphDiagram } from './GraphDiagram.tsx';
import { pairwiseField, type FieldId } from './layouts.ts';

const ITERATIONS = 12;
const STEPS_PER_SECOND = 0.8;
const DEFAULT_COUPLING = 0.8;

interface BeliefViewProps {
  title: string;
  field: FieldId;
  coupling?: number;
}

/**
 * Sum-product belief propagation: every node sends each neighbor a message
 * that summarizes what the rest of the graph says about the neighbor. Each
 * step recomputes all messages at once. Messages on the edges are shown as
 * the probability they assign to the value 1. On a chain the beliefs become
 * exact after three rounds; on the cycle they settle on approximate values.
 */
export function BeliefView({ title, field, coupling = DEFAULT_COUPLING }: BeliefViewProps) {
  const [step, setStep] = useState(0);
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(ITERATIONS, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= ITERATIONS,
  });
  const { model, layout } = useMemo(() => pairwiseField(field, coupling), [field, coupling]);
  const states = useMemo(() => beliefPropagation(model, ITERATIONS), [model]);
  const exact = useMemo(() => mrfExact(model).marginals, [model]);
  const state = states[step] ?? states[0];
  const beliefs = state?.beliefs ?? {};
  const error = Math.max(...model.nodes.map((n) => Math.abs((beliefs[n] ?? 0) - (exact[n] ?? 0))));
  const description =
    `Iteración ${step}: ` +
    model.nodes
      .map(
        (n) =>
          `creencia de ${n} ${formatNumber(beliefs[n] ?? 0, 3)} contra ${formatNumber(exact[n] ?? 0, 3)} exacta`,
      )
      .join(', ') +
    `; mayor error ${formatNumber(error, 4)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Iteración', value: `${step} de ${ITERATIONS}` },
        ...model.nodes.map((n) => ({
          label: `Creencia de ${n} y valor exacto`,
          value: `${formatNumber(beliefs[n] ?? 0, 3)} y ${formatNumber(exact[n] ?? 0, 3)}`,
        })),
        { label: 'Mayor error', value: formatNumber(error, 4), color: DATA_COLORS.highlight },
      ]}
      legend={[
        { label: 'Creencia P(x = 1)', color: DATA_COLORS.primary },
        {
          label: 'Mensajes: probabilidad que asignan al valor 1',
          color: DATA_COLORS.text,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`m_{i\\to j}(x_j) \\propto \\sum_{x_i}\\phi_i(x_i)\\,\\psi(x_i, x_j)\\prod_{k \\in N(i)\\setminus j} m_{k\\to i}(x_i),\\quad b_i(x_i) \\propto \\phi_i(x_i)\\prod_{k \\in N(i)} m_{k\\to i}(x_i),\\quad t = ${step}`}
      />
      <GraphDiagram
        layout={layout}
        edges={model.edges.map(([from, to]) => ({
          from,
          to,
          label: `${formatNumber(state?.messages[`${from}>${to}`]?.[1] ?? 0.5, 2)} / ${formatNumber(state?.messages[`${to}>${from}`]?.[1] ?? 0.5, 2)}`,
        }))}
        directed={false}
        values={beliefs}
        captions={Object.fromEntries(model.nodes.map((n) => [n, formatNumber(beliefs[n] ?? 0, 3)]))}
        label={description}
        aspect={field === 'cadena' ? 0.32 : 0.62}
      />
    </VizFrame>
  );
}
