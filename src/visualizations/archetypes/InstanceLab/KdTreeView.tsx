import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { buildKdTree, kdNearest, kdNodes } from '../../../lib/ml/instance.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './InstanceLab.module.css';
import type { ModeConfig } from './schema.ts';

const SIZE = 10;
const BOUNDS: [number, number, number, number] = [0, SIZE, 0, SIZE];
const QUERY = { x: 6.3, y: 3.7 };
const STEPS_PER_SECOND = 3;

interface KdTreeViewProps {
  config: ModeConfig<'kd-tree'>;
  title: string;
  seed: number;
}

/**
 * A KD tree in two phases. First the plane is split at the median point,
 * alternating vertical and horizontal cuts, one node per step; then the
 * nearest neighbor of a query is searched: the descent goes to the query's
 * cell, and on the way back a sibling cell is opened only if the splitting
 * line is closer than the best distance found, drawn as a circle.
 */
export function KdTreeView({ config, title, seed: initialSeed }: KdTreeViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'puntos',
        label: 'Puntos',
        symbol: 'n',
        min: 8,
        max: 200,
        step: 1,
        default: config.puntos ?? 40,
      },
    ],
    [config.puntos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const count = Number(values.puntos);
  const seed = useSeed(initialSeed);

  const points = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => ({
      x: random.uniform(0, SIZE),
      y: random.uniform(0, SIZE),
    }));
  }, [seed.seed, count]);
  const root = useMemo(() => buildKdTree(points, BOUNDS), [points]);
  const nodes = useMemo(() => kdNodes(root), [root]);
  const search = useMemo(() => kdNearest(points, root, QUERY), [points, root]);
  const depth = Math.max(0, ...nodes.map((n) => n.depth)) + 1;

  const total = nodes.length + search.length;
  const { index, playback } = useStepTimeline({
    count: total,
    labels: [
      'Puntos',
      ...nodes.map(
        (n, i) =>
          `Corte ${i + 1}: ${n.axis === 0 ? 'vertical' : 'horizontal'}, profundidad ${n.depth}`,
      ),
      ...search.map((_, i) => `Búsqueda: nodo visitado ${i + 1}`),
    ],
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${count}`,
  });
  const built = Math.min(index, nodes.length);
  const searching = index > nodes.length;
  const visited = searching ? search.slice(0, index - nodes.length) : [];
  const last = visited[visited.length - 1];
  const bestPoint = last ? points[last.best] : undefined;
  const pruned = last?.pruned ?? 0;
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = searching
    ? `\\text{visitados} = ${visited.length} \\text{ de } n = ${count}, \\qquad d_{\\min} = ${f(last?.bestDistance ?? 0)}, \\qquad \\text{abrir el otro lado si } |q_j - s| < d_{\\min}`
    : `\\text{corte en la mediana de } x \\text{ y de } y \\text{ alternadamente}: \\ ${built} \\text{ de } ${nodes.length} \\text{ nodos}, \\ \\text{profundidad} \\approx \\log_2 n = ${f(Math.log2(Math.max(1, count)), 1)}`;
  const description = searching
    ? `Búsqueda del vecino más cercano en el árbol KD: ${visited.length} nodos visitados de ${count}; el mejor está a ${f(last?.bestDistance ?? 0)}. Se descartaron ${pruned} nodos sin calcular su distancia.`
    : `Construcción del árbol KD: ${built} de ${nodes.length} cortes, profundidad total ${depth}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Fase', value: searching ? 'búsqueda' : 'construcción' },
        { label: 'Cortes trazados', value: `${built} de ${nodes.length}` },
        { label: 'Profundidad del árbol', value: String(depth) },
        {
          label: 'Nodos visitados en la búsqueda',
          value: searching ? String(visited.length) : 'sin iniciar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Distancias calculadas por fuerza bruta', value: String(count) },
        {
          label: 'Mejor distancia',
          value: searching ? f(last?.bestDistance ?? 0) : 'sin iniciar',
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Corte vertical (eje x)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Corte horizontal (eje y)', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Nodo visitado', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Consulta y radio del mejor vecino', color: DATA_COLORS.text, shape: 'ring' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Partición del plano y búsqueda</p>
      <ChartSvg label={description} aspect={0.8} minHeight={280} maxHeight={520}>
        {(box) => {
          const side = Math.min(box.inner.width, box.inner.height);
          const left = box.inner.left + (box.inner.width - side) / 2;
          const top = box.inner.top;
          const x = (v: number) => left + (v / SIZE) * side;
          const y = (v: number) => top + side - (v / SIZE) * side;
          const visitedSet = new Set(visited.map((s) => s.index));
          return (
            <>
              <rect
                x={left}
                y={top}
                width={side}
                height={side}
                fill="none"
                stroke={DATA_COLORS.grid}
              />
              {nodes.slice(0, built).map((n) => {
                const p = points[n.index];
                if (!p) return null;
                const [x0, x1, y0, y1] = n.cell;
                return n.axis === 0 ? (
                  <line
                    key={n.index}
                    x1={x(p.x)}
                    x2={x(p.x)}
                    y1={y(y0)}
                    y2={y(y1)}
                    stroke={DATA_COLORS.primary}
                    strokeWidth={Math.max(0.8, 2.6 - n.depth * 0.4)}
                  />
                ) : (
                  <line
                    key={n.index}
                    x1={x(x0)}
                    x2={x(x1)}
                    y1={y(p.y)}
                    y2={y(p.y)}
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={Math.max(0.8, 2.6 - n.depth * 0.4)}
                  />
                );
              })}
              {points.map((p, i) => (
                <circle
                  key={i}
                  cx={x(p.x)}
                  cy={y(p.y)}
                  r={visitedSet.has(i) ? 5 : 3.5}
                  fill={visitedSet.has(i) ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                />
              ))}
              {searching && (
                <>
                  <circle
                    cx={x(QUERY.x)}
                    cy={y(QUERY.y)}
                    r={((last?.bestDistance ?? 0) / SIZE) * side}
                    fill="none"
                    stroke={DATA_COLORS.text}
                    strokeDasharray="5 4"
                  />
                  {bestPoint && (
                    <line
                      x1={x(QUERY.x)}
                      y1={y(QUERY.y)}
                      x2={x(bestPoint.x)}
                      y2={y(bestPoint.y)}
                      stroke={DATA_COLORS.text}
                      strokeWidth={2}
                    />
                  )}
                  <circle
                    cx={x(QUERY.x)}
                    cy={y(QUERY.y)}
                    r={6}
                    fill="var(--color-surface)"
                    stroke={DATA_COLORS.text}
                    strokeWidth={3}
                  />
                </>
              )}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
