import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  extinctionIterates,
  extinctionProbability,
  galtonWatsonSizes,
  offspringLaw,
  type OffspringId,
} from '../../../lib/stochastic/branching.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import styles from './GaltonWatson.module.css';
import { OFFSPRING_OPTIONS } from './labels.ts';

const GENERATIONS_PER_SECOND = 1.2;
/** Families larger than this are counted as survivors; extinction from there is negligible. */
const SURVIVAL_CAP = 2000;

interface ExtinctionViewProps {
  title: string;
  law: OffspringId;
  mean: number;
  generations: number;
  families: number;
  seed: number;
}

/**
 * Extinction probability as a fixed point. With G the generating function of
 * the offspring law, P(Z_n = 0) = s_n satisfies s_{n+1} = G(s_n), s_0 = 0.
 * The cobweb on the left follows that iteration up to the smallest root of
 * G(s) = s; on the right, the fraction of simulated families already extinct
 * at each generation tracks the same sequence.
 */
export function ExtinctionView({
  title,
  law: initialLaw,
  mean: initialMean,
  generations,
  families,
  seed: initialSeed,
}: ExtinctionViewProps) {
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
  const iterates = useMemo(() => extinctionIterates(law.pgf, generations), [law, generations]);
  const q = extinctionProbability(law.pgf);
  const seed = useSeed(initialSeed);
  const extinctionTimes = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: families }, () => {
      const sizes = galtonWatsonSizes(law, generations, random, SURVIVAL_CAP);
      const index = sizes.indexOf(0);
      return index < 0 ? Infinity : index;
    });
  }, [law, generations, families, seed.seed]);
  const { shown: n, playback } = useReveal(
    generations,
    GENERATIONS_PER_SECOND,
    `${values.ley}|${values.media}|${seed.seed}`,
    0,
  );
  const observed = (k: number) => extinctionTimes.filter((time) => time <= k).length / families;
  const curve = Array.from({ length: 101 }, (_, i) => ({ x: i / 100, y: law.pgf(i / 100) }));
  const cobweb: { x: number; y: number }[] = [{ x: 0, y: 0 }];
  for (let k = 0; k < n; k += 1) {
    const s = iterates[k] ?? 0;
    const next = iterates[k + 1] ?? s;
    cobweb.push({ x: s, y: next }, { x: next, y: next });
  }
  const sn = iterates[n] ?? 0;
  const regime =
    law.mean < 1 ? 'subcrítico' : Math.abs(law.mean - 1) < 1e-9 ? 'crítico' : 'supercrítico';

  const description =
    `Proceso ${regime} con media ${formatNumber(law.mean, 2)}. P(extinción antes de la generación ${n}) = ${formatNumber(sn, 4)}; ` +
    `fracción simulada ${formatNumber(observed(n), 4)}. Probabilidad de extinción final ${formatNumber(q, 4)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Generación n', value: `${n} de ${generations}` },
        { label: 'Régimen', value: `${regime} (m = ${formatNumber(law.mean, 2)})` },
        { label: 'sₙ = P(Zₙ = 0)', value: formatNumber(sn, 4), color: DATA_COLORS.primary },
        {
          label: 'Familias extintas en n, simulado',
          value: formatNumber(observed(n), 4),
          color: DATA_COLORS.secondary,
        },
        { label: 'Extinción final q', value: formatNumber(q, 4), color: DATA_COLORS.negative },
      ]}
      legend={[
        { label: 'G(s)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Recta y = s', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Iteración sₙ₊₁ = G(sₙ)', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Fracción de familias extintas', color: DATA_COLORS.secondary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`s_{${n}} = G(s_{${Math.max(0, n - 1)}}) = ${formatNumber(sn, 4)} \\ \\to\\ q = \\min\\{s \\in [0,1] : G(s) = s\\} = ${formatNumber(q, 4)}`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Función generadora y punto fijo</p>
          <SeriesChart
            series={[
              {
                points: [
                  { x: 0, y: 0 },
                  { x: 1, y: 1 },
                ],
                color: DATA_COLORS.muted,
                dashed: true,
                width: 1.5,
              },
              { points: curve, color: DATA_COLORS.primary, width: 2.5 },
              { points: cobweb, color: DATA_COLORS.highlight, width: 1.5 },
            ]}
            xDomain={[0, 1]}
            yDomain={[0, 1]}
            label="Función generadora de probabilidad con la iteración de telaraña hacia el punto fijo"
            xLabel="s"
            yLabel="G(s)"
            aspect={0.9}
            minHeight={240}
          >
            {({ x, y }) => (
              <circle cx={x(q)} cy={y(q)} r={5} fill={DATA_COLORS.negative} aria-hidden="true" />
            )}
          </SeriesChart>
        </div>
        <div>
          <p className={styles.panelTitle}>Probabilidad de haberse extinguido en la generación n</p>
          <SeriesChart
            series={[
              {
                points: iterates.map((y, k) => ({ x: k, y })),
                color: DATA_COLORS.primary,
                width: 2,
              },
              {
                points: Array.from({ length: n + 1 }, (_, k) => ({ x: k, y: observed(k) })),
                color: DATA_COLORS.secondary,
                dots: true,
              },
              {
                points: [
                  { x: 0, y: q },
                  { x: generations, y: q },
                ],
                color: DATA_COLORS.negative,
                dashed: true,
                width: 1,
              },
            ]}
            xDomain={[0, generations]}
            yDomain={[0, 1]}
            label="Probabilidad de extinción por generación, exacta y simulada"
            xLabel="n"
            aspect={0.9}
            minHeight={240}
          />
        </div>
      </div>
    </VizFrame>
  );
}
