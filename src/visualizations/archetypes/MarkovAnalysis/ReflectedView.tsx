import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  reflectedWalkReturnProbability,
  reflectedWalkReturnTime,
} from '../../../lib/stochastic/markovModels.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 250;
const DEFAULT_STEPS = 20000;
const MAX_POINTS = 700;
const TIE = 1e-9;

interface Walk {
  n: number;
  position: number;
  /** Position after every step; filled in place up to index n. */
  path: Float64Array;
  /** (time, mean return time so far) after each return to 0. */
  means: { x: number; y: number }[];
  returns: number;
  lastReturn: number;
  height: number;
}

function regime(p: number): string {
  if (Math.abs(p - 0.5) < TIE) return 'recurrente nula';
  return p < 0.5 ? 'recurrente positiva' : 'transitoria';
}

interface ReflectedViewProps {
  config: ModeConfig<'reflejada'>;
  title: string;
  seed: number;
}

/**
 * Random walk on 0, 1, 2, ... reflected at 0. The running mean of the
 * return times to 0 settles at (1 - p)/(1 - 2p) when p < 1/2, keeps growing
 * when p = 1/2 although the walk always returns, and returns stop
 * altogether when p > 1/2.
 */
export function ReflectedView({ config, title, seed: initialSeed }: ReflectedViewProps) {
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'p',
        label: 'Probabilidad de subir',
        symbol: 'p',
        min: 0.3,
        max: 0.7,
        step: 0.01,
        digits: 2,
        default: config.p ?? 0.4,
      },
    ],
    [config.p],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const p = values.p ?? 0.4;
  const total = config.pasos ?? DEFAULT_STEPS;
  const theory = reflectedWalkReturnTime(p);

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${p}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [walk, update] = useResettableState<Walk>(`${runKey}|${seed.seed}|${total}`, () => ({
    n: 0,
    position: 0,
    path: new Float64Array(total + 1),
    means: [],
    returns: 0,
    lastReturn: 0,
    height: 0,
  }));
  const advance = (count: number) => {
    const generator = random();
    const ups = Array.from({ length: count }, () => generator.bernoulli(p));
    update((previous) => {
      let { n, position, returns, lastReturn, height } = previous;
      const means = [...previous.means];
      for (const up of ups) {
        if (n >= total) break;
        position = up ? position + 1 : Math.max(0, position - 1);
        n += 1;
        previous.path[n] = position;
        height = Math.max(height, position);
        // Every step that ends at 0 is a return, including a step that stays there.
        if (position === 0) {
          returns += 1;
          lastReturn = n;
          means.push({ x: n, y: n / returns });
        }
      }
      return { n, position, path: previous.path, means, returns, lastReturn, height };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: walk.n >= total,
  });

  const stride = Math.max(1, Math.ceil(walk.n / MAX_POINTS));
  const pathPoints: { x: number; y: number }[] = [];
  for (let k = 0; k <= walk.n; k += stride) pathPoints.push({ x: k, y: walk.path[k] ?? 0 });
  if (walk.n % stride !== 0) pathPoints.push({ x: walk.n, y: walk.path[walk.n] ?? 0 });
  const meanStride = Math.max(1, Math.ceil(walk.means.length / MAX_POINTS));
  const meanPoints = walk.means.filter(
    (_, k) => k % meanStride === 0 || k === walk.means.length - 1,
  );
  const mean = walk.returns > 0 ? walk.lastReturn / walk.returns : Number.NaN;
  const yMaxMean = Math.max(
    4,
    Number.isFinite(theory) ? theory * 2 : 0,
    ...meanPoints.map((point) => point.y * 1.15),
  );
  const theoryTex = Number.isFinite(theory)
    ? `\\mathbb{E}[T_0] = \\frac{1 - p}{1 - 2p} = \\frac{${formatNumber(1 - p, 2)}}{${formatNumber(1 - 2 * p, 2)}} = ${formatNumber(theory, 3)}`
    : `\\mathbb{E}[T_0] = \\infty`;
  const header =
    walk.returns > 0
      ? `\\bar{T}_0 = \\frac{${walk.lastReturn}}{${walk.returns}} = ${formatNumber(mean, 3)},\\qquad ${theoryTex}`
      : `\\text{Sin regresos a 0 todavía},\\qquad ${theoryTex}`;
  const description =
    `Caminata reflejada con p = ${formatNumber(p, 2)} (${regime(p)}). Tras ${walk.n} pasos está en ${walk.position}, ` +
    `ha regresado a 0 ${walk.returns} veces y el tiempo medio de regreso observado es ${walk.returns > 0 ? formatNumber(mean, 3) : 'indefinido'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tipo de estado 0', value: regime(p) },
        { label: 'Paso n', value: formatNumber(walk.n, 0) },
        { label: 'Posición actual', value: String(walk.position), color: DATA_COLORS.primary },
        { label: 'Regresos a 0', value: formatNumber(walk.returns, 0) },
        {
          label: 'Tiempo medio de regreso observado',
          value: walk.returns > 0 ? formatNumber(mean, 3) : 'sin regresos',
          color: DATA_COLORS.secondary,
        },
        { label: 'Tiempo medio de regreso teórico', value: formatNumber(theory, 3) },
        {
          label: 'Probabilidad de regresar a 0',
          value: formatNumber(reflectedWalkReturnProbability(p), 3),
        },
      ]}
      legend={[
        { label: 'Posición de la caminata', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Tiempo medio de regreso acumulado', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Valor teórico', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Posición de la caminata reflejada en 0</p>
      <SeriesChart
        series={[{ points: pathPoints, color: DATA_COLORS.primary, width: 1.2 }]}
        xDomain={[0, total]}
        yDomain={[0, Math.max(10, walk.height * 1.1)]}
        label="Posición de la caminata contra el tiempo"
        aspect={0.3}
        minHeight={160}
      />
      <p className={styles.panelTitle}>Tiempo medio de regreso a 0 acumulado</p>
      <SeriesChart
        series={[
          { points: meanPoints, color: DATA_COLORS.secondary },
          ...(Number.isFinite(theory)
            ? [
                {
                  points: [
                    { x: 0, y: theory },
                    { x: total, y: theory },
                  ],
                  color: DATA_COLORS.text,
                  dashed: true,
                  width: 1.5,
                },
              ]
            : []),
        ]}
        xDomain={[0, total]}
        yDomain={[0, yMaxMean]}
        label="Promedio de los tiempos de regreso a 0 contra el tiempo"
        aspect={0.3}
        minHeight={160}
      />
    </VizFrame>
  );
}
