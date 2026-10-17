import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { pearson, variance } from '../../../lib/stats/index.ts';
import {
  fdCovariance,
  simulateFdProcess,
  type FdProcessId,
} from '../../../lib/stochastic/examples.ts';
import { correlationAt } from '../../../lib/stochastic/foundations.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { JointScatter } from '../../shared/JointScatter.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

const GRID_POINTS = 201;
const REALIZATIONS_PER_SECOND = 10;
/** Paths kept on the chart; the scatter keeps every pair. */
const DRAWN_PATHS = 60;

const LABELS: Record<FdProcessId, { name: string; symbol: string; rho: string }> = {
  browniano: { name: 'Movimiento browniano', symbol: 'W', rho: '\\sqrt{s/t}' },
  'raiz-por-normal': { name: 'X_t = √t · Z', symbol: 'X', rho: '1' },
};

interface FiniteDimViewProps {
  title: string;
  processes: readonly FdProcessId[];
  s: number;
  t: number;
  realizations: number;
  seed: number;
}

/**
 * The law of a process is fixed by its finite-dimensional distributions,
 * not by its one-dimensional marginals. Two processes with the same marginal
 * N(0, t) at every instant are sampled side by side: their values at two
 * instants s < t form very different clouds.
 */
export function FiniteDimView({
  title,
  processes,
  s: initialS,
  t: initialT,
  realizations,
  seed: initialSeed,
}: FiniteDimViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 's',
          label: 'Primer instante',
          symbol: 's',
          min: 0.05,
          max: 1,
          step: 0.05,
          digits: 2,
          default: initialS,
        },
        {
          type: 'number',
          key: 't',
          label: 'Segundo instante',
          symbol: 't',
          min: 0.05,
          max: 1,
          step: 0.05,
          digits: 2,
          default: initialT,
        },
        {
          type: 'number',
          key: 'realizaciones',
          label: 'Realizaciones',
          symbol: 'K',
          min: 10,
          max: 600,
          step: 10,
          default: realizations,
        },
      ]),
    [initialS, initialT, realizations],
  );
  const parameters = useParameters(definitions);
  const { s, t, realizaciones: count } = parameters.values;
  const times = useMemo(
    () => Float64Array.from({ length: GRID_POINTS }, (_, i) => i / (GRID_POINTS - 1)),
    [],
  );
  const seed = useSeed(initialSeed);
  const simulations = useMemo(() => {
    const random = new Random(seed.seed);
    return processes.map((id) => ({
      id,
      paths: Array.from({ length: count }, () => simulateFdProcess(id, times, random)),
    }));
  }, [processes, count, times, seed.seed]);
  const { shown, playback } = useReveal(count, REALIZATIONS_PER_SECOND, `${count}|${seed.seed}`, 1);
  const si = Math.round(s * (GRID_POINTS - 1));
  const ti = Math.round(t * (GRID_POINTS - 1));
  const limit = 3.2 * Math.sqrt(Math.max(s, t));

  const summaries = simulations.map(({ id, paths }) => {
    const visible = paths.slice(0, shown);
    const pairs = visible.map((path) => [path[si] ?? 0, path[ti] ?? 0] as const);
    const xs = pairs.map(([a]) => a);
    const ys = pairs.map(([, b]) => b);
    const rho = correlationAt(fdCovariance(id), s, t);
    return {
      id,
      visible,
      pairs,
      rho,
      observed: pairs.length > 2 ? pearson(xs, ys) : Number.NaN,
      varS: xs.length > 1 ? variance(xs) : Number.NaN,
      varT: ys.length > 1 ? variance(ys) : Number.NaN,
    };
  });

  const tex = summaries
    .map(
      ({ id, rho }) =>
        `\\operatorname{Corr}(${LABELS[id].symbol}_{${formatNumber(s, 2)}}, ${LABELS[id].symbol}_{${formatNumber(t, 2)}}) = ${LABELS[id].rho} = ${formatNumber(rho, 3)}`,
    )
    .join('\\qquad ');

  const description =
    `${shown} realizaciones. ` +
    summaries
      .map(
        ({ id, observed, rho }) =>
          `${LABELS[id].name}: en s = ${formatNumber(s, 2)} y t = ${formatNumber(t, 2)} la correlación observada es ${formatNumber(observed, 2)} y la teórica ${formatNumber(rho, 3)}.`,
      )
      .join(' ') +
    ` En ambos procesos la varianza en cada instante es el instante mismo.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Realizaciones', value: `${shown} de ${count}` },
        ...summaries.flatMap(({ id, observed, rho, varS, varT }) => [
          {
            label: `${LABELS[id].name}: correlación observada`,
            value: formatNumber(observed, 3),
            color: DATA_COLORS.primary,
          },
          { label: `${LABELS[id].name}: correlación teórica`, value: formatNumber(rho, 3) },
          {
            label: `${LABELS[id].name}: varianzas en s y en t`,
            value: `${formatNumber(varS, 2)} y ${formatNumber(varT, 2)}`,
          },
        ]),
      ]}
      legend={[
        { label: 'Instante s', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Instante t', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Pares observados', color: DATA_COLORS.primary, shape: 'circle' },
        {
          label: 'Elipse de la normal bivariada exacta',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        {summaries.map(({ id, visible, pairs, rho }) => {
          const ordered =
            visible.length > 0
              ? [visible[visible.length - 1] as Float64Array, ...visible.slice(-DRAWN_PATHS, -1)]
              : [];
          return (
            <div key={id}>
              <p className={styles.panelTitle}>{LABELS[id].name}</p>
              <ProcessCanvas
                times={times}
                paths={ordered}
                revealed={GRID_POINTS}
                yDomain={[-3.2, 3.2]}
                label={`Trayectorias de ${LABELS[id].name} con los instantes s y t marcados`}
                highlightColors={[DATA_COLORS.primary]}
                cuts={[
                  { t: s, color: DATA_COLORS.highlight, label: 's' },
                  { t, color: DATA_COLORS.tertiary, label: 't' },
                ]}
                aspect={0.55}
                minHeight={180}
                maxHeight={260}
              />
              <JointScatter
                points={pairs}
                domainX={[-limit, limit]}
                domainY={[-limit, limit]}
                label={`Pares (valor en s, valor en t) de ${LABELS[id].name}`}
                xLabel={`${LABELS[id].symbol} en s = ${formatNumber(s, 2)}`}
                yLabel={`${LABELS[id].symbol} en t = ${formatNumber(t, 2)}`}
                ellipse={{
                  sdX: Math.sqrt(s),
                  sdY: Math.sqrt(t),
                  correlation: rho,
                  color: DATA_COLORS.secondary,
                }}
                emphasized={pairs.length - 1}
              />
            </div>
          );
        })}
      </div>
    </VizFrame>
  );
}
