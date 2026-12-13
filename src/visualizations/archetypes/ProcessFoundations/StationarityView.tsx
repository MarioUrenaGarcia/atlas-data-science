import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import {
  simulateStationarityProcess,
  stationarityDensity,
  stationarityMoments,
  STATIONARITY_PROCESS_IDS,
  type StationarityProcessId,
} from '../../../lib/stochastic/examples.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

const PATHS_PER_SECOND = 12;
const HISTOGRAM_LIMIT = 4;

const STATIONARITY_LABELS: Record<StationarityProcessId, string> = {
  'ar1-estacionario': 'AR(1) iniciado en su ley estacionaria',
  'ar1-desde-lejos': 'AR(1) iniciado en 4',
  'caminata-gaussiana': 'Caminata gaussiana',
  alternante: 'Normal y uniforme alternadas',
  'fase-aleatoria': 'Coseno con fase aleatoria',
};

const VERDICT: Record<StationarityProcessId, string> = {
  'ar1-estacionario': 'estricta y débilmente estacionario',
  'ar1-desde-lejos': 'no estacionario; se vuelve estacionario en el límite',
  'caminata-gaussiana': 'no estacionario: la varianza crece con t',
  alternante: 'débilmente estacionario pero no estrictamente',
  'fase-aleatoria': 'estricta y débilmente estacionario',
};

interface StationarityViewProps {
  title: string;
  process: StationarityProcessId;
  paths: number;
  steps: number;
  s: number;
  t: number;
  seed: number;
}

/**
 * Many realizations are drawn one by one. The band shows the exact mean plus
 * and minus two standard deviations at every time, and the two histograms
 * compare the distribution of X_s and X_t. A stationary process has a flat
 * band and equal histograms; a weakly stationary one can have equal means
 * and variances but histograms of different shapes.
 */
export function StationarityView({
  title,
  process,
  paths: initialPaths,
  steps: initialSteps,
  s: initialS,
  t: initialT,
  seed: initialSeed,
}: StationarityViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'proceso',
          label: 'Proceso',
          options: STATIONARITY_PROCESS_IDS.map((value) => ({
            value,
            label: STATIONARITY_LABELS[value],
          })),
          default: process,
        },
        {
          type: 'number',
          key: 's',
          label: 'Primer instante',
          symbol: 's',
          min: 0,
          max: initialSteps,
          step: 1,
          default: Math.min(initialS, initialSteps),
        },
        {
          type: 'number',
          key: 't',
          label: 'Segundo instante',
          symbol: 't',
          min: 0,
          max: initialSteps,
          step: 1,
          default: Math.min(initialT, initialSteps),
        },
        {
          type: 'number',
          key: 'trayectorias',
          label: 'Trayectorias',
          symbol: 'K',
          min: 20,
          max: 500,
          step: 10,
          default: initialPaths,
        },
      ]),
    [process, initialS, initialT, initialPaths, initialSteps],
  );
  const parameters = useParameters(definitions);
  const { proceso, s, t, trayectorias: count } = parameters.values;
  const id = proceso as StationarityProcessId;
  const steps = initialSteps;
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateStationarityProcess(id, steps, random));
  }, [id, count, steps, seed.seed]);
  const { shown, playback } = useReveal(count, PATHS_PER_SECOND, `${id}|${count}|${seed.seed}`, 1);
  const visible = paths.slice(0, shown);
  const times = useMemo(() => Float64Array.from({ length: steps + 1 }, (_, i) => i), [steps]);

  const band = useMemo(() => {
    const lower = new Float64Array(steps + 1);
    const upper = new Float64Array(steps + 1);
    const center = new Float64Array(steps + 1);
    for (let i = 0; i <= steps; i += 1) {
      const m = stationarityMoments(id, i);
      center[i] = m.mean;
      lower[i] = m.mean - 2 * Math.sqrt(m.variance);
      upper[i] = m.mean + 2 * Math.sqrt(m.variance);
    }
    return { lower, upper, center };
  }, [id, steps]);

  const atS = visible.map((path) => path[s] ?? 0);
  const atT = visible.map((path) => path[t] ?? 0);
  const momentsS = stationarityMoments(id, s);
  const momentsT = stationarityMoments(id, t);
  const lo =
    id === 'caminata-gaussiana' || id === 'ar1-desde-lejos'
      ? -HISTOGRAM_LIMIT - 2
      : -HISTOGRAM_LIMIT;
  const hi = id === 'ar1-desde-lejos' ? HISTOGRAM_LIMIT + 2 : -lo;
  const bins = makeBins(lo, hi, null);
  const yHi =
    id === 'caminata-gaussiana' ? 4 * Math.sqrt(0.25 * steps) : id === 'ar1-desde-lejos' ? 6 : 3.5;
  const yLo = id === 'ar1-desde-lejos' ? -3.5 : -yHi;

  const histogram = (values: number[], time: number, color: string) => (
    <DensityHistogram
      start={bins.start}
      width={bins.width}
      densities={binValues(values, bins)}
      curves={[{ f: (x) => stationarityDensity(id, time, x), color }]}
      domain={[lo, hi]}
      label={`Histograma de los valores en el instante ${time} con su densidad exacta`}
      axisLabel={`valor de X en ${time}`}
      aspect={0.55}
      minTop={0.5}
    />
  );

  const description =
    `${STATIONARITY_LABELS[id]}, ${VERDICT[id]}. ${shown} trayectorias. ` +
    `En s = ${s}: media ${formatNumber(mean(atS), 2)}, varianza ${atS.length > 1 ? formatNumber(variance(atS), 2) : 'sin datos'}. ` +
    `En t = ${t}: media ${formatNumber(mean(atT), 2)}, varianza ${atT.length > 1 ? formatNumber(variance(atT), 2) : 'sin datos'}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Trayectorias', value: `${shown} de ${count}` },
        {
          label: `Media observada en s = ${s}`,
          value: formatNumber(mean(atS), 2),
          color: DATA_COLORS.highlight,
        },
        {
          label: `Varianza observada en s = ${s}`,
          value: atS.length > 1 ? formatNumber(variance(atS), 2) : 'sin datos',
          color: DATA_COLORS.highlight,
        },
        {
          label: `Media observada en t = ${t}`,
          value: formatNumber(mean(atT), 2),
          color: DATA_COLORS.tertiary,
        },
        {
          label: `Varianza observada en t = ${t}`,
          value: atT.length > 1 ? formatNumber(variance(atT), 2) : 'sin datos',
          color: DATA_COLORS.tertiary,
        },
        { label: 'Clasificación', value: VERDICT[id] },
      ]}
      legend={[
        { label: 'Trayectorias destacadas', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Media exacta y banda de dos desviaciones',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
        { label: 'Instante s', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Instante t', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\mathbb{E}[X_{${s}}] = ${formatNumber(momentsS.mean, 2)},\\; \\operatorname{Var}(X_{${s}}) = ${formatNumber(momentsS.variance, 2)} \\qquad \\mathbb{E}[X_{${t}}] = ${formatNumber(momentsT.mean, 2)},\\; \\operatorname{Var}(X_{${t}}) = ${formatNumber(momentsT.variance, 2)}`}
      />
      <ProcessCanvas
        times={times}
        paths={visible}
        revealed={steps + 1}
        yDomain={[yLo, yHi]}
        label={description}
        xLabel="t"
        pathStyle={
          id === 'fase-aleatoria' || id.startsWith('ar1') || id === 'caminata-gaussiana'
            ? 'line'
            : 'dots'
        }
        bands={[
          {
            lower: band.lower,
            upper: band.upper,
            center: band.center,
            color: DATA_COLORS.secondary,
            dashed: true,
          },
        ]}
        cuts={[
          { t: s, color: DATA_COLORS.highlight, label: 's' },
          { t, color: DATA_COLORS.tertiary, label: 't' },
        ]}
        aspect={0.42}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Distribución de X en s = {s}</p>
          {histogram(atS, s, DATA_COLORS.highlight)}
        </div>
        <div>
          <p className={styles.panelTitle}>Distribución de X en t = {t}</p>
          {histogram(atT, t, DATA_COLORS.tertiary)}
        </div>
      </div>
    </VizFrame>
  );
}
