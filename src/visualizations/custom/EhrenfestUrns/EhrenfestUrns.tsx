import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  ehrenfestMean,
  ehrenfestReturnTime,
  ehrenfestStationary,
} from '../../../lib/stochastic/markovModels.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import type { EhrenfestConfig } from './schema.ts';
import styles from './EhrenfestUrns.module.css';

const STEPS_PER_SECOND = 6;
/** Points of the trajectory kept for the chart. */
const HISTORY = 2000;

interface UrnState {
  steps: number;
  /** urn[b] is true when ball b is in urn A. */
  urn: boolean[];
  moved: number | null;
  history: number[];
  visits: number[];
}

/**
 * Ehrenfest's model of diffusion between two containers: at every step a
 * ball chosen uniformly at random changes urn. The count in urn A drifts
 * towards N/2 at the exponential rate (1 - 2/N)^n, then fluctuates with the
 * Binomial(N, 1/2) stationary law; the starting state, if extreme, recurs
 * only after about 2^N / C(N, k) steps (Kac).
 */
export default function EhrenfestUrns({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as EhrenfestConfig;
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'bolas',
          label: 'Bolas',
          symbol: 'N',
          min: 2,
          max: 60,
          step: 1,
          default: config.bolas ?? 20,
        },
        {
          type: 'number',
          key: 'inicial',
          label: 'Bolas iniciales en la urna A',
          symbol: 'k₀',
          min: 0,
          max: 60,
          step: 1,
          default: config.inicial ?? config.bolas ?? 20,
        },
      ]),
    [config.bolas, config.inicial],
  );
  const parameters = useParameters(definitions);
  const balls = parameters.values.bolas;
  const start = Math.min(parameters.values.inicial, balls);
  const total = config.pasos ?? 3000;
  const stationary = useMemo(() => ehrenfestStationary(balls), [balls]);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const runKey = `${balls}|${start}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [state, update] = useResettableState<UrnState>(`${runKey}|${seed.seed}`, () => ({
    steps: 0,
    urn: Array.from({ length: balls }, (_, b) => b < start),
    moved: null,
    history: [start],
    visits: Array.from({ length: balls + 1 }, (_, k): number => (k === start ? 1 : 0)),
  }));
  const stepMany = useCallback(
    (count: number) => {
      const generator = random();
      update((previous) => {
        const urn = [...previous.urn];
        const visits = [...previous.visits];
        const history = [...previous.history];
        let moved = previous.moved;
        let inA = history[history.length - 1] ?? 0;
        const n = Math.min(count, total - previous.steps);
        for (let s = 0; s < n; s += 1) {
          const ball = generator.int(0, balls - 1);
          urn[ball] = !urn[ball];
          inA += urn[ball] ? 1 : -1;
          moved = ball;
          visits[inA] = (visits[inA] ?? 0) + 1;
          history.push(inA);
        }
        return { steps: previous.steps + n, urn, moved, history: history.slice(-HISTORY), visits };
      });
    },
    [random, update, balls, total],
  );
  const playback = usePlayback({
    step: () => stepMany(1),
    stepMany,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: state.steps >= total,
  });

  const inA = state.history[state.history.length - 1] ?? start;
  const totalVisits = state.visits.reduce((s, v) => s + v, 0);
  const offset = state.steps + 1 - state.history.length;
  const expected = ehrenfestMean(balls, start, state.steps);
  const kac = ehrenfestReturnTime(balls, start);
  const columns = Math.ceil(Math.sqrt(balls * 0.6));

  const description =
    `${balls} bolas. Tras ${state.steps} pasos hay ${inA} en la urna A; el valor esperado es ${formatNumber(expected, 2)} y el de equilibrio ${balls / 2}. ` +
    `El tiempo medio de regreso al estado inicial ${start} es ${formatNumber(kac, 1)} pasos.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso n', value: `${state.steps} de ${total}` },
        { label: 'Bolas en la urna A', value: String(inA), color: DATA_COLORS.primary },
        { label: 'Valor esperado N/2 + (k₀ - N/2)(1 - 2/N)ⁿ', value: formatNumber(expected, 2) },
        {
          label: 'Tiempo medio de regreso a k₀ (Kac)',
          value: kac > 1e9 ? formatNumber(kac, 0) : formatNumber(kac, 1),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Probabilidad estacionaria de k₀',
          value: formatNumber(stationary[start] ?? 0, 6),
        },
      ]}
      legend={[
        { label: 'Bola en la urna A', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Bola en la urna B', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Bola que acaba de cambiar', color: DATA_COLORS.highlight, shape: 'circle' },
        {
          label: 'Distribución binomial estacionaria',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\mathbb{E}[X_{${state.steps}}] = \\tfrac{${balls}}{2} + \\left(${start} - \\tfrac{${balls}}{2}\\right)\\left(1 - \\tfrac{2}{${balls}}\\right)^{${state.steps}} = ${formatNumber(expected, 2)}, \\qquad X_{${state.steps}} = ${inA}`}
      />
      <ChartSvg
        label={`Dos urnas: ${inA} bolas en A y ${balls - inA} en B`}
        aspect={0.32}
        minHeight={150}
        maxHeight={220}
        margins={{ left: 12, right: 12, top: 12, bottom: 24 }}
      >
        {(box) => {
          const urnWidth = box.inner.width * 0.42;
          const gap = box.inner.width - 2 * urnWidth;
          const cell = Math.min(urnWidth / columns, box.inner.height / Math.ceil(balls / columns));
          const placed = { a: 0, b: 0 };
          return (
            <g aria-hidden="true">
              {[0, 1].map((u) => (
                <g key={u}>
                  <rect
                    x={box.inner.left + u * (urnWidth + gap)}
                    y={box.inner.top}
                    width={urnWidth}
                    height={box.inner.height}
                    rx={10}
                    fill="none"
                    stroke={DATA_COLORS.muted}
                    strokeWidth={1.5}
                  />
                  <text
                    x={box.inner.left + u * (urnWidth + gap) + urnWidth / 2}
                    y={box.inner.top + box.inner.height + 16}
                    textAnchor="middle"
                    fontSize={12}
                    fill={DATA_COLORS.text}
                  >
                    {u === 0 ? `Urna A: ${inA}` : `Urna B: ${balls - inA}`}
                  </text>
                </g>
              ))}
              {state.urn.map((isA, b) => {
                const index = isA ? placed.a++ : placed.b++;
                const left = box.inner.left + (isA ? 0 : urnWidth + gap);
                const cx = left + ((index % columns) + 0.5) * (urnWidth / columns);
                const cy =
                  box.inner.top + box.inner.height - (Math.floor(index / columns) + 0.5) * cell;
                return (
                  <circle
                    key={b}
                    cx={cx}
                    cy={cy}
                    r={Math.max(2.5, cell * 0.38)}
                    fill={
                      b === state.moved
                        ? DATA_COLORS.highlight
                        : isA
                          ? DATA_COLORS.primary
                          : DATA_COLORS.secondary
                    }
                  />
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Bolas en la urna A a lo largo del tiempo</p>
          <SeriesChart
            series={[
              {
                points: state.history.map((y, i) => ({ x: offset + i, y })),
                color: DATA_COLORS.primary,
                width: 1.5,
                step: true,
              },
              {
                points: Array.from({ length: 101 }, (_, i) => {
                  const x = offset + ((state.history.length - 1) * i) / 100;
                  return { x, y: ehrenfestMean(balls, start, x) };
                }),
                color: DATA_COLORS.secondary,
                dashed: true,
                width: 2,
              },
            ]}
            xDomain={[offset, Math.max(offset + 10, state.steps)]}
            yDomain={[0, balls]}
            label="Número de bolas en la urna A contra el número de pasos, con su valor esperado"
            xLabel="n"
            aspect={0.65}
            minHeight={200}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Tiempo pasado en cada estado contra la binomial</p>
          <DiscreteBars
            bars={state.visits.map((v, k) => ({
              x: k,
              value: v / Math.max(1, totalVisits),
              exact: stationary[k] ?? 0,
            }))}
            domain={[0, balls]}
            label="Fracción del tiempo con cada número de bolas en la urna A, con la distribución binomial"
            xLabel="bolas en A"
            aspect={0.65}
            minTop={0.1}
          />
        </div>
      </div>
    </VizFrame>
  );
}
