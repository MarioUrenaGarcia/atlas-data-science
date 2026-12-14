import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  lshCode,
  lshQuery,
  nearestNeighbors,
  randomHyperplanes,
} from '../../../lib/ml/instance.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './InstanceLab.module.css';
import type { ModeConfig } from './schema.ts';

const SIZE = 10;
const CENTER = { x: SIZE / 2, y: SIZE / 2 };
const QUERY = { x: 6.8, y: 6.1 };
const TEST_QUERIES = 150;
const STEPS_PER_SECOND = 1.2;

interface LshViewProps {
  config: ModeConfig<'lsh'>;
  title: string;
  seed: number;
}

/**
 * Locality-sensitive hashing with random lines: each table hashes a point to
 * the b bits that say on which side of b random lines it lies, so nearby
 * points tend to share a bucket. The query is compared only with the points
 * in its buckets; each step adds a table, which enlarges the candidate set
 * and raises the chance of finding the true nearest neighbor.
 */
export function LshView({ config, title, seed: initialSeed }: LshViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'bits',
        label: 'Bits por tabla',
        symbol: 'b',
        min: 1,
        max: 8,
        step: 1,
        default: config.bits ?? 4,
      },
      {
        type: 'number',
        key: 'tablas',
        label: 'Tablas',
        symbol: 'L',
        min: 1,
        max: 20,
        step: 1,
        default: config.tablas ?? 8,
      },
      {
        type: 'number',
        key: 'puntos',
        label: 'Puntos',
        symbol: 'n',
        min: 50,
        max: 1000,
        step: 50,
        default: config.puntos ?? 300,
      },
    ],
    [config.bits, config.tablas, config.puntos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const bits = Number(values.bits);
  const tablesCount = Number(values.tablas);
  const count = Number(values.puntos);
  const seed = useSeed(initialSeed);

  const setup = useMemo(() => {
    const random = new Random(seed.seed);
    const points = Array.from({ length: count }, () => ({
      x: random.uniform(0, SIZE),
      y: random.uniform(0, SIZE),
    }));
    const tables = Array.from({ length: tablesCount }, () => randomHyperplanes(bits, random));
    const queries = Array.from({ length: TEST_QUERIES }, () => ({
      x: random.uniform(0, SIZE),
      y: random.uniform(0, SIZE),
    }));
    const exact = queries.map((q) => nearestNeighbors(points, q, 1)[0]?.index ?? -1);
    const recall = tables.map((_, l) => {
      let hits = 0;
      let candidates = 0;
      queries.forEach((q, i) => {
        const res = lshQuery(points, q, CENTER, tables.slice(0, l + 1));
        candidates += res.candidates.length;
        if (res.answer === exact[i]) hits += 1;
      });
      return { recall: hits / TEST_QUERIES, share: candidates / (TEST_QUERIES * count) };
    });
    return { points, tables, recall };
  }, [seed.seed, count, tablesCount, bits]);
  const { points, tables, recall } = setup;

  const { index, playback } = useStepTimeline({
    count: tablesCount - 1,
    labels: tables.map((_, l) => `${l + 1} ${l === 0 ? 'tabla' : 'tablas'}`),
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${tablesCount}|${bits}`,
  });
  const used = tables.slice(0, index + 1);
  const result = lshQuery(points, QUERY, CENTER, used);
  const exact = nearestNeighbors(points, QUERY, 1)[0]?.index ?? -1;
  const current = used[used.length - 1] ?? [];
  const queryCode = lshCode(QUERY, CENTER, current);
  const candidateSet = new Set(result.candidates);
  const stats = recall[index] ?? { recall: 0, share: 0 };
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = `h(\\mathbf{x}) = \\big(\\mathbf{1}\\{\\mathbf{a}_1^\\top(\\mathbf{x} - \\mathbf{c}) \\ge 0\\}, \\dots, \\mathbf{1}\\{\\mathbf{a}_b^\\top(\\mathbf{x} - \\mathbf{c}) \\ge 0\\}\\big), \\quad b = ${bits}, \\ L = ${index + 1}: \\ \\text{código de la consulta } ${queryCode}`;
  const description =
    `Hashing sensible a la localidad con ${index + 1} tablas de ${bits} bits. La consulta comparte cubeta con ${result.candidates.length} de ${count} puntos ` +
    `(${f((100 * result.candidates.length) / count, 1)} %) y ${result.answer === exact ? 'encuentra' : 'no encuentra'} su vecino exacto. ` +
    `En ${TEST_QUERIES} consultas de prueba se encuentra el vecino exacto en el ${f(stats.recall * 100, 1)} % de los casos, revisando en promedio el ${f(stats.share * 100, 1)} % de los puntos.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tablas usadas L', value: `${index + 1} de ${tablesCount}` },
        {
          label: 'Candidatos de la consulta',
          value: `${result.candidates.length} de ${count}`,
          color: DATA_COLORS.highlight,
        },
        { label: '¿Encontró el vecino exacto?', value: result.answer === exact ? 'sí' : 'no' },
        {
          label: 'Recuperación en consultas de prueba',
          value: `${f(stats.recall * 100, 1)} %`,
          color: DATA_COLORS.primary,
        },
        { label: 'Fracción revisada en promedio', value: `${f(stats.share * 100, 1)} %` },
      ]}
      legend={[
        {
          label: 'Candidato (misma cubeta en alguna tabla)',
          color: DATA_COLORS.highlight,
          shape: 'circle',
        },
        { label: 'Rectas de la última tabla', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Vecino exacto', color: DATA_COLORS.negative, shape: 'ring' },
        { label: 'Consulta', color: DATA_COLORS.text, shape: 'ring' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Cubetas de la consulta</p>
          <ChartSvg label={description} aspect={0.9} minHeight={260} maxHeight={460}>
            {(box) => {
              const side = Math.min(box.inner.width, box.inner.height);
              const left = box.inner.left + (box.inner.width - side) / 2;
              const top = box.inner.top;
              const x = (v: number) => left + (v / SIZE) * side;
              const y = (v: number) => top + side - (v / SIZE) * side;
              const exactPoint = points[exact];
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
                  {current.map((a, k) => {
                    const ux = -Math.sin(a);
                    const uy = Math.cos(a);
                    const t = SIZE / 2 / Math.max(Math.abs(ux), Math.abs(uy));
                    return (
                      <line
                        key={k}
                        x1={x(CENTER.x - t * ux)}
                        y1={y(CENTER.y - t * uy)}
                        x2={x(CENTER.x + t * ux)}
                        y2={y(CENTER.y + t * uy)}
                        stroke={DATA_COLORS.primary}
                        strokeWidth={1.4}
                      />
                    );
                  })}
                  {points.map((p, i) => (
                    <circle
                      key={i}
                      cx={x(p.x)}
                      cy={y(p.y)}
                      r={candidateSet.has(i) ? 3.6 : 2.4}
                      fill={candidateSet.has(i) ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                      opacity={candidateSet.has(i) ? 1 : 0.5}
                    />
                  ))}
                  {exactPoint && (
                    <circle
                      cx={x(exactPoint.x)}
                      cy={y(exactPoint.y)}
                      r={7}
                      fill="none"
                      stroke={DATA_COLORS.negative}
                      strokeWidth={2.5}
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
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>Recuperación y costo contra el número de tablas</p>
          <SeriesChart
            series={[
              {
                points: recall.slice(0, index + 1).map((r, l) => ({ x: l + 1, y: r.recall })),
                color: DATA_COLORS.primary,
                width: 2,
                dots: true,
              },
              {
                points: recall.slice(0, index + 1).map((r, l) => ({ x: l + 1, y: r.share })),
                color: DATA_COLORS.highlight,
                width: 1.6,
                dashed: true,
              },
            ]}
            xDomain={[1, Math.max(2, tablesCount)]}
            yDomain={[0, 1]}
            xLabel="tablas L"
            label="Fracción de consultas que encuentran el vecino exacto y fracción de puntos revisados, contra el número de tablas."
            aspect={0.9}
          />
        </div>
      </div>
    </VizFrame>
  );
}
