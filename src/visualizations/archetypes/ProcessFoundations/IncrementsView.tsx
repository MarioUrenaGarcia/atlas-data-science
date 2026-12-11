import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, pearson, variance } from '../../../lib/stats/index.ts';
import {
  incrementProcessCovariance,
  incrementProcessMean,
  INCREMENT_PROCESS_IDS,
  simulateIncrementProcess,
  type IncrementProcessId,
} from '../../../lib/stochastic/examples.ts';
import { incrementCovariance } from '../../../lib/stochastic/foundations.ts';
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

const HORIZON = 2.8;
const GRID_STEP = 0.01;
const PATHS_PER_SECOND = 12;
const DRAWN_PATHS = 50;

const INCREMENT_LABELS: Record<IncrementProcessId, string> = {
  browniano: 'Movimiento browniano',
  poisson: 'Proceso de Poisson (λ = 3)',
  'browniano-reloj-cuadratico': 'Browniano con reloj cuadrático W(t²)',
  'ornstein-uhlenbeck': 'Ornstein-Uhlenbeck estacionario',
};

const VERDICT: Record<IncrementProcessId, string> = {
  browniano: 'independientes y estacionarios',
  poisson: 'independientes y estacionarios',
  'browniano-reloj-cuadratico': 'independientes pero no estacionarios',
  'ornstein-uhlenbeck': 'estacionarios pero no independientes',
};

interface IncrementsViewProps {
  title: string;
  process: IncrementProcessId;
  start1: number;
  start2: number;
  length: number;
  realizations: number;
  seed: number;
}

/**
 * Two windows of the same length h are placed on the time axis and every
 * realization contributes the pair of increments over them. Independence
 * shows as a round cloud (zero correlation for these Gaussian or Poisson
 * examples); stationarity shows as equal spreads whatever the windows'
 * position. Overlapping windows are allowed so the correlation they create
 * can be seen.
 */
export function IncrementsView({
  title,
  process,
  start1,
  start2,
  length,
  realizations,
  seed: initialSeed,
}: IncrementsViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'proceso',
          label: 'Proceso',
          options: INCREMENT_PROCESS_IDS.map((value) => ({
            value,
            label: INCREMENT_LABELS[value],
          })),
          default: process,
        },
        {
          type: 'number',
          key: 'inicio1',
          label: 'Inicio de la primera ventana',
          symbol: 'a',
          min: 0,
          max: 1.8,
          step: 0.05,
          digits: 2,
          default: start1,
        },
        {
          type: 'number',
          key: 'inicio2',
          label: 'Inicio de la segunda ventana',
          symbol: 'b',
          min: 0,
          max: 1.8,
          step: 0.05,
          digits: 2,
          default: start2,
        },
        {
          type: 'number',
          key: 'largo',
          label: 'Largo de cada ventana',
          symbol: 'h',
          min: 0.1,
          max: 1,
          step: 0.05,
          digits: 2,
          default: length,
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
    [process, start1, start2, length, realizations],
  );
  const parameters = useParameters(definitions);
  const { proceso, inicio1: a, inicio2: b, largo: h, realizaciones: count } = parameters.values;
  const id = proceso as IncrementProcessId;
  const points = Math.round(HORIZON / GRID_STEP) + 1;
  const times = useMemo(
    () => Float64Array.from({ length: points }, (_, i) => i * GRID_STEP),
    [points],
  );
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateIncrementProcess(id, times, random));
  }, [id, count, times, seed.seed]);
  const { shown, playback } = useReveal(count, PATHS_PER_SECOND, `${id}|${count}|${seed.seed}`, 1);

  const index = (time: number) => Math.min(points - 1, Math.round(time / GRID_STEP));
  const covariance = incrementProcessCovariance(id);
  const var1 = incrementCovariance(covariance, a, a + h, a, a + h);
  const var2 = incrementCovariance(covariance, b, b + h, b, b + h);
  const cov12 = incrementCovariance(covariance, a, a + h, b, b + h);
  const rho = var1 > 0 && var2 > 0 ? cov12 / Math.sqrt(var1 * var2) : 0;
  const mean1 = incrementProcessMean(id, a + h) - incrementProcessMean(id, a);
  const mean2 = incrementProcessMean(id, b + h) - incrementProcessMean(id, b);
  const overlap = Math.max(0, Math.min(a + h, b + h) - Math.max(a, b));

  const visible = paths.slice(0, shown);
  const pairs = visible.map(
    (path) =>
      [
        (path[index(a + h)] ?? 0) - (path[index(a)] ?? 0) - mean1,
        (path[index(b + h)] ?? 0) - (path[index(b)] ?? 0) - mean2,
      ] as const,
  );
  const d1 = pairs.map(([x]) => x);
  const d2 = pairs.map(([, y]) => y);
  const observed = pairs.length > 2 ? pearson(d1, d2) : Number.NaN;
  const limit = 3.4 * Math.sqrt(Math.max(var1, var2, 0.05));
  const drawn =
    visible.length > 0
      ? [visible[visible.length - 1] as Float64Array, ...visible.slice(-DRAWN_PATHS, -1)]
      : [];
  const yRange = useMemo(() => {
    let lo = 0;
    let hi = 0;
    for (const path of paths.slice(0, DRAWN_PATHS * 2))
      for (const v of path) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    return [Math.floor(lo - 0.5), Math.ceil(hi + 0.5)] as [number, number];
  }, [paths]);

  const description =
    `${INCREMENT_LABELS[id]}: incrementos ${VERDICT[id]}. Ventanas [${formatNumber(a, 2)}, ${formatNumber(a + h, 2)}] y [${formatNumber(b, 2)}, ${formatNumber(b + h, 2)}]` +
    (overlap > 0 ? `, que se traslapan en ${formatNumber(overlap, 2)}. ` : ', disjuntas. ') +
    `Correlación observada ${formatNumber(observed, 2)}, teórica ${formatNumber(rho, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Realizaciones', value: `${shown} de ${count}` },
        {
          label: 'Correlación observada de los incrementos',
          value: formatNumber(observed, 3),
          color: DATA_COLORS.primary,
        },
        { label: 'Correlación teórica', value: formatNumber(rho, 3) },
        {
          label: 'Varianza observada de cada incremento',
          value:
            d1.length > 1
              ? `${formatNumber(variance(d1), 3)} y ${formatNumber(variance(d2), 3)}`
              : 'sin datos',
        },
        {
          label: 'Varianza teórica de cada incremento',
          value: `${formatNumber(var1, 3)} y ${formatNumber(var2, 3)}`,
        },
        {
          label: 'Media observada de cada incremento',
          value:
            d1.length > 0
              ? `${formatNumber(mean(d1) + mean1, 2)} y ${formatNumber(mean(d2) + mean2, 2)}`
              : 'sin datos',
        },
        { label: 'Tipo de incrementos', value: VERDICT[id] },
      ]}
      legend={[
        { label: 'Primera ventana', color: DATA_COLORS.highlight },
        { label: 'Segunda ventana', color: DATA_COLORS.tertiary },
        { label: 'Pares de incrementos centrados', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Elipse de la covarianza exacta', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\operatorname{Cov}(X_{${formatNumber(a + h, 2)}} - X_{${formatNumber(a, 2)}},\\, X_{${formatNumber(b + h, 2)}} - X_{${formatNumber(b, 2)}}) = ${formatNumber(cov12, 3)}`}
      />
      <ProcessCanvas
        times={times}
        paths={drawn}
        revealed={points}
        yDomain={yRange}
        label={`Trayectorias de ${INCREMENT_LABELS[id]} con las dos ventanas sombreadas`}
        pathStyle={id === 'poisson' ? 'step' : 'line'}
        highlightColors={[DATA_COLORS.primary]}
        intervals={[
          { from: a, to: a + h, color: DATA_COLORS.highlight, label: '1' },
          { from: b, to: b + h, color: DATA_COLORS.tertiary, label: '2' },
        ]}
        aspect={0.4}
      />
      <p className={styles.panelTitle}>
        Cada punto: los dos incrementos de una realización, centrados en su media
      </p>
      <JointScatter
        points={pairs}
        domainX={[-limit, limit]}
        domainY={[-limit, limit]}
        label={`Incrementos sobre la primera y la segunda ventana; correlación observada ${formatNumber(observed, 2)}`}
        xLabel="incremento en la ventana 1"
        yLabel="incremento en la ventana 2"
        ellipse={{
          sdX: Math.sqrt(var1),
          sdY: Math.sqrt(var2),
          correlation: rho,
          color: DATA_COLORS.secondary,
        }}
        emphasized={pairs.length - 1}
        aspect={0.6}
      />
    </VizFrame>
  );
}
