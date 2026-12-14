import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { METRIC_IDS, knnVote, nearestNeighbors, type MetricId } from '../../../lib/ml/instance.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassifierPlane } from '../LinearClassifierLab/ClassifierPlane.tsx';
import { multiClassData, planeDomain } from '../LinearClassifierLab/data.ts';
import styles from './InstanceLab.module.css';
import type { ModeConfig } from './schema.ts';

const CLASSES = 3;
/** Query point whose neighbors are revealed, between the three groups. */
const QUERY = { x: 0.2, y: 0.3 };
const STEPS_PER_SECOND = 2;

const METRIC_LABELS: Record<MetricId, string> = {
  euclidiana: 'Euclidiana (L2)',
  manhattan: 'Manhattan (L1)',
  chebyshev: 'Chebyshev (L∞)',
};

/** Outline of the ball of radius r around the query for each metric, in data units. */
function ballPath(
  metric: MetricId,
  r: number,
  x: (v: number) => number,
  y: (v: number) => number,
): string {
  const cx = QUERY.x;
  const cy = QUERY.y;
  if (metric === 'manhattan') {
    return `M ${x(cx + r)} ${y(cy)} L ${x(cx)} ${y(cy + r)} L ${x(cx - r)} ${y(cy)} L ${x(cx)} ${y(cy - r)} Z`;
  }
  if (metric === 'chebyshev') {
    return `M ${x(cx - r)} ${y(cy - r)} L ${x(cx + r)} ${y(cy - r)} L ${x(cx + r)} ${y(cy + r)} L ${x(cx - r)} ${y(cy + r)} Z`;
  }
  const points = Array.from({ length: 49 }, (_, i) => {
    const a = (2 * Math.PI * i) / 48;
    return `${i === 0 ? 'M' : 'L'} ${x(cx + r * Math.cos(a))} ${y(cy + r * Math.sin(a))}`;
  });
  return `${points.join(' ')} Z`;
}

interface KnnViewProps {
  config: ModeConfig<'knn'> | ModeConfig<'metricas'>;
  title: string;
  seed: number;
}

/**
 * k nearest neighbors around a query point: each step adds the next nearest
 * training point, drawn connected to the query, and the ball of the chosen
 * metric grows to reach it. The vote among the revealed neighbors decides the
 * class, and the background shows the decision regions of kNN with the full k.
 */
export function KnnView({ config, title, seed: initialSeed }: KnnViewProps) {
  const compare = config.modo === 'metricas';
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'k',
        label: 'Número de vecinos',
        symbol: 'k',
        min: 1,
        max: 30,
        step: 1,
        default: config.k ?? (compare ? 7 : 5),
      },
      {
        type: 'select',
        key: 'metrica',
        label: 'Métrica de distancia',
        options: METRIC_IDS.map((value) => ({ value, label: METRIC_LABELS[value] })),
        default: config.metrica ?? 'euclidiana',
      },
      {
        type: 'number',
        key: 'dispersion',
        label: 'Dispersión de los grupos',
        symbol: 's',
        min: 0.3,
        max: 3,
        step: 0.1,
        digits: 1,
        default: config.dispersion ?? 1.2,
      },
    ],
    [config.k, config.metrica, config.dispersion, compare],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const k = Number(values.k);
  const metric = values.metrica as MetricId;
  const sd = Number(values.dispersion);
  const count = config.puntos ?? 90;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => multiClassData(new Random(seed.seed), count, CLASSES, sd),
    [seed.seed, count, sd],
  );
  const neighbors = useMemo(() => nearestNeighbors(data, QUERY, k, metric), [data, k, metric]);
  const { index, playback } = useStepTimeline({
    count: neighbors.length,
    labels: [
      'Punto de consulta',
      ...neighbors.map((n, i) => `Vecino ${i + 1}: distancia ${formatNumber(n.distance, 2)}`),
    ],
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${sd}|${k}|${metric}`,
  });
  const shown = neighbors.slice(0, index);
  const votes = Array.from({ length: CLASSES }, () => 0);
  for (const n of shown) {
    const label = data[n.index]?.label ?? 0;
    votes[label] = (votes[label] ?? 0) + 1;
  }
  const leading = votes.indexOf(Math.max(...votes));
  const radius = shown.length > 0 ? (shown[shown.length - 1]?.distance ?? 0) : 0;
  const domain = useMemo(() => planeDomain(data), [data]);
  const others = METRIC_IDS.map((m) => ({
    metric: m,
    set: new Set(nearestNeighbors(data, QUERY, k, m).map((n) => n.index)),
  }));
  const chosenSet = new Set(neighbors.map((n) => n.index));
  const sharedAll = [...chosenSet].filter((i) => others.every((o) => o.set.has(i))).length;
  const f = (v: number, d = 2) => formatNumber(v, d);

  const header = `\\hat{y}(\\mathbf{x}) = \\arg\\max_c \\sum_{i \\in N_k(\\mathbf{x})} \\mathbf{1}\\{y_i = c\\}, \\qquad k = ${k}: \\ \\text{votos} = (${votes.join(', ')})`;
  const description =
    `kNN con k = ${k} y métrica ${METRIC_LABELS[metric]}. Vecinos revelados: ${index} de ${neighbors.length}; ` +
    `el más lejano está a ${f(radius)}. Votos por clase: ${votes.join(', ')}` +
    (index > 0 ? `; va ganando la clase ${leading + 1}.` : '.') +
    (compare ? ` De los ${k} vecinos, ${sharedAll} son los mismos con las tres métricas.` : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Vecinos revelados', value: `${index} de ${neighbors.length}` },
        { label: 'Distancia al vecino más lejano', value: f(radius, 3) },
        ...votes.map((v, c) => ({
          label: `Votos de la clase ${c + 1}`,
          value: String(v),
          color: seriesColor(c),
        })),
        { label: 'Clase predicha', value: index > 0 ? `clase ${leading + 1}` : 'sin votos' },
        ...(compare
          ? others.map((o) => ({
              label: `Vecinos compartidos con ${METRIC_LABELS[o.metric]}`,
              value: `${[...chosenSet].filter((i) => o.set.has(i)).length} de ${k}`,
            }))
          : []),
      ]}
      legend={[
        ...Array.from({ length: CLASSES }, (_, c) => ({
          label: `Clase ${c + 1}`,
          color: seriesColor(c),
          shape: 'circle' as const,
        })),
        { label: 'Punto de consulta y bola de la métrica', color: DATA_COLORS.text, shape: 'ring' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>
        Vecinos del punto de consulta y regiones de kNN con k = {k}
      </p>
      <ClassifierPlane
        points={data}
        domain={domain}
        region={(px, py) => knnVote(data, { x: px, y: py }, k, CLASSES, metric).winner}
        regionStrength={() => 0.7}
        focus={null}
        label={description}
        equalAspect
      >
        {({ x, y }) => (
          <g>
            {radius > 0 && (
              <path
                d={ballPath(metric, radius, x, y)}
                fill="none"
                stroke={DATA_COLORS.text}
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            )}
            {shown.map((n) => {
              const p = data[n.index];
              if (!p) return null;
              return (
                <line
                  key={n.index}
                  x1={x(QUERY.x)}
                  y1={y(QUERY.y)}
                  x2={x(p.x)}
                  y2={y(p.y)}
                  stroke={seriesColor(p.label)}
                  strokeWidth={2}
                />
              );
            })}
            <circle
              cx={x(QUERY.x)}
              cy={y(QUERY.y)}
              r={7}
              fill="var(--color-surface)"
              stroke={DATA_COLORS.text}
              strokeWidth={3}
            />
          </g>
        )}
      </ClassifierPlane>
    </VizFrame>
  );
}
