import { useCallback, useMemo } from 'react';
import { ndcg, rankedAveragePrecision, reciprocalRank } from '../../../lib/ml/metrics.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { MetricThresholdConfig } from './schema.ts';

const DEFAULT_RELEVANCES = [3, 3, 2, 2, 1, 1, 0, 0, 0, 0];
const MAX_QUERIES = 500;
const QUERIES_PER_SECOND = 1.5;
const QUICK_QUERIES = 50;
const RELEVANCE_COLORS = [DATA_COLORS.grid, DATA_COLORS.light, DATA_COLORS.primary, DATA_COLORS.secondary];
const f3 = (x: number) => formatNumber(x, 3);

interface Query {
  ranked: number[];
}

interface RankingViewProps {
  config: MetricThresholdConfig;
  conceptId: string;
  title: string;
}

/**
 * Ranking metrics for a search engine. Each query has documents with
 * graded relevance; the engine scores them with noise and shows them in
 * order. NDCG rewards putting very relevant documents first, average
 * precision rewards finding all relevant ones early, and the reciprocal
 * rank only looks at the first relevant one. MAP and MRR average the
 * last two over many queries.
 */
export function RankingView({ config, conceptId, title }: RankingViewProps) {
  const relevances = config.relevancias ?? DEFAULT_RELEVANCES;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('ruido', 'Ruido del buscador', 'σ', 0, 5, 0.1, initial.ruido ?? 1, 1),
      num('k', 'Posiciones evaluadas', 'K', 1, relevances.length, 1, Math.min(relevances.length, initial.k ?? 5), 0),
    ],
    [relevances.length, initial.ruido, initial.k],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const sigma = Number(v.ruido);
  const k = Number(v.k);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Query => {
      const scored = relevances.map((rel) => ({ rel, score: rel + random.normal(0, sigma) }));
      return { ranked: scored.sort((a, b) => b.score - a.score).map((item) => item.rel) };
    },
    [relevances, sigma],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${sigma}|${relevances.join(',')}`, draw, {
    max: MAX_QUERIES,
    rate: QUERIES_PER_SECOND,
    initial: 1,
  });
  const last = samples[samples.length - 1]?.ranked ?? relevances;
  const binary = (list: readonly number[]) => list.slice(0, k).map((r) => (r > 0 ? 1 : 0));
  const lastNdcg = ndcg(last, k);
  const lastAp = rankedAveragePrecision(binary(last));
  const lastRr = reciprocalRank(binary(last));
  const count = Math.max(1, samples.length);
  const meanNdcg = samples.reduce((s, q) => s + ndcg(q.ranked, k), 0) / count;
  const map = samples.reduce((s, q) => s + rankedAveragePrecision(binary(q.ranked)), 0) / count;
  const mrr = samples.reduce((s, q) => s + reciprocalRank(binary(q.ranked)), 0) / count;
  const description =
    `Última consulta: relevancias en orden ${last.join(', ')}. NDCG@${k} ${f3(lastNdcg)}, precisión promedio ${f3(lastAp)}, rango recíproco ${f3(lastRr)}. ` +
    `Sobre ${samples.length} consultas: NDCG medio ${f3(meanNdcg)}, MAP ${f3(map)} y MRR ${f3(mrr)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_QUERIES} onClick={() => stepMany(QUICK_QUERIES)} />}
      readouts={[
        { label: `NDCG@${k} de la última consulta`, value: f3(lastNdcg), color: DATA_COLORS.secondary },
        { label: 'Precisión promedio de la última', value: f3(lastAp) },
        { label: 'Rango recíproco de la última', value: f3(lastRr) },
        { label: 'Consultas', value: String(samples.length) },
        { label: `NDCG@${k} medio`, value: f3(meanNdcg) },
        { label: 'MAP', value: f3(map), color: DATA_COLORS.primary },
        { label: 'MRR', value: f3(mrr) },
      ]}
      legend={[3, 2, 1, 0].map((rel) => ({ label: `Relevancia ${rel}`, color: RELEVANCE_COLORS[rel] ?? DATA_COLORS.grid }))}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{DCG}@${k} = \\sum_{i=1}^{${k}} \\frac{2^{rel_i} - 1}{\\log_2(i + 1)},\\quad \\text{NDCG}@${k} = \\frac{\\text{DCG}@${k}}{\\text{IDCG}@${k}} = ${f3(lastNdcg)}`}
      />
      <ChartSvg label={description} aspect={0.3} minHeight={150} maxHeight={200}>
        {(box) => {
          const rows = [
            { label: 'orden del buscador', list: last },
            { label: 'orden ideal', list: [...relevances].sort((a, b) => b - a) },
          ];
          const cell = box.inner.width / relevances.length;
          const height = Math.min(44, box.inner.height / 2 - 18);
          return (
            <g aria-hidden="true">
              {rows.map((row, r) => {
                const top = box.inner.top + r * (height + 30) + 14;
                return (
                  <g key={row.label}>
                    <text x={box.inner.left} y={top - 4} fontSize={12} fill="var(--color-text-muted)">
                      {row.label}
                    </text>
                    {row.list.map((rel, i) => (
                      <g key={i}>
                        <rect
                          x={box.inner.left + i * cell + 2}
                          y={top}
                          width={cell - 4}
                          height={height}
                          rx={4}
                          fill={RELEVANCE_COLORS[rel] ?? DATA_COLORS.grid}
                          stroke={i < k ? DATA_COLORS.text : 'none'}
                          strokeWidth={i < k ? 1.5 : 0}
                          opacity={i < k ? 1 : 0.45}
                        />
                        <text x={box.inner.left + (i + 0.5) * cell} y={top + height / 2 + 5} fontSize={13} textAnchor="middle" fill="var(--color-text)">
                          {rel}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
