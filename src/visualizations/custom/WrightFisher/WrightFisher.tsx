import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import {
  wrightFisherDiffusionTime,
  wrightFisherFixationTimes,
  wrightFisherHeterozygosity,
  wrightFisherStep,
} from '../../../lib/stochastic/markovModels.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import type { WrightFisherConfig } from './schema.ts';
import styles from './WrightFisher.module.css';

const SWEEP_SECONDS = 12;
/** Exact absorption times need a matrix inverse of size N; above this the diffusion formula is used. */
const EXACT_LIMIT = 120;

/**
 * Genetic drift in the Wright-Fisher model: each generation draws N gene
 * copies with replacement from the previous one, so the allele count is a
 * Markov chain with Binomial(N, i/N) transitions and absorbing states 0
 * (loss) and N (fixation). Many populations are followed at once: the
 * fraction that fixes approaches the initial frequency and the mean
 * heterozygosity decays like (1 - 1/N)^n.
 */
export default function WrightFisher({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as WrightFisherConfig;
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'copias',
          label: 'Copias del gen por generación',
          symbol: 'N',
          min: 4,
          max: 200,
          step: 2,
          default: config.copias ?? 40,
        },
        {
          type: 'number',
          key: 'frecuencia',
          label: 'Frecuencia inicial del alelo',
          symbol: 'p₀',
          min: 0.05,
          max: 0.95,
          step: 0.05,
          digits: 2,
          default: config.frecuencia ?? 0.3,
        },
        {
          type: 'number',
          key: 'poblaciones',
          label: 'Poblaciones independientes',
          symbol: 'K',
          min: 1,
          max: 200,
          step: 1,
          default: config.poblaciones ?? 60,
        },
      ]),
    [config.copias, config.frecuencia, config.poblaciones],
  );
  const parameters = useParameters(definitions);
  const { copias: N, frecuencia, poblaciones: K } = parameters.values;
  const k0 = Math.max(1, Math.min(N - 1, Math.round(frecuencia * N)));
  const p0 = k0 / N;
  const generations = config.generaciones ?? Math.min(2000, Math.max(60, Math.ceil(4 * N)));
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: K }, () => {
      const path = new Float64Array(generations + 1);
      let count = k0;
      path[0] = count / N;
      for (let g = 1; g <= generations; g += 1) {
        if (count > 0 && count < N) count = wrightFisherStep(count, N, random);
        path[g] = count / N;
      }
      return path;
    });
  }, [K, N, k0, generations, seed.seed]);
  const absorption = useMemo(
    () =>
      paths.map((path) => {
        for (let g = 0; g < path.length; g += 1) if (path[g] === 0 || path[g] === 1) return g;
        return -1;
      }),
    [paths],
  );
  const exactTime = useMemo(
    () =>
      N <= EXACT_LIMIT ? (wrightFisherFixationTimes(N)[k0] ?? 0) : wrightFisherDiffusionTime(N, p0),
    [N, k0, p0],
  );
  const { shown: g, playback } = useReveal(
    generations,
    generations / SWEEP_SECONDS,
    `${N}|${k0}|${K}|${seed.seed}`,
    0,
  );
  const times = useMemo(
    () => Float64Array.from({ length: generations + 1 }, (_, i) => i),
    [generations],
  );
  const current = paths.map((path) => path[g] ?? 0);
  const fixed = current.filter((f) => f === 1).length / K;
  const lost = current.filter((f) => f === 0).length / K;
  const finished = absorption.filter((t) => t >= 0 && t <= g);
  const heterozygosity = (gen: number) =>
    mean(paths.map((path) => 2 * (path[gen] ?? 0) * (1 - (path[gen] ?? 0))));
  const hSeries = Array.from(
    { length: Math.floor(g / Math.max(1, Math.floor(generations / 150))) + 1 },
    (_, i) => {
      const gen = Math.min(g, i * Math.max(1, Math.floor(generations / 150)));
      return { x: gen, y: heterozygosity(gen) };
    },
  );
  const hExact = (gen: number) => wrightFisherHeterozygosity(N, p0, gen);

  const description =
    `${K} poblaciones de ${N} copias con frecuencia inicial ${formatNumber(p0, 2)}. En la generación ${g}, ${formatNumber(fixed, 3)} fijaron el alelo y ${formatNumber(lost, 3)} lo perdieron. ` +
    `La probabilidad de fijación es ${formatNumber(p0, 2)} y el tiempo esperado de absorción ${formatNumber(exactTime, 1)} generaciones.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Generación', value: `${g} de ${generations}` },
        {
          label: 'Fracción que fijó el alelo',
          value: formatNumber(fixed, 3),
          color: DATA_COLORS.positive,
        },
        { label: 'Probabilidad de fijación p₀', value: formatNumber(p0, 3) },
        {
          label: 'Fracción que lo perdió',
          value: formatNumber(lost, 3),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Tiempo medio de absorción observado',
          value: finished.length > 0 ? formatNumber(mean(finished), 1) : 'sin datos',
        },
        {
          label: N <= EXACT_LIMIT ? 'Tiempo esperado exacto' : 'Tiempo esperado (difusión)',
          value: formatNumber(exactTime, 1),
        },
        {
          label: 'Heterocigosidad media',
          value: formatNumber(heterozygosity(g), 4),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        {
          label: 'Frecuencia del alelo en algunas poblaciones',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Fijación (frecuencia 1)', color: DATA_COLORS.positive, shape: 'dashed' },
        { label: 'Pérdida (frecuencia 0)', color: DATA_COLORS.negative, shape: 'dashed' },
        {
          label: 'Heterocigosidad: observada y H₀(1 - 1/N)ⁿ',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(\\text{fijación}) = p_0 = ${formatNumber(p0, 2)}, \\qquad \\bar{H}_{${g}} = 2p_0(1-p_0)\\left(1 - \\tfrac{1}{${N}}\\right)^{${g}} = ${formatNumber(hExact(g), 4)}`}
      />
      <ProcessCanvas
        times={times}
        paths={paths}
        revealed={g + 1}
        yDomain={[-0.05, 1.05]}
        label={description}
        xLabel="generación"
        levels={[
          { y: 1, color: DATA_COLORS.positive, dashed: true, label: 'fijación' },
          { y: 0, color: DATA_COLORS.negative, dashed: true, label: 'pérdida' },
        ]}
        aspect={0.42}
      />
      <p className={styles.panelTitle}>Heterocigosidad media de las poblaciones</p>
      <SeriesChart
        series={[
          { points: hSeries, color: DATA_COLORS.secondary, width: 2.5 },
          {
            points: Array.from({ length: 101 }, (_, i) => ({
              x: (generations * i) / 100,
              y: hExact((generations * i) / 100),
            })),
            color: DATA_COLORS.text,
            dashed: true,
            width: 1.5,
          },
        ]}
        xDomain={[0, generations]}
        yDomain={[0, 0.55]}
        label="Heterocigosidad media observada y esperada contra las generaciones"
        xLabel="generación"
        aspect={0.3}
        minHeight={170}
      />
    </VizFrame>
  );
}
