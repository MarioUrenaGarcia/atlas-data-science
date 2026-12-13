import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import {
  besagL,
  dispersion,
  inhibitionPattern,
  nearestNeighborDistances,
  poissonMeanNearestNeighbor,
  poissonPattern,
  quadratCounts,
  ripleyK,
  thomasPattern,
  type Point2,
} from '../../../lib/stochastic/spatial.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { PointField } from './PointField.tsx';
import styles from './SpatialPointPattern.module.css';

const SWEEP_SECONDS = 6;
const CLUSTER_SIZE = 8;
const CLUSTER_SPREAD = 0.04;
const QUADRATS = 5;
const RADII = Array.from({ length: 25 }, (_, i) => 0.01 + (0.24 * i) / 24);

const NAMES = ['Agregado (Thomas)', 'Aleatorio (Poisson)', 'Regular (inhibición)'] as const;

interface PatternsViewProps {
  title: string;
  expected: number;
  seed: number;
}

/**
 * Three patterns with the same expected number of points: clustered
 * (children scattered around Poisson parents), completely random (Poisson)
 * and regular (no two points closer than a hard-core distance). Besag's
 * L(r) - r is positive for clustering, zero for randomness and negative for
 * regularity; quadrat counts are overdispersed, Poisson-like and
 * underdispersed respectively.
 */
export function PatternsView({ title, expected, seed: initialSeed }: PatternsViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'puntos',
          label: 'Puntos esperados',
          symbol: 'λ',
          min: 30,
          max: 400,
          step: 10,
          default: expected,
        },
      ]),
    [expected],
  );
  const parameters = useParameters(definitions);
  const lambda = parameters.values.puntos;
  const seed = useSeed(initialSeed);
  const patterns = useMemo(() => {
    const random = new Random(seed.seed);
    const radius = 0.7 / Math.sqrt(lambda);
    return [
      thomasPattern(lambda / CLUSTER_SIZE, CLUSTER_SIZE, CLUSTER_SPREAD, 1, 1, random),
      poissonPattern(lambda, 1, 1, random),
      inhibitionPattern(lambda, radius, 1, 1, random),
    ] as Point2[][];
  }, [lambda, seed.seed]);
  const summaries = useMemo(
    () =>
      patterns.map((points) => ({
        l: ripleyK(points, RADII, 1, 1).map((k, i) => besagL(k) - (RADII[i] ?? 0)),
        index: dispersion(quadratCounts(points, QUADRATS, 1, 1)).index,
        nn: mean(nearestNeighborDistances(points, 1, 1)),
      })),
    [patterns],
  );
  const longest = Math.max(...patterns.map((p) => p.length));
  const { shown, playback } = useReveal(
    longest,
    Math.max(1, longest / SWEEP_SECONDS),
    `${lambda}|${seed.seed}`,
    0,
  );
  const poissonNN = poissonMeanNearestNeighbor(lambda);

  const description =
    NAMES.map(
      (name, i) =>
        `${name}: ${patterns[i]?.length ?? 0} puntos, varianza entre media de conteos ${formatNumber(summaries[i]?.index ?? 0, 2)}, distancia media al vecino ${formatNumber(summaries[i]?.nn ?? 0, 3)}`,
    ).join('. ') + `. Para Poisson la distancia media al vecino es ${formatNumber(poissonNN, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...NAMES.map((name, i) => ({
          label: `${name}: varianza / media de conteos`,
          value: formatNumber(summaries[i]?.index ?? 0, 2),
          color: seriesColor(i),
        })),
        ...NAMES.map((name, i) => ({
          label: `${name}: distancia media al vecino`,
          value: formatNumber(summaries[i]?.nn ?? 0, 3),
        })),
        {
          label: 'Distancia media al vecino bajo Poisson 1/(2√λ)',
          value: formatNumber(poissonNN, 3),
        },
      ]}
      legend={[
        ...NAMES.map((name, i) => ({ label: name, color: seriesColor(i), shape: 'line' as const })),
        { label: 'L(r) - r = 0 (Poisson)', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`L(r) = \\sqrt{K(r)/\\pi}, \\qquad L(r) - r \\ \\begin{cases} > 0 & \\text{agregado} \\\\ = 0 & \\text{Poisson} \\\\ < 0 & \\text{regular} \\end{cases}`}
      />
      <div className={styles.triple}>
        {patterns.map((points, i) => (
          <div key={NAMES[i]}>
            <p className={styles.panelTitle}>{NAMES[i]}</p>
            <PointField
              points={points.slice(0, shown).map((p) => ({ ...p, color: seriesColor(i) }))}
              label={`Patrón ${NAMES[i]}`}
              minHeight={160}
              maxHeight={240}
            />
          </div>
        ))}
      </div>
      <p className={styles.panelTitle}>Función L de Besag menos r</p>
      <SeriesChart
        series={[
          {
            points: [
              { x: 0, y: 0 },
              { x: 0.25, y: 0 },
            ],
            color: DATA_COLORS.muted,
            dashed: true,
            width: 1.5,
          },
          ...summaries.map((s, i) => ({
            points: RADII.map((r, k) => ({ x: r, y: s.l[k] ?? 0 })),
            color: seriesColor(i),
            width: 2.5,
          })),
        ]}
        xDomain={[0, 0.25]}
        yDomain={[-0.06, 0.08]}
        label="L(r) - r para los tres patrones"
        xLabel="r"
        aspect={0.35}
        minHeight={180}
      />
    </VizFrame>
  );
}
