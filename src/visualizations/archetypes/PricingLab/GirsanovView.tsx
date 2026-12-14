import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { brownianPath } from '../../../lib/stochastic/brownian.ts';
import { girsanovDensity } from '../../../lib/stochastic/pricing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import styles from './PricingLab.module.css';
import type { ModeConfig } from './schema.ts';

const HORIZON = 1;
const STEPS = 200;
const BATCHES = 40;
const BATCHES_PER_SECOND = 6;
const DRAWN = 60;
const WINDOW: [number, number] = [-4.5, 4.5];

/** Weighted histogram densities: each value counts with its weight, normalized to unit area. */
function weightedDensities(
  values: readonly number[],
  weights: readonly number[],
  start: number,
  width: number,
  count: number,
): number[] {
  const mass = new Array<number>(count).fill(0);
  let total = 0;
  values.forEach((v, i) => {
    const w = weights[i] ?? 0;
    total += w;
    const k = Math.floor((v - start) / width);
    if (k >= 0 && k < count) mass[k] = (mass[k] ?? 0) + w;
  });
  return mass.map((m) => (total > 0 ? m / (total * width) : 0));
}

interface GirsanovViewProps {
  config: ModeConfig<'girsanov'>;
  title: string;
  seed: number;
}

/**
 * Girsanov's theorem as a reweighting of paths. Brownian paths are simulated
 * under P; each one receives the weight Z_T = exp(theta W_T - theta^2 T / 2).
 * Under the reweighted measure Q, W_t - theta t is again a Brownian motion,
 * so the weighted histogram of W_T is centered at theta T while the plain one
 * stays at 0. The paths drawn darker are the ones Q favors.
 */
export function GirsanovView({ config, title, seed: initialSeed }: GirsanovViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'theta',
        label: 'Deriva bajo la nueva medida',
        symbol: 'θ',
        min: -2,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.theta ?? 1,
      },
    ],
    [config.theta],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const theta = Number(values.theta);
  const count = config.trayectorias ?? 2000;
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => brownianPath(STEPS, HORIZON, random));
  }, [seed.seed, count]);
  const ends = useMemo(() => paths.map((p) => p[STEPS] ?? 0), [paths]);
  const weights = useMemo(() => ends.map((w) => girsanovDensity(theta, w, HORIZON)), [ends, theta]);

  const { index, playback } = useStepTimeline({
    count: BATCHES,
    rate: BATCHES_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${theta}`,
  });
  const used = Math.max(1, Math.round((count * index) / BATCHES));
  const usedEnds = ends.slice(0, used);
  const usedWeights = weights.slice(0, used);
  const weightSum = usedWeights.reduce((s, w) => s + w, 0);
  const meanWeight = weightSum / used;
  const plainMean = usedEnds.reduce((s, w) => s + w, 0) / used;
  const weightedMean =
    usedEnds.reduce((s, w, i) => s + w * (usedWeights[i] ?? 0), 0) / Math.max(weightSum, 1e-12);
  const ess =
    (weightSum * weightSum) /
    Math.max(
      usedWeights.reduce((s, w) => s + w * w, 0),
      1e-12,
    );
  const f = (v: number, d = 3) => formatNumber(v, d);

  const topWeight = Math.max(...weights.slice(0, DRAWN), 1e-12);
  const series: CanvasSeries[] = paths.slice(0, Math.min(DRAWN, used)).map((p, i) => ({
    values: p,
    x0: 0,
    dx: HORIZON / STEPS,
    color: DATA_COLORS.primary,
    width: 1.2,
    alpha: 0.08 + 0.9 * Math.min(1, (weights[i] ?? 0) / topWeight),
  }));
  const bins = makeBins(WINDOW[0], WINDOW[1], null);
  const plain = weightedDensities(
    usedEnds,
    usedEnds.map(() => 1),
    bins.start,
    bins.width,
    bins.count,
  );
  const reweighted = weightedDensities(usedEnds, usedWeights, bins.start, bins.width, bins.count);

  const header = `Z_T = \\frac{dQ}{dP} = e^{\\theta W_T - \\theta^2 T/2}, \\quad \\theta = ${f(theta, 1)}: \\quad \\bar{Z} = ${f(meanWeight)} \\approx 1, \\quad \\mathbb{E}_Q[W_T] \\approx ${f(weightedMean)} \\approx \\theta T`;
  const description =
    `Con ${used} trayectorias simuladas bajo P y θ = ${f(theta, 1)}, el peso medio es ${f(meanWeight)}; ` +
    `la media de W_T sin pesos es ${f(plainMean)} y con pesos ${f(weightedMean)}, cerca de θT = ${f(theta * HORIZON, 1)}. ` +
    `El tamaño efectivo de la muestra ponderada es ${f(ess, 0)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Trayectorias usadas', value: String(used) },
        {
          label: 'Peso medio E_P[Z_T] (exacto 1)',
          value: f(meanWeight),
          color: DATA_COLORS.highlight,
        },
        { label: 'Media de W_T bajo P', value: f(plainMean), color: DATA_COLORS.neutral },
        { label: 'Media de W_T bajo Q', value: f(weightedMean), color: DATA_COLORS.primary },
        { label: 'Valor exacto θT', value: f(theta * HORIZON, 2) },
        { label: 'Tamaño efectivo', value: `${f(ess, 0)} de ${used}` },
      ]}
      legend={[
        {
          label: 'Trayectorias bajo P, más oscuras con más peso',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Histograma sin pesos y N(0, T)', color: DATA_COLORS.neutral, shape: 'square' },
        { label: 'Histograma con pesos y N(θT, T)', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Trayectorias simuladas bajo P, sombreadas por su peso Z_T</p>
      <LineCanvas
        series={series}
        xDomain={[0, HORIZON]}
        yDomain={WINDOW}
        hRules={[{ value: 0, color: DATA_COLORS.muted, dashed: true }]}
        label={description}
        xLabel="tiempo t"
        aspect={0.35}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>W_T sin pesos: medida P</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={plain}
            curves={[
              { f: (x: number) => normal(0, Math.sqrt(HORIZON)).pdf(x), color: DATA_COLORS.text },
            ]}
            domain={WINDOW}
            label="Histograma de W_T sin pesos contra la normal con media 0."
            axisLabel="W_T"
            color={DATA_COLORS.neutral}
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>W_T con pesos Z_T: medida Q</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={reweighted}
            curves={[
              {
                f: (x: number) => normal(theta * HORIZON, Math.sqrt(HORIZON)).pdf(x),
                color: DATA_COLORS.text,
              },
            ]}
            domain={WINDOW}
            label={`Histograma ponderado de W_T contra la normal con media θT = ${f(theta * HORIZON, 1)}.`}
            axisLabel="W_T"
            aspect={0.7}
          />
        </div>
      </div>
    </VizFrame>
  );
}
