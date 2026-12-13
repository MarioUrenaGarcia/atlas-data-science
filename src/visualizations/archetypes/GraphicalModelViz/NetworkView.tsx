import { useState } from 'react';
import { posteriorMarginals, type Assignment } from '../../../lib/ml/graphical.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GraphDiagram } from './GraphDiagram.tsx';
import { NETWORKS, networkEdges, type NetworkId } from './layouts.ts';

const STEPS_PER_SECOND = 0.5;

interface NetworkViewProps {
  title: string;
  network: NetworkId;
  evidences: readonly Assignment[];
}

/**
 * Inference in a Bayesian network: each node shows P(node = 1 | evidence) as a
 * fill level. The animation starts without evidence and then applies each
 * evidence set of the list; observed nodes get a dark ring. Evidence flows
 * both ways along the arrows, from causes to effects and back.
 */
export function NetworkView({ title, network, evidences }: NetworkViewProps) {
  const { nodes, layout, names } = NETWORKS[network];
  const stages: readonly Assignment[] = [{}, ...evidences];
  const [step, setStep] = useState(0);
  const last = stages.length - 1;
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(last, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= last,
  });
  const evidence = stages[step] ?? {};
  const { marginals, evidenceProbability } = posteriorMarginals(nodes, evidence);
  const observed = new Set(Object.keys(evidence));
  const hidden = nodes.map((n) => n.id).filter((id) => !observed.has(id));
  const evidenceText =
    Object.entries(evidence)
      .map(([id, v]) => `${names[id] ?? id} = ${v}`)
      .join(', ') || 'ninguna';
  const description =
    `Evidencia: ${evidenceText}. ` +
    hidden
      .map((id) => `P(${names[id] ?? id} = 1) = ${formatNumber(marginals[id] ?? 0, 3)}`)
      .join(', ') +
    '.';
  const evidenceTex = Object.entries(evidence)
    .map(([id, v]) => `\\text{${id}}{=}${v}`)
    .join(',\\ ');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Evidencia', value: evidenceText },
        { label: 'P(evidencia)', value: formatNumber(evidenceProbability, 4) },
        ...hidden.map((id) => ({
          label: `P(${names[id] ?? id} = 1 | e)`,
          value: formatNumber(marginals[id] ?? 0, 3),
        })),
      ]}
      legend={[
        { label: 'Probabilidad de que la variable valga 1', color: DATA_COLORS.primary },
        { label: 'Variable observada', color: DATA_COLORS.text },
      ]}
      description={description}
    >
      <FormulaLine
        tex={
          evidenceTex
            ? `P(X \\mid ${evidenceTex}) = \\frac{P(X, ${evidenceTex})}{P(${evidenceTex})},\\quad P(${evidenceTex}) = ${formatNumber(evidenceProbability, 4)}`
            : `P(X_1, \\dots, X_n) = \\prod_i P(X_i \\mid \\mathrm{pa}(X_i)),\\quad \\text{sin evidencia}`
        }
      />
      <GraphDiagram
        layout={layout}
        edges={networkEdges(nodes).map(([from, to]) => ({ from, to }))}
        directed
        names={names}
        values={marginals}
        captions={Object.fromEntries(
          nodes.map((n) => [n.id, formatNumber(marginals[n.id] ?? 0, 3)]),
        )}
        observed={observed}
        label={description}
      />
    </VizFrame>
  );
}
