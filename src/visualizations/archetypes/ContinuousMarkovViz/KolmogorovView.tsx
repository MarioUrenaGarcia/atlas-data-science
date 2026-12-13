import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  ctmcStationary,
  generatorFromRates,
  matrixExponential,
  simulateCtmc,
  stateAt,
} from '../../../lib/stochastic/ctmc.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart, type Series } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import type { ModeConfig } from './schema.ts';

const CURVE_POINTS = 120;
const CHECKPOINTS = 40;
const FRAMES_PER_SECOND = 5;

interface KolmogorovViewProps {
  config: ModeConfig<'kolmogorov'>;
  title: string;
  seed: number;
}

/**
 * Transition probabilities of a continuous-time chain, P(t) = e^{tQ}, solve
 * Kolmogorov's equations P'(t) = P(t) Q (forward) and P'(t) = Q P(t)
 * (backward). The curves of row i are computed with the matrix exponential
 * and checked against the fraction of simulated runs in each state at a grid
 * of times; all curves end at the stationary distribution.
 */
export function KolmogorovView({ config, title, seed: initialSeed }: KolmogorovViewProps) {
  const states = config.estados;
  const generator = useMemo(() => generatorFromRates(config.tasas), [config.tasas]);
  const definitions = useMemo(
    () => [
      {
        type: 'select' as const,
        key: 'desde',
        label: 'Estado inicial i',
        default: String(config.inicial ?? 0),
        options: states.map((state, index) => ({ value: String(index), label: state })),
      },
    ],
    [states, config.inicial],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const from = Number(values.desde ?? 0);
  const horizon = config.horizonte ?? 5;
  const runs = config.corridas ?? 600;
  const stationary = useMemo(() => ctmcStationary(generator), [generator]);
  const curves = useMemo(
    () =>
      Array.from({ length: CURVE_POINTS + 1 }, (_, k) => {
        const time = (horizon * k) / CURVE_POINTS;
        return { time, row: matrixExponential(generator, time)[from] ?? [] };
      }),
    [generator, horizon, from],
  );
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () => simulateCtmc(generator, from, horizon, random));
  }, [generator, from, horizon, runs, seed.seed]);
  const checkpoints = useMemo(
    () =>
      Array.from({ length: CHECKPOINTS + 1 }, (_, k) => {
        const time = (horizon * k) / CHECKPOINTS;
        const counts = states.map(() => 0);
        for (const path of paths) {
          const state = stateAt(path, time);
          counts[state] = (counts[state] ?? 0) + 1;
        }
        return { time, shares: counts.map((c) => c / runs) };
      }),
    [paths, horizon, states, runs],
  );
  const { shown, playback } = useReveal(
    CHECKPOINTS,
    FRAMES_PER_SECOND,
    `${from}|${runs}|${seed.seed}`,
    0,
  );
  const t = (horizon * shown) / CHECKPOINTS;
  const current = matrixExponential(generator, t)[from] ?? [];
  const observed = checkpoints[shown]?.shares ?? [];

  const series: Series[] = states.flatMap((_, j) => [
    {
      points: curves.map(({ time, row }) => ({ x: time, y: row[j] ?? 0 })),
      color: seriesColor(j),
      width: 2,
    },
    {
      points: checkpoints
        .slice(0, shown + 1)
        .map(({ time, shares }) => ({ x: time, y: shares[j] ?? 0 })),
      color: seriesColor(j),
      dots: true,
    },
  ]);
  const vector = (v: readonly number[]) => `(${v.map((x) => formatNumber(x, 3)).join(',\\ ')})`;

  const description =
    `Desde ${states[from]}, en t = ${formatNumber(t, 2)}: P(t) = ${current.map((v, j) => `${states[j]} ${formatNumber(v, 3)}`).join(', ')}; ` +
    `fracción de ${runs} corridas: ${observed.map((v, j) => `${states[j]} ${formatNumber(v, 3)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: `${formatNumber(t, 2)} de ${horizon}` },
        ...states.map((s, j) => ({
          label: `P(X_t = ${s}) exacta y simulada`,
          value: `${formatNumber(current[j] ?? 0, 3)} y ${formatNumber(observed[j] ?? 0, 3)}`,
          color: seriesColor(j),
        })),
        ...(stationary
          ? [{ label: 'Límite π', value: stationary.map((v) => formatNumber(v, 3)).join(', ') }]
          : []),
      ]}
      legend={[
        ...states.map((s, j) => ({
          label: `P(X_t = ${s})`,
          color: seriesColor(j),
          shape: 'line' as const,
        })),
        { label: 'Fracción de corridas', color: DATA_COLORS.text, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\mathbf{P}(${formatNumber(t, 2)})_{\\text{${states[from]}},\\cdot} = \\big(e^{${formatNumber(t, 2)}\\mathbf{Q}}\\big)_{\\text{${states[from]}},\\cdot} = ${vector(current)}, \\qquad \\mathbf{P}'(t) = \\mathbf{P}(t)\\mathbf{Q}`}
      />
      <SeriesChart
        series={series}
        xDomain={[0, horizon]}
        yDomain={[0, 1]}
        label="Probabilidades de transición desde el estado inicial contra el tiempo, con las fracciones simuladas"
        xLabel="t"
        yLabel="probabilidad"
        aspect={0.5}
      >
        {({ x, y }) => (
          <line
            x1={x(t)}
            x2={x(t)}
            y1={y(0)}
            y2={y(1)}
            stroke={DATA_COLORS.muted}
            strokeDasharray="4 4"
            aria-hidden="true"
          />
        )}
      </SeriesChart>
    </VizFrame>
  );
}
