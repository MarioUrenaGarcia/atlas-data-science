import { useState } from 'react';
import { dSeparation, SPRINKLER, type Junction } from '../../../lib/ml/graphical.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GraphDiagram } from './GraphDiagram.tsx';
import styles from './GraphicalModelViz.module.css';
import { NETWORKS, networkEdges } from './layouts.ts';

const STEPS_PER_SECOND = 0.4;

const JUNCTION_NAME: Readonly<Record<Junction, string>> = {
  cadena: 'cadena',
  bifurcacion: 'bifurcación',
  colisionador: 'colisionador',
};

interface SeparationViewProps {
  title: string;
  x: string;
  y: string;
  conditions: readonly (readonly string[])[];
}

/**
 * d-separation in the sprinkler network: every path between two nodes is
 * checked node by node. A chain or a fork blocks when its middle node is
 * observed; a collider blocks unless it or a descendant is observed. The
 * animation cycles through conditioning sets; blocked paths fade.
 */
export function SeparationView({ title, x, y, conditions }: SeparationViewProps) {
  const { layout, names } = NETWORKS.aspersor;
  const edges = networkEdges(SPRINKLER);
  const dag = { nodes: SPRINKLER.map((n) => n.id), edges };
  const [step, setStep] = useState(0);
  const playback = usePlayback({
    step: () => setStep((value) => (value + 1) % conditions.length),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
  });
  const given = conditions[step] ?? [];
  const result = dSeparation(dag, x, y, given);
  const name = (id: string) => names[id] ?? id;
  const openEdges = new Set(
    result.paths
      .filter((p) => !p.blocked)
      .flatMap((p) => p.path.slice(1).map((n, i) => [p.path[i], n].sort().join('|'))),
  );
  const givenText = given.length > 0 ? given.map(name).join(', ') : 'nada';
  const description =
    `${name(x)} y ${name(y)} dado ${givenText}: ${result.separated ? 'd-separados, todos los caminos están bloqueados' : 'no d-separados, hay un camino abierto'}. ` +
    result.paths
      .map(
        (p) =>
          `${p.path.map(name).join(', ')}: ${p.junctions.map((j) => `${JUNCTION_NAME[j.kind]} en ${name(j.node)} ${j.blocks ? 'bloquea' : 'deja pasar'}`).join('; ')}`,
      )
      .join('. ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Condicionado en', value: givenText },
        { label: 'Caminos', value: String(result.paths.length) },
        { label: 'Caminos abiertos', value: String(result.paths.filter((p) => !p.blocked).length) },
        {
          label: 'Resultado',
          value: result.separated ? 'd-separados' : 'conectados',
          color: result.separated ? DATA_COLORS.primary : DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Arista de un camino abierto', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Variable observada', color: DATA_COLORS.text },
      ]}
      description={description}
      graphic="svg"
    >
      <FormulaLine
        tex={`\\text{${x}} ${result.separated ? '\\perp\\!\\!\\!\\perp' : '\\not\\perp\\!\\!\\!\\perp'} \\text{${y}} \\mid ${given.length > 0 ? `\\{\\text{${given.join(', ')}}\\}` : '\\varnothing'}`}
      />
      <div className={styles.pair}>
        <GraphDiagram
          layout={layout}
          edges={edges.map(([from, to]) => ({
            from,
            to,
            emphasized: openEdges.has([from, to].sort().join('|')),
          }))}
          directed
          names={names}
          observed={new Set(given)}
          emphasized={new Set([x, y])}
          label={description}
        />
        <ul className={styles.paths}>
          {result.paths.map((p, i) => (
            <li key={i} className={p.blocked ? styles.blocked : styles.open}>
              <strong>{p.path.map(name).join(', ')}</strong>
              <span>{p.blocked ? 'bloqueado' : 'abierto'}</span>
              <ul>
                {p.junctions.map((j) => (
                  <li key={j.node}>
                    {JUNCTION_NAME[j.kind]} en {name(j.node)}: {j.blocks ? 'bloquea' : 'deja pasar'}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </VizFrame>
  );
}
