import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  brownianPath,
  runningItoIntegral,
  stochasticSums,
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
import styles from './ItoLemma.module.css';
import type { ModeConfig } from './schema.ts';

const LEVELS_PER_SECOND = 1.2;
/** Partitions up to this size are drawn with one rectangle per interval. */
const MAX_DRAWN = 32;

interface IntegralViewProps {
  config: ModeConfig<'integral'>;
  title: string;
  seed: number;
}

/**
 * The integral of W against dW as a limit of Riemann sums on finer and finer
 * partitions of one path. With the integrand at the left end of each
 * interval (Itô) the sums settle at (W_T^2 - T) / 2; at the midpoint
 * (Stratonovich) at W_T^2 / 2; at the right end at (W_T^2 + T) / 2. The gap
 * of T between left and right is the quadratic variation, which never
 * disappears, so the choice of point matters.
 */
export function IntegralView({ config, title, seed: initialSeed }: IntegralViewProps) {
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
        key: 'nivelMaximo',
        label: 'Partición más fina (potencia de 2)',
        symbol: 'L',
        min: 6,
        max: 14,
        step: 1,
        default: config.nivelMaximo ?? 12,
      },
    ],
    [config.horizonte, config.nivelMaximo],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const horizon = Number(values.horizonte);
  const maxLevel = Number(values.nivelMaximo);
  const seed = useSeed(initialSeed);
  const finest = 2 ** maxLevel;

  const run = useMemo(() => {
    const path = brownianPath(finest, horizon, new Random(seed.seed));
    const levels = Array.from({ length: maxLevel + 1 }, (_, k) => ({
      n: 2 ** k,
      ...stochasticSums(path, 2 ** (maxLevel - k)),
    }));
    return { path, levels, running: runningItoIntegral(path) };
  }, [finest, horizon, maxLevel, seed.seed]);
  const { path, levels, running } = run;

  const { index, playback } = useStepTimeline({
    count: maxLevel,
    labels: levels.map((l) => `n = ${l.n}`),
    rate: LEVELS_PER_SECOND,
    resetKey: `${seed.seed}|${horizon}|${maxLevel}`,
  });
  const level = levels[index] ?? levels[0];
  const n = level?.n ?? 1;
  const wT = path[finest] ?? 0;
  const itoLimit = (wT * wT - horizon) / 2;
  const stratonovichLimit = (wT * wT) / 2;
  const rightLimit = (wT * wT + horizon) / 2;
  const dt = horizon / finest;
  const closedForm = useMemo(() => path.map((w, i) => (w * w - i * dt) / 2), [path, dt]);
  const naive = useMemo(() => path.map((w) => (w * w) / 2), [path]);
  const shown = levels.slice(0, index + 1);
  const f = (v: number, d = 3) => formatNumber(v, d);

  // Left-point rectangles of the current partition, drawn as a staircase.
  const stride = finest / n;
  const leftValues = Float64Array.from(
    { length: n + 1 },
    (_, k) => path[Math.min(finest, k * stride)] ?? 0,
  );
  let low = Infinity;
  let high = -Infinity;
  for (const v of path) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  const pad = (high - low) * 0.1 + 1e-9;
  let yLow = Infinity;
  let yHigh = -Infinity;
  for (const series of [running, closedForm, naive]) {
    for (const v of series) {
      yLow = Math.min(yLow, v);
      yHigh = Math.max(yHigh, v);
    }
  }
  const sums = [...levels.map((l) => l.left), ...levels.map((l) => l.right)];

  const header = `n = ${n}: \\quad \\sum_k W_{t_{k-1}} \\Delta W_k = ${f(level?.left ?? 0)} \\;\\to\\; \\tfrac{1}{2}(W_T^2 - T) = ${f(itoLimit)}, \\qquad \\sum_k W_{t_k} \\Delta W_k = ${f(level?.right ?? 0)}`;
  const description =
    `Partición de [0, ${f(horizon, 2)}] en ${n} intervalos; W_T = ${f(wT)}. Suma con el extremo izquierdo (Itô): ${f(level?.left ?? 0)}, ` +
    `con el punto medio (Stratonovich): ${f(level?.midpoint ?? 0)}, con el extremo derecho: ${f(level?.right ?? 0)}. ` +
    `Sus límites son ${f(itoLimit)}, ${f(stratonovichLimit)} y ${f(rightLimit)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Intervalos n', value: String(n) },
        { label: 'W_T', value: f(wT) },
        {
          label: 'Suma izquierda (Itô)',
          value: f(level?.left ?? 0, 4),
          color: DATA_COLORS.primary,
        },
        { label: 'Límite (W_T² − T) / 2', value: f(itoLimit, 4) },
        {
          label: 'Suma con punto medio (Stratonovich)',
          value: f(level?.midpoint ?? 0, 4),
          color: DATA_COLORS.tertiary,
        },
        { label: 'Límite W_T² / 2', value: f(stratonovichLimit, 4) },
        { label: 'Suma derecha', value: f(level?.right ?? 0, 4), color: DATA_COLORS.secondary },
        {
          label: 'Derecha menos izquierda = Σ(ΔW)²',
          value: f((level?.right ?? 0) - (level?.left ?? 0), 4),
        },
      ]}
      legend={[
        {
          label: 'Trayectoria W y su valor al inicio de cada intervalo',
          color: DATA_COLORS.neutral,
          shape: 'line',
        },
        { label: 'Integral de Itô acumulada', color: DATA_COLORS.primary, shape: 'line' },
        { label: '(W_t² − t) / 2', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'W_t² / 2, el cálculo ordinario', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Integrando evaluado al inicio de cada intervalo</p>
          <LineCanvas
            series={[
              { values: path, x0: 0, dx: dt, color: DATA_COLORS.neutral, width: 1, alpha: 0.8 },
              {
                values: leftValues,
                x0: 0,
                dx: horizon / n,
                color: DATA_COLORS.primary,
                width: 1.6,
                step: true,
              },
              ...(n <= MAX_DRAWN
                ? [
                    {
                      values: leftValues,
                      x0: 0,
                      dx: horizon / n,
                      color: DATA_COLORS.primary,
                      dots: true,
                    },
                  ]
                : []),
            ]}
            xDomain={[0, horizon]}
            yDomain={[low - pad, high + pad]}
            label={`Trayectoria y valores del integrando en los extremos izquierdos de ${n} intervalos.`}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Integral acumulada contra fórmulas cerradas</p>
          <LineCanvas
            series={[
              { values: running, x0: 0, dx: dt, color: DATA_COLORS.primary, width: 2 },
              {
                values: closedForm,
                x0: 0,
                dx: dt,
                color: DATA_COLORS.highlight,
                width: 1.4,
                dashed: true,
              },
              {
                values: naive,
                x0: 0,
                dx: dt,
                color: DATA_COLORS.secondary,
                width: 1.4,
                dashed: true,
              },
            ]}
            xDomain={[0, horizon]}
            yDomain={[yLow - 0.1, yHigh + 0.1]}
            label={`La integral de Itô acumulada coincide con (W_t² − t)/2 y se separa de W_t²/2; al final vale ${f(running[finest] ?? 0)}.`}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>Sumas de Riemann contra el número de intervalos</p>
      <SeriesChart
        series={[
          {
            points: shown.map((l) => ({ x: l.n, y: l.left })),
            color: DATA_COLORS.primary,
            width: 1.8,
            dots: true,
          },
          {
            points: shown.map((l) => ({ x: l.n, y: l.midpoint })),
            color: DATA_COLORS.tertiary,
            width: 1.8,
            dots: true,
          },
          {
            points: shown.map((l) => ({ x: l.n, y: l.right })),
            color: DATA_COLORS.secondary,
            width: 1.8,
            dots: true,
          },
          ...[itoLimit, stratonovichLimit, rightLimit].map((y) => ({
            points: [
              { x: 1, y },
              { x: finest, y },
            ],
            color: DATA_COLORS.muted,
            dashed: true,
          })),
        ]}
        xDomain={[1, finest]}
        yDomain={[Math.min(...sums, itoLimit) - 0.2, Math.max(...sums, rightLimit) + 0.2]}
        logX
        xLabel="intervalos n"
        label={`Sumas izquierda, de punto medio y derecha para particiones de 1 a ${n} intervalos, con sus límites en líneas discontinuas.`}
        aspect={0.32}
        minHeight={200}
      />
    </VizFrame>
  );
}
