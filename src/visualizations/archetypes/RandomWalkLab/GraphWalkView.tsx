import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  adjacencyFromEdges,
  graphDegrees,
  graphStationary,
  graphWalkStep,
} from '../../../lib/stochastic/walks.ts';
import { totalVariation } from '../../../lib/stochastic/markov.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import type { WalkGraphId } from './schema.ts';
import { WALK_GRAPH_IDS } from './schema.ts';
import styles from './RandomWalkLab.module.css';

const STEPS_PER_SECOND = 4;
const MAX_STEPS = 5000;

interface GraphSpec {
  label: string;
  nodes: readonly (readonly [number, number])[];
  edges: readonly (readonly [number, number])[];
}

/** Node positions are in a unit square; edges are undirected. */
const GRAPHS: Record<WalkGraphId, GraphSpec> = {
  camino: {
    label: 'Camino de 6 nodos',
    nodes: [
      [0.08, 0.5],
      [0.25, 0.5],
      [0.42, 0.5],
      [0.58, 0.5],
      [0.75, 0.5],
      [0.92, 0.5],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
  },
  estrella: {
    label: 'Estrella con 5 puntas',
    nodes: [
      [0.5, 0.5],
      [0.5, 0.1],
      [0.88, 0.38],
      [0.74, 0.86],
      [0.26, 0.86],
      [0.12, 0.38],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
    ],
  },
  ciclo: {
    label: 'Ciclo de 6 nodos',
    nodes: Array.from({ length: 6 }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / 6;
      return [0.5 + 0.4 * Math.cos(angle), 0.5 + 0.4 * Math.sin(angle)] as const;
    }),
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  },
  'red-social': {
    label: 'Red de 8 personas',
    nodes: [
      [0.12, 0.2],
      [0.35, 0.12],
      [0.3, 0.45],
      [0.1, 0.72],
      [0.55, 0.62],
      [0.72, 0.3],
      [0.9, 0.55],
      [0.7, 0.9],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 3],
      [2, 4],
      [1, 5],
      [4, 5],
      [5, 6],
      [4, 6],
      [4, 7],
      [6, 7],
    ],
  },
};

interface GraphWalkViewProps {
  title: string;
  graph: WalkGraphId;
  initial: number;
  seed: number;
}

/**
 * A token jumps from a node to a neighbor chosen uniformly at random. The
 * visit frequencies converge to deg(v) / 2m, the stationary distribution of
 * the walk on an undirected connected graph, so well connected nodes are
 * visited more often.
 */
export function GraphWalkView({
  title,
  graph: initialGraph,
  initial,
  seed: initialSeed,
}: GraphWalkViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'grafo',
          label: 'Grafo',
          options: WALK_GRAPH_IDS.map((value) => ({ value, label: GRAPHS[value].label })),
          default: initialGraph,
        },
      ]),
    [initialGraph],
  );
  const parameters = useParameters(definitions);
  const graphId = parameters.values.grafo as WalkGraphId;
  const spec = GRAPHS[graphId];
  const adjacency = useMemo(() => adjacencyFromEdges(spec.nodes.length, spec.edges), [spec]);
  const degrees = useMemo(() => graphDegrees(adjacency), [adjacency]);
  const stationary = useMemo(() => graphStationary(adjacency), [adjacency]);
  const start = Math.min(initial, spec.nodes.length - 1);
  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${graphId}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [state, update] = useResettableState(`${runKey}|${seed.seed}`, () => ({
    current: start,
    previous: -1,
    steps: 0,
    visits: degrees.map((_, i): number => (i === start ? 1 : 0)),
  }));
  const stepMany = useCallback(
    (count: number) => {
      const generator = random();
      update((previous) => {
        let current = previous.current;
        let before = previous.previous;
        const visits = [...previous.visits];
        const total = Math.min(count, MAX_STEPS - previous.steps);
        for (let i = 0; i < total; i += 1) {
          before = current;
          current = graphWalkStep(adjacency, current, generator);
          visits[current] = (visits[current] ?? 0) + 1;
        }
        return { current, previous: before, steps: previous.steps + total, visits };
      });
    },
    [random, update, adjacency],
  );
  const playback = usePlayback({
    step: () => stepMany(1),
    stepMany,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: state.steps >= MAX_STEPS,
  });
  const totalVisits = state.visits.reduce((sum, value) => sum + value, 0);
  const frequencies = state.visits.map((value) => value / Math.max(1, totalVisits));
  const edgesCount = spec.edges.length;
  const current = state.current;

  const description =
    `${spec.label}. Tras ${state.steps} saltos la ficha está en el nodo ${current + 1}, de grado ${degrees[current] ?? 0}. ` +
    `Frecuencias de visita: ${frequencies.map((value, i) => `${i + 1}: ${formatNumber(value, 3)}`).join(', ')}. ` +
    `Distribución estacionaria grado entre 2m: ${stationary.map((value, i) => `${i + 1}: ${formatNumber(value, 3)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Saltos', value: String(state.steps) },
        {
          label: 'Nodo actual y su grado',
          value: `${current + 1} (grado ${degrees[current] ?? 0})`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Aristas m', value: String(edgesCount) },
        {
          label: 'Distancia entre frecuencias y deg/2m',
          value: formatNumber(totalVariation(frequencies, stationary), 4),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Ficha', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Frecuencia de visitas', color: DATA_COLORS.secondary },
        { label: 'Grado entre 2m', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\pi_{${current + 1}} = \\frac{\\deg(${current + 1})}{2m} = \\frac{${degrees[current] ?? 0}}{${2 * edgesCount}} = ${formatNumber(stationary[current] ?? 0, 3)}, \\qquad \\text{frecuencia observada} = ${formatNumber(frequencies[current] ?? 0, 3)}`}
      />
      <div className={styles.pair}>
        <ChartSvg
          label={`Grafo con la ficha en el nodo ${current + 1}`}
          aspect={0.8}
          minHeight={240}
          maxHeight={340}
          margins={{ left: 16, right: 16, top: 16, bottom: 16 }}
        >
          {(box) => {
            const px = (u: number) => box.inner.left + u * box.inner.width;
            const py = (v: number) => box.inner.top + v * box.inner.height;
            return (
              <g aria-hidden="true">
                {spec.edges.map(([a, b]) => {
                  const active =
                    (a === current && b === state.previous) ||
                    (b === current && a === state.previous);
                  const [ax = 0, ay = 0] = spec.nodes[a] ?? [];
                  const [bx = 0, by = 0] = spec.nodes[b] ?? [];
                  return (
                    <line
                      key={`${a}-${b}`}
                      x1={px(ax)}
                      y1={py(ay)}
                      x2={px(bx)}
                      y2={py(by)}
                      stroke={active ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                      strokeWidth={active ? 3.5 : 2}
                    />
                  );
                })}
                {spec.nodes.map(([u, v], i) => (
                  <g key={i}>
                    <circle
                      cx={px(u)}
                      cy={py(v)}
                      r={10 + 40 * (frequencies[i] ?? 0)}
                      fill={DATA_COLORS.secondary}
                      fillOpacity={0.25}
                      stroke={DATA_COLORS.secondary}
                    />
                    <circle
                      cx={px(u)}
                      cy={py(v)}
                      r={i === current ? 9 : 6}
                      fill={i === current ? DATA_COLORS.highlight : DATA_COLORS.text}
                    />
                    <text
                      x={px(u)}
                      y={py(v) - 16 - 40 * (frequencies[i] ?? 0)}
                      textAnchor="middle"
                      fontSize={12}
                      fill={DATA_COLORS.text}
                    >
                      {i + 1}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </ChartSvg>
        <div>
          <p className={styles.panelTitle}>Frecuencia de visitas contra grado entre 2m</p>
          <DiscreteBars
            bars={frequencies.map((value, i) => ({ x: i + 1, value, exact: stationary[i] ?? 0 }))}
            domain={[1, spec.nodes.length]}
            label="Frecuencia de visitas por nodo con la distribución estacionaria"
            xLabel="nodo"
            aspect={0.75}
            minTop={0.2}
          />
        </div>
      </div>
    </VizFrame>
  );
}
