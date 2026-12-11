import { useState } from 'react';
import { allAssignments, jointProbability } from '../../../lib/ml/graphical.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GraphDiagram } from './GraphDiagram.tsx';
import { NETWORKS, networkEdges, type NetworkId } from './layouts.ts';

const STEPS_PER_SECOND = 0.7;

interface FactorizationViewProps {
  title: string;
  network: NetworkId;
}

/**
 * A graphical model factorizes a joint distribution into small local pieces.
 * The animation walks through every joint assignment; for each one the header
 * multiplies one entry from each conditional table. The readouts compare the
 * number of free parameters of the full joint table with that of the network.
 */
export function FactorizationView({ title, network }: FactorizationViewProps) {
  const { nodes, layout, names } = NETWORKS[network];
  const ids = nodes.map((n) => n.id);
  const assignments = allAssignments(ids);
  const [step, setStep] = useState(0);
  const playback = usePlayback({
    step: () => setStep((value) => (value + 1) % assignments.length),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
  });
  const values = assignments[step] ?? {};
  const factors = nodes.map((node) => {
    const index = node.parents.reduce((s, p) => s * 2 + (values[p] ?? 0), 0);
    const p1 = node.cpt[index] ?? 0;
    return values[node.id] === 1 ? p1 : 1 - p1;
  });
  const joint = jointProbability(nodes, values);
  const fullParameters = 2 ** ids.length - 1;
  const networkParameters = nodes.reduce((s, n) => s + 2 ** n.parents.length, 0);
  const condTex = (i: number) => {
    const node = nodes[i];
    if (!node) return '';
    const v = values[node.id] ?? 0;
    const given = node.parents.map((p) => `${p}{=}${values[p] ?? 0}`).join(', ');
    return `P(\\text{${node.id}}{=}${v}${given ? ` \\mid \\text{${given}}` : ''})`;
  };
  const description =
    `Asignación ${ids.map((id) => `${names[id] ?? id} = ${values[id] ?? 0}`).join(', ')}: ` +
    `probabilidad conjunta ${formatNumber(joint, 4)}, producto de ${factors.map((f) => formatNumber(f, 2)).join(' × ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Asignación', value: `${step + 1} de ${assignments.length}` },
        {
          label: 'Probabilidad conjunta',
          value: formatNumber(joint, 4),
          color: DATA_COLORS.highlight,
        },
        { label: 'Parámetros de la tabla completa', value: String(fullParameters) },
        { label: 'Parámetros de la red', value: String(networkParameters) },
      ]}
      legend={[
        { label: 'Variable que vale 1 en la asignación actual', color: DATA_COLORS.primary },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(\\text{${ids.join(', ')}}) = ${factors.map((f) => formatNumber(f, 2)).join(' \\cdot ')} = ${formatNumber(joint, 4)}`}
      />
      <FormulaLine tex={nodes.map((_, i) => condTex(i)).join(' \\cdot ')} />
      <GraphDiagram
        layout={layout}
        edges={networkEdges(nodes).map(([from, to]) => ({ from, to }))}
        directed
        names={names}
        values={Object.fromEntries(ids.map((id) => [id, values[id] ?? 0]))}
        captions={Object.fromEntries(ids.map((id) => [id, String(values[id] ?? 0)]))}
        label={description}
      />
    </VizFrame>
  );
}
