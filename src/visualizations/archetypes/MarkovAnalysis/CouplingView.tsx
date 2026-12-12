import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import { coupleChains, pairDistances } from '../../../lib/stochastic/markovMixing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { chainSelect, chosenChain } from './chainChoice.ts';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const SWEEP_SECONDS = 15;
const MAX_STEPS = 400;
const DEFAULT_RUNS = 600;

interface CouplingViewProps {
  config: ModeConfig<'acoplamiento'>;
  title: string;
  seed: number;
}

/**
 * Two copies of the chain start at x and y, move independently until they
 * meet and then move together. Each copy alone is a faithful realization,
 * so the laws at time n differ at most by the probability of not having met:
 * TV(P^n(x, .), P^n(y, .)) <= P(T > n). The latest run is drawn and the
 * empirical tail of the meeting time is compared with the exact distance.
 */
export function CouplingView({ config, title, seed: initialSeed }: CouplingViewProps) {
  const states = config.estados;
  const x = config.x ?? 0;
  const y = config.y ?? states.length - 1;
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const runs = config.corridas ?? DEFAULT_RUNS;
  const seed = useSeed(initialSeed);
  const simulation = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () => coupleChains(transition, x, y, random, MAX_STEPS));
  }, [transition, x, y, runs, seed.seed]);
  const { shown, playback } = useReveal(
    runs,
    runs / SWEEP_SECONDS,
    `${values.cadena}|${runs}|${seed.seed}`,
    1,
  );
  const done = simulation.slice(0, shown);
  const times = done.map((r) => r.time ?? MAX_STEPS);
  const horizon = Math.min(
    MAX_STEPS,
    Math.max(10, Math.ceil(Math.max(...simulation.map((r) => r.time ?? MAX_STEPS)) * 0.6)),
  );
  const exact = useMemo(
    () => pairDistances(transition, x, y, horizon),
    [transition, x, y, horizon],
  );
  const tail = Array.from({ length: horizon + 1 }, (_, n) => ({
    x: n,
    y: times.filter((t) => t > n).length / Math.max(1, times.length),
  }));
  const latest = done[done.length - 1];
  const latestPoints = (path: number[] | undefined) =>
    (path ?? []).map((state, n) => ({ x: n, y: state }));
  const meet = latest?.time ?? 0;
  const n5 = Math.min(horizon, 5);

  const description =
    `${shown} de ${runs} corridas acopladas desde ${states[x]} y ${states[y]}. Tiempo medio de encuentro ${formatNumber(mean(times), 2)}. ` +
    `En n = ${n5}, P(T > n) observada es ${formatNumber(tail[n5]?.y ?? 0, 3)} y la distancia exacta entre las leyes ${formatNumber(exact[n5] ?? 0, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Corridas', value: `${shown} de ${runs}` },
        {
          label: 'Encuentro en la última corrida',
          value: latest?.time === null ? 'no se encontraron' : String(meet),
          color: DATA_COLORS.highlight,
        },
        { label: 'Tiempo medio de encuentro', value: formatNumber(mean(times), 2) },
        {
          label: `P(T > ${n5}) observada`,
          value: formatNumber(tail[n5]?.y ?? 0, 3),
          color: DATA_COLORS.secondary,
        },
        {
          label: `Distancia exacta entre las leyes en n = ${n5}`,
          value: formatNumber(exact[n5] ?? 0, 3),
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: `Copia que parte de ${states[x]}`, color: DATA_COLORS.primary, shape: 'line' },
        { label: `Copia que parte de ${states[y]}`, color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'P(T > n), observada', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Distancia exacta entre las leyes', color: DATA_COLORS.primary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\big\\|\\mathbf{P}^{${n5}}(x,\\cdot) - \\mathbf{P}^{${n5}}(y,\\cdot)\\big\\|_{TV} = ${formatNumber(exact[n5] ?? 0, 3)} \\ \\le \\ P(T > ${n5}) \\approx ${formatNumber(tail[n5]?.y ?? 0, 3)}`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>
            Última corrida: las copias se mueven juntas desde que se encuentran
          </p>
          <SeriesChart
            series={[
              {
                points: latestPoints(latest?.first),
                color: DATA_COLORS.primary,
                width: 3,
                step: true,
              },
              {
                points: latestPoints(latest?.second),
                color: DATA_COLORS.tertiary,
                width: 2,
                step: true,
                dashed: true,
              },
            ]}
            xDomain={[0, Math.max(5, (latest?.first.length ?? 1) + 2)]}
            yDomain={[-0.5, states.length - 0.5]}
            label="Estados de las dos copias en la última corrida hasta su encuentro"
            xLabel="n"
            yLabel="estado (índice)"
            aspect={0.7}
            minHeight={220}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>
            Cola del tiempo de encuentro contra la distancia exacta
          </p>
          <SeriesChart
            series={[
              { points: tail, color: DATA_COLORS.secondary, width: 2.5, step: true },
              {
                points: exact.map((value, n) => ({ x: n, y: value })),
                color: DATA_COLORS.primary,
                width: 2,
                dashed: true,
              },
            ]}
            xDomain={[0, horizon]}
            yDomain={[0, 1]}
            label="Probabilidad de no haberse encontrado y distancia de variación total entre las leyes"
            xLabel="n"
            aspect={0.7}
            minHeight={220}
          />
        </div>
      </div>
      <p className={styles.caption}>Estados: {states.map((s, i) => `${i} = ${s}`).join(', ')}</p>
    </VizFrame>
  );
}
