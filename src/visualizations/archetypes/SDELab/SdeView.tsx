import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import { brownianIncrements, integrate } from '../../../lib/stochastic/sde.ts';
import { DATA_COLORS, SERIES_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import { MODEL_LABELS, modelSpec } from './models.ts';
import { SDE_MODEL_IDS, type ModeConfig, type SdeModelId } from './schema.ts';
import styles from './SDELab.module.css';

const STEPS = 400;
const FRAMES = 80;
const FRAMES_PER_SECOND = 8;
const DRAWN = 40;
const HIGHLIGHTED = 3;

interface SdeViewProps {
  config: ModeConfig<'ede'>;
  title: string;
  seed: number;
}

/**
 * Many solutions of one stochastic differential equation, integrated with
 * Euler-Maruyama on a fine grid, and the histogram of their values at the
 * current time. The density moves, spreads and changes shape according to
 * the drift and the diffusion; when the moments are known they are drawn as
 * the reference.
 */
export function SdeView({ config, title, seed: initialSeed }: SdeViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'modelo',
        label: 'Modelo',
        options: SDE_MODEL_IDS.map((value) => ({ value, label: MODEL_LABELS[value] })),
        default: config.modelo ?? 'ornstein-uhlenbeck',
      },
      {
        type: 'number',
        key: 'inicial',
        label: 'Valor inicial',
        symbol: 'X₀',
        min: -3,
        max: 3,
        step: 0.1,
        digits: 1,
        default: config.inicial ?? 2,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Intensidad del ruido',
        symbol: 'σ',
        min: 0.05,
        max: 2,
        step: 0.05,
        digits: 2,
        default: config.sigma ?? 0.5,
      },
      {
        type: 'number',
        key: 'trayectorias',
        label: 'Trayectorias',
        symbol: 'M',
        min: 50,
        max: 2000,
        step: 50,
        default: config.trayectorias ?? 800,
      },
    ],
    [config.modelo, config.inicial, config.sigma, config.trayectorias],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const modelId = values.modelo as SdeModelId;
  const x0 = Number(values.inicial);
  const sigma = Number(values.sigma);
  const count = Number(values.trayectorias);
  const horizon = config.horizonte ?? 4;
  const seed = useSeed(initialSeed);
  const spec = useMemo(() => modelSpec(modelId, sigma), [modelId, sigma]);
  const dt = horizon / STEPS;

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () =>
      integrate(spec.sde, x0, brownianIncrements(STEPS, dt, random), dt, 'euler-maruyama'),
    );
  }, [seed.seed, count, spec, x0, dt]);

  const { index, playback } = useStepTimeline({
    count: FRAMES,
    rate: FRAMES_PER_SECOND,
    resetKey: `${seed.seed}|${modelId}|${x0}|${sigma}|${count}|${horizon}`,
  });
  const step = Math.round((STEPS * index) / FRAMES);
  const t = step * dt;
  const slice = paths.map((p) => p[step] ?? 0);
  const sliceMean = mean(slice);
  const sliceVariance = slice.length > 1 ? variance(slice) : 0;
  const moments = spec.moments ? spec.moments(x0, t) : null;
  const positive = slice.filter((v) => v > 0).length / Math.max(1, slice.length);

  let low = Infinity;
  let high = -Infinity;
  for (const p of paths.slice(0, DRAWN)) {
    for (const v of p) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  for (const v of slice) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  const pad = (high - low) * 0.08 + 1e-6;
  const domain: [number, number] = [low - pad, high + pad];
  const series: CanvasSeries[] = paths.slice(0, DRAWN).map((p, i) => ({
    values: p,
    x0: 0,
    dx: dt,
    count: step + 1,
    color: i < HIGHLIGHTED ? (SERIES_COLORS[i] ?? DATA_COLORS.primary) : DATA_COLORS.neutral,
    width: i < HIGHLIGHTED ? 1.6 : 1,
    alpha: i < HIGHLIGHTED ? 1 : 0.4,
  }));
  const bins = makeBins(domain[0], domain[1], null);
  const densities = binValues(slice, bins);
  const curves =
    moments && t > 0 && moments.variance > 0 && modelId === 'ornstein-uhlenbeck'
      ? [
          {
            f: (x: number) => normal(moments.mean, Math.sqrt(moments.variance)).pdf(x),
            color: DATA_COLORS.secondary,
          },
        ]
      : [];
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = `${spec.tex}, \\qquad X_0 = ${f(x0, 1)}, \\qquad t = ${f(t, 2)}: \\ \\bar{X}_t = ${f(sliceMean)}${moments ? ` \\ (\\mathbb{E}[X_t] = ${f(moments.mean)})` : ''}`;
  const description =
    `${spec.label} con σ = ${f(sigma, 2)} desde X₀ = ${f(x0, 1)}. En t = ${f(t, 2)} la media de las ${count} soluciones es ${f(sliceMean)} y su varianza ${f(sliceVariance)}` +
    (moments ? `; las exactas son ${f(moments.mean)} y ${f(moments.variance)}` : '') +
    `. El ${f(positive * 100, 1)} % de las soluciones es positivo.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: f(t, 2) },
        { label: 'Media simulada', value: f(sliceMean), color: DATA_COLORS.primary },
        ...(moments
          ? [{ label: 'Media exacta', value: f(moments.mean), color: DATA_COLORS.secondary }]
          : []),
        { label: 'Varianza simulada', value: f(sliceVariance) },
        ...(moments ? [{ label: 'Varianza exacta', value: f(moments.variance) }] : []),
        { label: 'Fracción positiva', value: `${f(positive * 100, 1)} %` },
      ]}
      legend={[
        { label: 'Soluciones destacadas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Otras soluciones', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Distribución en el tiempo actual',
          color: DATA_COLORS.secondary,
          shape: 'square',
        },
        ...(curves.length > 0
          ? [
              {
                label: 'Densidad normal exacta',
                color: DATA_COLORS.secondary,
                shape: 'line' as const,
              },
            ]
          : []),
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Soluciones de la ecuación</p>
          <LineCanvas
            series={series}
            xDomain={[0, horizon]}
            yDomain={domain}
            vRules={[{ value: t, color: DATA_COLORS.highlight, dashed: true }]}
            label={description}
            xLabel="tiempo t"
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Distribución de X en t = {f(t, 2)}</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={densities}
            curves={curves}
            domain={domain}
            label={`Histograma de las ${count} soluciones en t = ${f(t, 2)}.`}
            axisLabel="valor de X"
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
