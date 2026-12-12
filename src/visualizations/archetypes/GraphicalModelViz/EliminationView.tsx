import { useState } from 'react';
import {
  posteriorMarginals,
  variableElimination,
  type Assignment,
} from '../../../lib/ml/graphical.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GraphDiagram } from './GraphDiagram.tsx';
import styles from './GraphicalModelViz.module.css';
import { NETWORKS, networkEdges, type NetworkId } from './layouts.ts';

const STEPS_PER_SECOND = 0.5;

interface EliminationViewProps {
  title: string;
  network: NetworkId;
  query: string;
  evidence: Assignment;
  order: readonly string[];
}

/**
 * Variable elimination: instead of summing the whole joint table, the hidden
 * variables are summed out one at a time. Each step multiplies only the
 * factors that mention the variable and sums it out, leaving a smaller
 * factor. The table lists the steps; the eliminated nodes fade in the graph.
 */
export function EliminationView({ title, network, query, evidence, order }: EliminationViewProps) {
  const { nodes, layout, names } = NETWORKS[network];
  const result = variableElimination(nodes, query, evidence, order);
  const [step, setStep] = useState(0);
  const last = result.steps.length;
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(last, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= last,
  });
  const done = result.steps.slice(0, step);
  const eliminated = new Set(done.map((s) => s.variable));
  const exact = posteriorMarginals(nodes, evidence).marginals[query] ?? 0;
  const finished = step >= last;
  const name = (id: string) => names[id] ?? id;
  const evidenceTex = Object.entries(evidence)
    .map(([id, v]) => `\\text{${id}}{=}${v}`)
    .join(',\\ ');
  const description =
    `Consulta P(${name(query)} = 1 | ${Object.entries(evidence)
      .map(([id, v]) => `${name(id)} = ${v}`)
      .join(', ')}). ` +
    (done.length > 0
      ? done
          .map(
            (s) =>
              `Al eliminar ${name(s.variable)} se multiplican factores sobre ${s.involved.map(name).join(', ')}, con ${s.productSize} entradas, y queda un factor sobre ${s.result.map(name).join(', ') || 'ninguna variable'}`,
          )
          .join('. ') + '.'
      : 'Aún no se elimina ninguna variable.') +
    (finished
      ? ` Resultado ${formatNumber(result.probability, 4)}, igual a la enumeración, ${formatNumber(exact, 4)}.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Pasos hechos', value: `${step} de ${last}` },
        {
          label: 'Entradas del mayor producto',
          value: String(Math.max(0, ...done.map((s) => s.productSize))),
        },
        {
          label: `P(${name(query)} = 1 | e)`,
          value: finished ? formatNumber(result.probability, 4) : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Por enumeración', value: formatNumber(exact, 4) },
      ]}
      legend={[
        { label: 'Variable consultada', color: DATA_COLORS.highlight },
        { label: 'Variable observada', color: DATA_COLORS.text },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(\\text{${query}} \\mid ${evidenceTex}) \\propto \\sum_{${order.map((v) => `\\text{${v}}`).join(',\\,')}} \\prod_i P(X_i \\mid \\mathrm{pa}(X_i))${finished ? ` = ${formatNumber(result.probability, 4)}` : ''}`}
      />
      <div className={styles.pair}>
        <GraphDiagram
          layout={layout}
          edges={networkEdges(nodes).map(([from, to]) => ({
            from,
            to,
            faded: eliminated.has(from) || eliminated.has(to),
          }))}
          directed
          names={names}
          observed={new Set(Object.keys(evidence))}
          emphasized={new Set([query])}
          label={description}
        />
        <div
          className={styles.scroll}
          tabIndex={0}
          role="region"
          aria-label="Pasos de la eliminación"
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Paso</th>
                <th>Se elimina</th>
                <th>Producto sobre</th>
                <th>Entradas</th>
                <th>Queda</th>
              </tr>
            </thead>
            <tbody>
              {result.steps.map((s, i) => (
                <tr key={s.variable} className={i < step ? undefined : styles.blocked}>
                  <td>{i + 1}</td>
                  <td>{name(s.variable)}</td>
                  <td>{s.involved.map(name).join(', ')}</td>
                  <td>{s.productSize}</td>
                  <td>{s.result.map(name).join(', ') || 'constante'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </VizFrame>
  );
}
