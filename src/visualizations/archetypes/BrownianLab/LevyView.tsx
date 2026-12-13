import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import {
  jumpDiffusionMoments,
  jumpDiffusionPath,
  largestIncrement,
  stableLevyPath,
} from '../../../lib/stochastic/levy.ts';
import { DATA_COLORS, SERIES_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasMark, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import styles from './BrownianLab.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS = 500;
const HORIZON = 1;
const FRAMES = 100;
const FRAMES_PER_SECOND = 10;
const DRAWN = 12;
const HIGHLIGHTED = 3;
/** Histogram window in standard deviations of the matched normal. */
const WINDOW_SD = 5;
/** Smallest spread of the histogram window, used at t = 0 when every path is at 0. */
const MIN_SPREAD = 0.05;
/** Interquartile range of a standard normal. */
const IQR_PER_SD = 1.349;

const KIND_LABELS = {
  saltos: 'Difusión con saltos (Merton)',
  estable: 'Movimiento de Lévy α-estable',
} as const;

interface LevyViewProps {
  config: ModeConfig<'levy'>;
  title: string;
  seed: number;
}

/**
 * Lévy processes: independent and stationary increments, but jumps allowed.
 * The jump diffusion adds a compound Poisson process to Brownian motion; the
 * alpha-stable motion has no Brownian part and jumps of every size. The
 * histogram at the current time is compared with a normal of the same mean
 * and variance (or, for stable motion, of the same spread), which misses the
 * heavy tails.
 */
export function LevyView({ config, title, seed: initialSeed }: LevyViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'tipo',
        label: 'Proceso',
        options: (['saltos', 'estable'] as const).map((value) => ({
          value,
          label: KIND_LABELS[value],
        })),
        default: config.tipo ?? 'saltos',
      },
      {
        type: 'number',
        key: 'lambda',
        label: 'Tasa de saltos',
        symbol: 'λ',
        min: 0,
        max: 20,
        step: 0.5,
        digits: 1,
        default: config.lambda ?? 5,
        shownWhen: { key: 'tipo', values: ['saltos'] },
      },
      {
        type: 'number',
        key: 'salto',
        label: 'Media del salto',
        symbol: 'm',
        min: -1,
        max: 1,
        step: 0.05,
        digits: 2,
        default: config.salto ?? -0.2,
        shownWhen: { key: 'tipo', values: ['saltos'] },
      },
      {
        type: 'number',
        key: 'alfa',
        label: 'Índice de estabilidad',
        symbol: 'α',
        min: 1.1,
        max: 2,
        step: 0.05,
        digits: 2,
        default: config.alfa ?? 1.5,
        shownWhen: { key: 'tipo', values: ['estable'] },
      },
    ],
    [config.tipo, config.lambda, config.salto, config.alfa],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const kind = values.tipo as 'saltos' | 'estable';
  const lambda = Number(values.lambda);
  const jumpMean = Number(values.salto);
  const alpha = Number(values.alfa);
  const sigma = config.sigma ?? 0.2;
  const jumpSd = config.desviacionSalto ?? 0.1;
  const count = config.trayectorias ?? 2000;
  const seed = useSeed(initialSeed);
  const jumpParams = useMemo(
    () => ({ mu: 0, sigma, lambda, jumpMean, jumpSd }),
    [sigma, lambda, jumpMean, jumpSd],
  );

  const run = useMemo(() => {
    const random = new Random(seed.seed);
    if (kind === 'saltos') {
      const paths = Array.from({ length: count }, () =>
        jumpDiffusionPath(jumpParams, STEPS, HORIZON, random),
      );
      return { values: paths.map((p) => p.values), jumps: paths.map((p) => p.jumps) };
    }
    const paths = Array.from({ length: count }, () =>
      stableLevyPath(alpha, 1, STEPS, HORIZON, random),
    );
    return { values: paths, jumps: paths.map(() => [] as number[]) };
  }, [seed.seed, kind, count, jumpParams, alpha]);

  const { index, playback } = useStepTimeline({
    count: FRAMES,
    rate: FRAMES_PER_SECOND,
    resetKey: `${seed.seed}|${kind}|${lambda}|${jumpMean}|${alpha}|${count}`,
  });
  const step = Math.round((STEPS * index) / FRAMES);
  const t = (HORIZON * step) / STEPS;
  const slice = run.values.map((p) => p[step] ?? 0);
  const sliceMean = mean(slice);
  const sliceVariance = slice.length > 1 ? variance(slice) : 0;
  const moments = kind === 'saltos' ? jumpDiffusionMoments(jumpParams, t) : null;
  const jumpCount = run.jumps
    .slice(0, DRAWN)
    .reduce((sum, list) => sum + list.filter((i) => i <= step).length, 0);
  const largest = largestIncrement(run.values[0]?.subarray(0, step + 1) ?? []);
  // Spread used for the matched normal: the exact variance with jumps, the interquartile range for stable laws.
  const sorted = [...slice].sort((a, b) => a - b);
  const iqr =
    (sorted[Math.floor(0.75 * sorted.length)] ?? 0) -
    (sorted[Math.floor(0.25 * sorted.length)] ?? 0);
  const matchedSd = Math.max(MIN_SPREAD, moments ? Math.sqrt(moments.variance) : iqr / IQR_PER_SD);
  const matchedMean = moments ? moments.mean : (sorted[Math.floor(sorted.length / 2)] ?? 0);
  const beyond =
    slice.filter((v) => Math.abs(v - matchedMean) > 3 * matchedSd).length /
    Math.max(1, slice.length);
  const f = (v: number, d = 3) => formatNumber(v, d);

  let low = Infinity;
  let high = -Infinity;
  for (const p of run.values.slice(0, DRAWN)) {
    for (const v of p) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  const pad = (high - low) * 0.08 + 1e-6;
  const series: CanvasSeries[] = run.values.slice(0, DRAWN).map((p, i) => ({
    values: p,
    x0: 0,
    dx: HORIZON / STEPS,
    count: step + 1,
    color: i < HIGHLIGHTED ? (SERIES_COLORS[i] ?? DATA_COLORS.primary) : DATA_COLORS.neutral,
    width: i < HIGHLIGHTED ? 1.6 : 1,
    alpha: i < HIGHLIGHTED ? 1 : 0.5,
  }));
  const marks: CanvasMark[] = run.jumps
    .slice(0, HIGHLIGHTED)
    .flatMap((list, i) =>
      list
        .filter((k) => k <= step)
        .map((k) => ({
          x: (HORIZON * k) / STEPS,
          y: run.values[i]?.[k] ?? 0,
          color: DATA_COLORS.highlight,
          radius: 3,
        })),
    );
  const domain: [number, number] = [
    matchedMean - WINDOW_SD * matchedSd,
    matchedMean + WINDOW_SD * matchedSd,
  ];
  const bins = makeBins(domain[0], domain[1], null);

  const header =
    kind === 'saltos'
      ? `X_t = ${f(sigma, 2)}\\, W_t + \\sum_{i=1}^{N_t} Y_i, \\quad N_t \\sim \\text{Poisson}(${f(lambda, 1)}\\, t), \\quad Y_i \\sim \\mathcal{N}(${f(jumpMean, 2)}, ${f(jumpSd, 2)}^2), \\quad \\operatorname{Var}(X_{${f(t, 2)}}) = ${f(moments?.variance ?? 0)}`
      : `X_t - X_s \\overset{d}{=} (t - s)^{1/\\alpha} S_\\alpha, \\qquad \\alpha = ${f(alpha, 2)}, \\qquad P(|X_1| > x) \\sim C x^{-${f(alpha, 2)}}`;
  const description =
    `${KIND_LABELS[kind]}. En t = ${f(t, 2)} la mediana de ${count} trayectorias es ${f(sorted[Math.floor(sorted.length / 2)] ?? 0)}` +
    (moments
      ? `, la media ${f(sliceMean)} (exacta ${f(moments.mean)}) y la varianza ${f(sliceVariance)} (exacta ${f(moments.variance)})`
      : '') +
    `. El ${f(beyond * 100, 2)} % de los valores está a más de 3 desviaciones de la normal comparable, contra 0.27 % para una normal.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: f(t, 2) },
        ...(moments
          ? [
              { label: 'Media simulada / exacta', value: `${f(sliceMean)} / ${f(moments.mean)}` },
              {
                label: 'Varianza simulada / exacta',
                value: `${f(sliceVariance)} / ${f(moments.variance)}`,
              },
              {
                label: 'Saltos en las trayectorias dibujadas',
                value: String(jumpCount),
                color: DATA_COLORS.highlight,
              },
            ]
          : [{ label: 'Rango intercuartílico', value: f(iqr) }]),
        { label: 'Mayor incremento de la trayectoria 1', value: f(largest) },
        {
          label: 'Fuera de 3 desviaciones',
          value: `${f(beyond * 100, 2)} %`,
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Trayectorias destacadas', color: DATA_COLORS.primary, shape: 'line' },
        ...(kind === 'saltos'
          ? [{ label: 'Saltos', color: DATA_COLORS.highlight, shape: 'circle' as const }]
          : []),
        { label: 'Distribución en t', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Normal comparable', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Trayectorias</p>
          <LineCanvas
            series={series}
            marks={marks}
            xDomain={[0, HORIZON]}
            yDomain={[low - pad, high + pad]}
            label={description}
            xLabel="tiempo t"
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Distribución en t = {f(t, 2)}</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(slice, bins)}
            curves={
              t > 0
                ? [
                    {
                      f: (x: number) => normal(matchedMean, matchedSd).pdf(x),
                      color: DATA_COLORS.tertiary,
                    },
                  ]
                : []
            }
            domain={domain}
            label={`Histograma de las ${count} trayectorias en t = ${f(t, 2)} contra una normal comparable.`}
            axisLabel="valor de X"
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
