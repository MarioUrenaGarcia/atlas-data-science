import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  brownianPath,
  runningQuadraticVariation,
  variationSum,
} from '../../../lib/stochastic/brownian.ts';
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

const LEVELS_PER_SECOND = 1.2;
/** Partitions coarser than this are drawn with their points marked. */
const MAX_MARKED = 64;

interface VariationViewProps {
  config: ModeConfig<'variacion'>;
  title: string;
  seed: number;
}

/**
 * Sums of squared and absolute increments of one path of sigma W over finer
 * and finer partitions of [0, T]. The squared sum settles at sigma^2 T, the
 * quadratic variation, while the absolute sum grows like the square root of
 * the number of intervals: the total variation is infinite.
 */
export function VariationView({ config, title, seed: initialSeed }: VariationViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'horizonte',
        label: 'Horizonte',
        symbol: 'T',
        min: 0.25,
        max: 4,
        step: 0.25,
        digits: 2,
        default: config.horizonte ?? 1,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Volatilidad',
        symbol: 'σ',
        min: 0.2,
        max: 3,
        step: 0.1,
        digits: 1,
        default: config.sigma ?? 1,
      },
      {
        type: 'number',
        key: 'nivelMaximo',
        label: 'Partición más fina (potencia de 2)',
        symbol: 'L',
        min: 6,
        max: 14,
        step: 1,
        default: config.nivelMaximo ?? 12,
      },
    ],
    [config.horizonte, config.sigma, config.nivelMaximo],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const horizon = Number(values.horizonte);
  const sigma = Number(values.sigma);
  const maxLevel = Number(values.nivelMaximo);
  const seed = useSeed(initialSeed);
  const finest = 2 ** maxLevel;

  const run = useMemo(() => {
    const path = brownianPath(finest, horizon, new Random(seed.seed)).map((v) => sigma * v);
    const sums = Array.from({ length: maxLevel + 1 }, (_, k) => {
      const stride = 2 ** (maxLevel - k);
      return {
        n: 2 ** k,
        quadratic: variationSum(path, stride, 2),
        absolute: variationSum(path, stride, 1),
      };
    });
    return { path, sums, running: runningQuadraticVariation(path) };
  }, [finest, horizon, sigma, maxLevel, seed.seed]);
  const { path, sums, running } = run;

  const { index, playback } = useStepTimeline({
    count: maxLevel,
    labels: sums.map((s) => `n = ${s.n}`),
    rate: LEVELS_PER_SECOND,
    resetKey: `${seed.seed}|${horizon}|${sigma}|${maxLevel}`,
  });
  const current = sums[index] ?? sums[0];
  const n = current?.n ?? 1;
  const stride = finest / n;
  const coarse = Float64Array.from({ length: n + 1 }, (_, k) => path[k * stride] ?? 0);
  const target = sigma * sigma * horizon;
  const expectedAbsolute = sigma * Math.sqrt((2 * horizon * n) / Math.PI);
  const shown = sums.slice(0, index + 1);
  let low = Infinity;
  let high = -Infinity;
  for (const v of path) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  const pad = (high - low) * 0.08 + 1e-9;
  const f = (v: number, d = 3) => formatNumber(v, d);
  const maxAbsolute = Math.max(...sums.map((s) => s.absolute), target);

  const header = `n = ${n}: \\quad \\sum_{k=1}^{${n}} (\\Delta W_k)^2 = ${f(current?.quadratic ?? 0)} \\;\\to\\; \\sigma^2 T = ${f(target)}, \\qquad \\sum_{k=1}^{${n}} |\\Delta W_k| = ${f(current?.absolute ?? 0, 2)}`;
  const description =
    `Partición de [0, ${f(horizon, 2)}] en ${n} intervalos. La suma de cuadrados de los incrementos vale ${f(current?.quadratic ?? 0)}, ` +
    `contra la variación cuadrática σ²T = ${f(target)}; la suma de valores absolutos vale ${f(current?.absolute ?? 0, 2)} y sigue creciendo como √n.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Intervalos de la partición n', value: String(n) },
        {
          label: 'Suma de cuadrados Σ(ΔW)²',
          value: f(current?.quadratic ?? 0, 4),
          color: DATA_COLORS.primary,
        },
        { label: 'Variación cuadrática σ²T', value: f(target, 4), color: DATA_COLORS.secondary },
        {
          label: 'Suma de valores absolutos Σ|ΔW|',
          value: f(current?.absolute ?? 0, 2),
          color: DATA_COLORS.highlight,
        },
        { label: 'Valor esperado σ√(2Tn/π)', value: f(expectedAbsolute, 2) },
      ]}
      legend={[
        { label: 'Trayectoria σW', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Poligonal de la partición', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Suma de cuadrados', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Suma de valores absolutos', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'σ²T y σ²t', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Trayectoria y partición con {n} intervalos</p>
      <LineCanvas
        series={[
          {
            values: path,
            x0: 0,
            dx: horizon / finest,
            color: DATA_COLORS.neutral,
            width: 1,
            alpha: 0.7,
          },
          { values: coarse, x0: 0, dx: horizon / n, color: DATA_COLORS.primary, width: 1.8 },
          ...(n <= MAX_MARKED
            ? [{ values: coarse, x0: 0, dx: horizon / n, color: DATA_COLORS.primary, dots: true }]
            : []),
        ]}
        xDomain={[0, horizon]}
        yDomain={[low - pad, high + pad]}
        label={description}
        xLabel="tiempo t"
        aspect={0.38}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Sumas contra el número de intervalos</p>
          <SeriesChart
            series={[
              {
                points: shown.map((s) => ({ x: s.n, y: s.quadratic })),
                color: DATA_COLORS.primary,
                width: 1.8,
                dots: true,
              },
              {
                points: shown.map((s) => ({ x: s.n, y: s.absolute })),
                color: DATA_COLORS.highlight,
                width: 1.8,
                dots: true,
              },
              {
                points: [
                  { x: 1, y: target },
                  { x: finest, y: target },
                ],
                color: DATA_COLORS.secondary,
                dashed: true,
              },
            ]}
            xDomain={[1, finest]}
            yDomain={[Math.min(target, ...sums.map((s) => s.quadratic)) / 4, maxAbsolute * 2]}
            logX
            logY
            xLabel="intervalos n"
            label={`Suma de cuadrados y de valores absolutos de los incrementos para particiones de 1 a ${n} intervalos.`}
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Variación cuadrática acumulada hasta t</p>
          <LineCanvas
            series={[
              {
                values: running,
                x0: 0,
                dx: horizon / finest,
                color: DATA_COLORS.primary,
                width: 1.6,
              },
              {
                values: [0, target],
                x0: 0,
                dx: horizon,
                color: DATA_COLORS.secondary,
                width: 1.2,
                dashed: true,
              },
            ]}
            xDomain={[0, horizon]}
            yDomain={[0, Math.max(target, running[finest] ?? 0) * 1.1]}
            label={`Suma acumulada de cuadrados en la partición más fina contra la recta σ²t; al final vale ${f(running[finest] ?? 0)}.`}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
      </div>
    </VizFrame>
  );
}
