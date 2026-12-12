import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  extinctionProbability,
  galtonWatsonTree,
  generationMoments,
  offspringLaw,
  type OffspringId,
} from '../../../lib/stochastic/branching.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import styles from './GaltonWatson.module.css';
import { OFFSPRING_OPTIONS } from './labels.ts';

const GENERATIONS_PER_SECOND = 0.8;
/** Generations larger than this are counted but not drawn individually. */
const MAX_DRAWN = 200;

interface TreeViewProps {
  title: string;
  law: OffspringId;
  mean: number;
  generations: number;
  seed: number;
}

/**
 * One family tree grows a generation at a time: every individual has an
 * independent number of children with the offspring law. The bars show the
 * generation sizes Z_n next to their expectation m^n. Changing the seed
 * shows how often the family dies out even when m > 1.
 */
export function TreeView({
  title,
  law: initialLaw,
  mean: initialMean,
  generations: initialGenerations,
  seed: initialSeed,
}: TreeViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'ley',
        label: 'Ley de hijos',
        options: OFFSPRING_OPTIONS,
        default: initialLaw,
      },
      {
        type: 'number',
        key: 'media',
        label: 'Media de hijos',
        symbol: 'm',
        min: 0.2,
        max: 3,
        step: 0.05,
        digits: 2,
        default: initialMean,
      },
    ],
    [initialLaw, initialMean],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const law = useMemo(
    () => offspringLaw(values.ley as OffspringId, Number(values.media)),
    [values.ley, values.media],
  );
  const generations = initialGenerations;
  const seed = useSeed(initialSeed);
  const tree = useMemo(
    () => galtonWatsonTree(law, generations, new Random(seed.seed), MAX_DRAWN),
    [law, generations, seed.seed],
  );
  const lastGeneration = tree.sizes.length - 1;
  const { shown: g, playback } = useReveal(
    lastGeneration,
    GENERATIONS_PER_SECOND,
    `${values.ley}|${values.media}|${seed.seed}`,
    0,
  );
  const q = extinctionProbability(law.pgf);
  const size = tree.sizes[g] ?? 0;
  const moments = generationMoments(law.mean, law.variance, g);
  const extinct = (tree.sizes[tree.sizes.length - 1] ?? 0) === 0;
  const drawnRows = tree.parents.slice(0, g + 1);

  const description =
    `Generación ${g}: ${size} individuos; la media teórica es m^${g} = ${formatNumber(moments.mean, 2)}. ` +
    (extinct && g === lastGeneration
      ? `La familia se extinguió en la generación ${lastGeneration}. `
      : '') +
    `Probabilidad de extinción de una familia con esta ley: ${formatNumber(q, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Generación n', value: `${g} de ${lastGeneration}` },
        { label: 'Tamaño Zₙ', value: String(size), color: DATA_COLORS.primary },
        { label: 'E[Zₙ] = mⁿ', value: formatNumber(moments.mean, 2) },
        { label: 'Desviación de Zₙ', value: formatNumber(Math.sqrt(moments.variance), 2) },
        {
          label: 'Probabilidad de extinción q',
          value: formatNumber(q, 4),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Destino de esta familia',
          value: extinct ? `extinta en n = ${lastGeneration}` : 'sigue creciendo',
        },
      ]}
      legend={[
        { label: 'Individuo', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Tamaño de la generación', color: DATA_COLORS.secondary },
        { label: 'Media mⁿ', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`Z_{${g}} = \\sum_{i=1}^{Z_{${Math.max(0, g - 1)}}} \\xi_i = ${size}, \\qquad \\mathbb{E}[Z_{${g}}] = ${formatNumber(law.mean, 2)}^{${g}} = ${formatNumber(moments.mean, 2)}`}
      />
      <ChartSvg
        label={`Árbol genealógico hasta la generación ${g}`}
        aspect={0.55}
        minHeight={240}
        maxHeight={380}
        margins={{ left: 40, right: 12, top: 14, bottom: 14 }}
      >
        {(box) => {
          const rows = Math.max(1, Math.min(generations, lastGeneration) + 1);
          const rowY = (n: number) => box.inner.top + (box.inner.height * (n + 0.5)) / rows;
          const xOf = (n: number, i: number) => {
            const count = drawnRows[n]?.length ?? 1;
            return box.inner.left + (box.inner.width * (i + 0.5)) / Math.max(1, count);
          };
          return (
            <g aria-hidden="true">
              {drawnRows.map((parents, n) => (
                <g key={n}>
                  <text
                    x={box.inner.left - 8}
                    y={rowY(n) + 4}
                    textAnchor="end"
                    fontSize={11}
                    fill={DATA_COLORS.muted}
                  >
                    {n}
                  </text>
                  {parents.length === 0 && (tree.sizes[n] ?? 0) > 0 && (
                    <text
                      x={box.inner.left + box.inner.width / 2}
                      y={rowY(n) + 4}
                      textAnchor="middle"
                      fontSize={12}
                      fill={DATA_COLORS.text}
                    >
                      {tree.sizes[n]} individuos
                    </text>
                  )}
                  {n > 0 &&
                    parents.map((parent, i) => (
                      <line
                        key={`l${i}`}
                        x1={xOf(n - 1, parent)}
                        y1={rowY(n - 1)}
                        x2={xOf(n, i)}
                        y2={rowY(n)}
                        stroke={DATA_COLORS.neutral}
                        strokeWidth={1}
                      />
                    ))}
                  {parents.map((_, i) => (
                    <circle
                      key={`c${i}`}
                      cx={xOf(n, i)}
                      cy={rowY(n)}
                      r={parents.length > 60 ? 2 : 4}
                      fill={DATA_COLORS.primary}
                    />
                  ))}
                </g>
              ))}
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.panelTitle}>Tamaño de cada generación contra su media</p>
      <DiscreteBars
        bars={tree.sizes.slice(0, g + 1).map((z, n) => ({ x: n, value: z, exact: law.mean ** n }))}
        domain={[0, Math.max(5, lastGeneration)]}
        label="Tamaño de cada generación con la media teórica"
        xLabel="generación n"
        aspect={0.28}
        minTop={2}
      />
    </VizFrame>
  );
}
