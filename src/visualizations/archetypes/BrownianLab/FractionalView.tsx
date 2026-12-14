import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { logLogSlope } from '../../../lib/stochastic/brownian.ts';
import {
  circulantEigenvalues,
  fbmPath,
  fgnAutocovariance,
} from '../../../lib/stochastic/fractional.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { LineCanvas } from '../../shared/LineCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './BrownianLab.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS = 1024;
const HORIZON = 1;
const FRAMES = 64;
const FRAMES_PER_SECOND = 8;
const LAGS = 10;
/** Paths used to estimate the variance scaling. */
const PATHS = 200;
/** Time lags, in grid steps, of the variance scaling plot. */
const SCALES = [1, 2, 4, 8, 16, 32, 64, 128, 256];

interface FractionalViewProps {
  config: ModeConfig<'fraccional'>;
  title: string;
  seed: number;
}

/**
 * Fractional Brownian motion with Hurst exponent H against ordinary Brownian
 * motion driven by the same random numbers. With H > 1/2 the increments are
 * positively correlated and the path is smoother and more persistent; with
 * H < 1/2 they are negatively correlated and the path is rougher and
 * anti-persistent. The variance of an increment over a lag h grows like
 * h^{2H}, so its log-log slope estimates 2H.
 */
export function FractionalView({ config, title, seed: initialSeed }: FractionalViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'hurst',
        label: 'Exponente de Hurst',
        symbol: 'H',
        min: 0.1,
        max: 0.9,
        step: 0.05,
        digits: 2,
        default: config.hurst ?? 0.75,
      },
    ],
    [config.hurst],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const hurst = Number(values.hurst);
  const seed = useSeed(initialSeed);

  const run = useMemo(() => {
    const eigen = circulantEigenvalues(STEPS, hurst);
    const brownianEigen = circulantEigenvalues(STEPS, 0.5);
    const main = fbmPath(STEPS, hurst, HORIZON, new Random(seed.seed), eigen);
    const reference = fbmPath(STEPS, 0.5, HORIZON, new Random(seed.seed), brownianEigen);
    const random = new Random(seed.seed + 1);
    const sums = SCALES.map(() => 0);
    const counts = SCALES.map(() => 0);
    const lagSums = new Array<number>(LAGS + 1).fill(0);
    let lagCount = 0;
    for (let p = 0; p < PATHS; p += 1) {
      const path = fbmPath(STEPS, hurst, HORIZON, random, eigen);
      SCALES.forEach((h, k) => {
        for (let i = h; i <= STEPS; i += h) {
          const d = (path[i] ?? 0) - (path[i - h] ?? 0);
          sums[k] = (sums[k] ?? 0) + d * d;
          counts[k] = (counts[k] ?? 0) + 1;
        }
      });
      const increments = Array.from(
        { length: STEPS },
        (_, i) => ((path[i + 1] ?? 0) - (path[i] ?? 0)) * STEPS ** hurst,
      );
      for (let lag = 0; lag <= LAGS; lag += 1) {
        let s = 0;
        for (let i = 0; i + lag < STEPS; i += 1)
          s += (increments[i] ?? 0) * (increments[i + lag] ?? 0);
        lagSums[lag] = (lagSums[lag] ?? 0) + s / (STEPS - lag);
      }
      lagCount += 1;
    }
    const scaling = SCALES.map((h, k) => ({
      x: h / STEPS,
      y: (sums[k] ?? 0) / Math.max(1, counts[k] ?? 1),
    }));
    const empiricalLags = lagSums.map((s) => s / lagCount);
    return { main, reference, scaling, empiricalLags };
  }, [hurst, seed.seed]);
  const { main, reference, scaling, empiricalLags } = run;

  const { index, playback } = useStepTimeline({
    count: FRAMES,
    rate: FRAMES_PER_SECOND,
    resetKey: `${seed.seed}|${hurst}`,
  });
  const step = Math.round((STEPS * index) / FRAMES);
  const slope = logLogSlope(scaling);
  const rho1 = fgnAutocovariance(1, hurst);
  const f = (v: number, d = 3) => formatNumber(v, d);

  let low = Infinity;
  let high = -Infinity;
  for (const p of [main, reference]) {
    for (const v of p) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  const pad = (high - low) * 0.08 + 1e-6;

  const header = `\\operatorname{Cov}(B^H_s, B^H_t) = \\tfrac{1}{2}\\big(s^{2H} + t^{2H} - |t - s|^{2H}\\big), \\quad H = ${f(hurst, 2)}, \\quad \\rho(1) = 2^{2H - 1} - 1 = ${f(rho1)}, \\quad \\text{pendiente } ${f(slope, 2)} \\approx 2H = ${f(2 * hurst, 2)}`;
  const description =
    `Movimiento browniano fraccional con H = ${f(hurst, 2)} junto al movimiento browniano ordinario. ` +
    `La correlación entre incrementos consecutivos es ${f(rho1)}; la pendiente de la varianza de los incrementos contra el desfase en escala logarítmica es ${f(slope, 2)}, cerca de 2H = ${f(2 * hurst, 2)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Exponente de Hurst H', value: f(hurst, 2) },
        {
          label: 'Correlación de incrementos consecutivos ρ(1)',
          value: f(rho1),
          color: rho1 >= 0 ? DATA_COLORS.positive : DATA_COLORS.negative,
        },
        { label: 'ρ(1) estimada', value: f(empiricalLags[1] ?? 0) },
        {
          label: 'Pendiente de la varianza (≈ 2H)',
          value: f(slope, 3),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Comportamiento',
          value: hurst > 0.5 ? 'persistente' : hurst < 0.5 ? 'antipersistente' : 'browniano',
        },
      ]}
      legend={[
        { label: 'Browniano fraccional', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Browniano ordinario, H = 1/2', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Autocorrelación teórica', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Autocorrelación estimada', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Trayectorias con los mismos números aleatorios</p>
      <LineCanvas
        series={[
          {
            values: reference,
            x0: 0,
            dx: HORIZON / STEPS,
            count: step + 1,
            color: DATA_COLORS.neutral,
            width: 1,
          },
          {
            values: main,
            x0: 0,
            dx: HORIZON / STEPS,
            count: step + 1,
            color: DATA_COLORS.primary,
            width: 1.6,
          },
        ]}
        xDomain={[0, HORIZON]}
        yDomain={[low - pad, high + pad]}
        label={description}
        xLabel="tiempo t"
        aspect={0.35}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Autocorrelación de los incrementos</p>
          <SeriesChart
            series={[
              {
                points: Array.from({ length: LAGS + 1 }, (_, k) => ({
                  x: k,
                  y: fgnAutocovariance(k, hurst),
                })),
                color: DATA_COLORS.secondary,
                width: 1.6,
              },
              {
                points: empiricalLags.map((y, k) => ({ x: k, y })),
                color: DATA_COLORS.highlight,
                width: 0,
                dots: true,
              },
            ]}
            xDomain={[0, LAGS]}
            yDomain={[-0.5, 1]}
            xLabel="desfase k"
            label={`Autocorrelación teórica y estimada de los incrementos para H = ${f(hurst, 2)}.`}
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Varianza del incremento contra el desfase</p>
          <SeriesChart
            series={[
              { points: scaling, color: DATA_COLORS.primary, width: 1.6, dots: true },
              {
                points: scaling.map((p) => ({ x: p.x, y: p.x ** (2 * hurst) })),
                color: DATA_COLORS.muted,
                width: 1,
                dashed: true,
              },
            ]}
            xDomain={[(SCALES[0] ?? 1) / STEPS, (SCALES[SCALES.length - 1] ?? STEPS) / STEPS]}
            yDomain={[
              Math.min(...scaling.map((p) => p.y)) / 2,
              Math.max(...scaling.map((p) => p.y)) * 2,
            ]}
            logX
            logY
            xLabel="desfase h"
            label={`Varianza de los incrementos contra el desfase en escala logarítmica, con pendiente ${f(slope, 2)}.`}
            aspect={0.7}
          />
        </div>
      </div>
    </VizFrame>
  );
}
