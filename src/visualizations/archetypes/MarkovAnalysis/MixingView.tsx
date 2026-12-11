import { useMemo } from 'react';
import type { Matrix } from '../../../lib/linalg/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import {
  mixingTime,
  secondEigenvalueModulus,
  worstCaseDistances,
} from '../../../lib/stochastic/markovMixing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { chainSelect, chosenChain } from './chainChoice.ts';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const THRESHOLD = 0.25;
const SWEEP_SECONDS = 8;
const CYCLE_SIZES = [4, 8, 12, 16, 20, 24, 28, 32, 36, 40];

/** Lazy simple walk on a cycle of `size` states: stay with probability 1/2, move to each neighbor with 1/4. */
function lazyCycle(size: number): Matrix {
  return Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => {
      if (i === j) return 0.5;
      if ((i + 1) % size === j || (j + 1) % size === i) return size === 2 ? 0.5 : 0.25;
      return 0;
    }),
  );
}

interface MixingViewProps {
  config: ModeConfig<'mezcla'>;
  title: string;
  seed: number;
}

/**
 * Mixing time: the first n at which the worst-case distance to stationarity
 * falls below 1/4. For the lazy walk on a cycle of N states it grows like
 * N^2, the diffusive scale: doubling the cycle quadruples the time.
 */
export function MixingView({ config, title, seed: initialSeed }: MixingViewProps) {
  const cycle = config.cadena === 'ciclo';
  const definitions = useMemo<ParameterDefinition[]>(
    () =>
      cycle
        ? [
            {
              type: 'number',
              key: 'tamano',
              label: 'Estados del ciclo',
              symbol: 'N',
              min: 3,
              max: 40,
              step: 1,
              default: config.tamano ?? 12,
            },
          ]
        : chainSelect({
            matriz: config.matriz ?? [],
            nombre: config.nombre,
            cadenas: config.cadenas,
          }),
    [cycle, config],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const size = Number(values.tamano ?? config.tamano ?? 12);
  const transition = useMemo(
    () =>
      cycle
        ? lazyCycle(size)
        : chosenChain({ matriz: config.matriz ?? [], cadenas: config.cadenas }, values.cadena),
    [cycle, size, config.matriz, config.cadenas, values.cadena],
  );
  const stationary = useMemo(() => stationaryDistribution(transition), [transition]);
  const tmix = useMemo(
    () => mixingTime(transition, stationary, THRESHOLD, 20000),
    [transition, stationary],
  );
  const steps = config.pasos ?? Math.max(20, Math.ceil(2.5 * (tmix ?? 40)));
  const distances = useMemo(
    () => worstCaseDistances(transition, stationary, steps),
    [transition, stationary, steps],
  );
  const lambda = useMemo(
    () => secondEigenvalueModulus(transition, stationary),
    [transition, stationary],
  );
  const relaxation = lambda < 1 ? 1 / (1 - lambda) : Number.POSITIVE_INFINITY;
  const scaling = useMemo(
    () =>
      cycle
        ? CYCLE_SIZES.map((N) => {
            const P = lazyCycle(N);
            const pi = stationaryDistribution(P);
            return { x: N, y: mixingTime(P, pi, THRESHOLD, 20000) ?? 0 };
          })
        : [],
    [cycle],
  );
  const seed = useSeed(initialSeed);
  const { shown: n, playback } = useReveal(
    steps,
    steps / SWEEP_SECONDS,
    `${size}|${values.cadena}|${steps}`,
    0,
  );
  const d = distances[n] ?? 0;

  const description =
    `Distancia del peor estado inicial a la distribución estacionaria tras ${n} pasos: ${formatNumber(d, 4)}. ` +
    `Tiempo de mezcla con umbral 1/4: ${tmix ?? 'no se alcanza'} pasos. Tiempo de relajación 1/(1 - |λ₂|): ${formatNumber(relaxation, 1)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Paso n', value: `${n} de ${steps}` },
        { label: 'd(n)', value: formatNumber(d, 4), color: DATA_COLORS.primary },
        {
          label: 'Tiempo de mezcla t_mix(1/4)',
          value: tmix === null ? 'no se alcanza' : String(tmix),
          color: DATA_COLORS.highlight,
        },
        { label: '|λ₂|', value: formatNumber(lambda, 4) },
        { label: 'Tiempo de relajación', value: formatNumber(relaxation, 2) },
        ...(cycle
          ? [
              {
                label: 't_mix / N²',
                value: tmix === null ? 'sin datos' : formatNumber(tmix / (size * size), 3),
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Distancia d(n)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Umbral 1/4', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Tiempo de mezcla', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`t_{\\text{mix}}(\\tfrac14) = \\min\\{n : d(n) \\le \\tfrac14\\} = ${tmix ?? '\\infty'}, \\qquad d(${n}) = ${formatNumber(d, 4)}`}
      />
      <div className={cycle ? styles.pair : undefined}>
        <div>
          <p className={styles.panelTitle}>Distancia a la estacionaria</p>
          <SeriesChart
            series={[
              {
                points: distances.slice(0, n + 1).map((y, x) => ({ x, y })),
                color: DATA_COLORS.primary,
                width: 2.5,
              },
            ]}
            xDomain={[0, steps]}
            yDomain={[0, 1]}
            label="Distancia de variación total del peor estado inicial contra el número de pasos"
            xLabel="n"
            yLabel="d(n)"
            aspect={0.6}
            minHeight={220}
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                <line
                  x1={x(0)}
                  x2={x(steps)}
                  y1={y(THRESHOLD)}
                  y2={y(THRESHOLD)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                {tmix !== null && n >= tmix && (
                  <circle
                    cx={x(tmix)}
                    cy={y(distances[tmix] ?? 0)}
                    r={6}
                    fill={DATA_COLORS.highlight}
                  />
                )}
              </g>
            )}
          </SeriesChart>
        </div>
        {cycle && (
          <div>
            <p className={styles.panelTitle}>Tiempo de mezcla contra el tamaño del ciclo</p>
            <SeriesChart
              series={[
                { points: scaling, color: DATA_COLORS.secondary, width: 2, dots: true },
                {
                  points: scaling.map(({ x }) => ({
                    x,
                    y: ((scaling.at(-1)?.y ?? 0) * x * x) / 1600,
                  })),
                  color: DATA_COLORS.muted,
                  dashed: true,
                  width: 1.5,
                },
              ]}
              xDomain={[0, 40]}
              yDomain={[0, Math.max(10, ...scaling.map(({ y }) => y)) * 1.1]}
              label="Tiempo de mezcla del ciclo perezoso para varios tamaños, con una parábola de referencia proporcional a N al cuadrado"
              xLabel="N"
              yLabel="t_mix"
              aspect={0.6}
              minHeight={220}
            >
              {({ x, y }) => (
                <circle
                  cx={x(size)}
                  cy={y(tmix ?? 0)}
                  r={6}
                  fill={DATA_COLORS.highlight}
                  aria-hidden="true"
                />
              )}
            </SeriesChart>
          </div>
        )}
      </div>
    </VizFrame>
  );
}
