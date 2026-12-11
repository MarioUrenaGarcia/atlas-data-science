import { useState } from 'react';
import { allAssignments, mrfExact, mrfScore } from '../../../lib/ml/graphical.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GraphDiagram } from './GraphDiagram.tsx';
import { pairwiseField, type FieldId } from './layouts.ts';

/** Coupling J visited by the animation, from independence to strong agreement. */
const COUPLINGS = [0, 0.25, 0.5, 0.75, 1, 1.5, 2];
const STEPS_PER_SECOND = 0.7;

interface MrfViewProps {
  title: string;
  field: FieldId;
  coupling?: number;
}

/**
 * A pairwise Markov random field on four binary pixels. Each node has a local
 * preference (pixel a prefers 1, pixel d prefers 0) and each edge rewards
 * neighbors that agree with weight e^J. With J = 0 the pixels are independent;
 * as J grows, agreement spreads and the marginals approach each other.
 */
export function MrfView({ title, field, coupling }: MrfViewProps) {
  const first =
    coupling === undefined
      ? 0
      : Math.max(
          0,
          COUPLINGS.findIndex((c) => c >= coupling),
        );
  const [step, setStep] = useState(first);
  const last = COUPLINGS.length - 1;
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(last, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= last,
  });
  const J = COUPLINGS[step] ?? 0;
  const { model, layout } = pairwiseField(field, J);
  const { partition, marginals } = mrfExact(model);
  const all1 = mrfScore(model, { a: 1, b: 1, c: 1, d: 1 }) / partition;
  const all0 = mrfScore(model, { a: 0, b: 0, c: 0, d: 0 }) / partition;
  const states = allAssignments(model.nodes).length;
  const description =
    `Acoplamiento J = ${formatNumber(J, 2)}: Z = ${formatNumber(partition, 2)}; ` +
    model.nodes.map((n) => `P(${n} = 1) = ${formatNumber(marginals[n] ?? 0, 3)}`).join(', ') +
    `; P(todos 1) = ${formatNumber(all1, 3)} y P(todos 0) = ${formatNumber(all0, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Acoplamiento J', value: formatNumber(J, 2) },
        { label: 'Función de partición Z', value: formatNumber(partition, 2) },
        ...model.nodes.map((n) => ({
          label: `P(${n} = 1)`,
          value: formatNumber(marginals[n] ?? 0, 3),
        })),
        {
          label: 'P(todos iguales a 1)',
          value: formatNumber(all1, 3),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[{ label: 'Probabilidad de que el pixel valga 1', color: DATA_COLORS.primary }]}
      description={description}
    >
      <FormulaLine
        tex={`P(\\mathbf{x}) = \\frac{1}{Z}\\prod_i \\phi_i(x_i)\\prod_{(i,j)} e^{J\\,[x_i = x_j] - J\\,[x_i \\ne x_j]},\\quad J = ${formatNumber(J, 2)},\\quad Z = \\sum_{${states}\\ \\text{estados}} = ${formatNumber(partition, 2)}`}
      />
      <GraphDiagram
        layout={layout}
        edges={model.edges.map(([from, to]) => ({ from, to }))}
        directed={false}
        values={marginals}
        captions={Object.fromEntries(
          model.nodes.map((n) => [n, formatNumber(marginals[n] ?? 0, 3)]),
        )}
        label={description}
        aspect={field === 'cadena' ? 0.3 : 0.62}
      />
    </VizFrame>
  );
}
