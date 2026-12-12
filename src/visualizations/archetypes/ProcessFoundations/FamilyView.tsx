import { useMemo } from 'react';
import { poisson } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import {
  simulateToyProcess,
  TOY_POISSON_RATE,
  TOY_PROCESS_GRID,
  toyMoments,
  toyTimes,
  WEATHER_TRANSITION,
  type ToyProcessId,
} from '../../../lib/stochastic/examples.ts';
import { distributionAfter } from '../../../lib/stochastic/markov.ts';
import { walkProbability } from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { DiscreteBars, type DiscreteBar } from '../../shared/DiscreteBars.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { TOY_LABELS, timeSymbol, WEATHER_STATES } from './labels.ts';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

const REALIZATIONS_PER_SECOND = 6;
const FAMILY_PROCESSES: ToyProcessId[] = ['caminata', 'ar1', 'poisson', 'browniano', 'markov'];
const WEATHER_INITIAL = [0.5, 0.3, 0.2];

interface FamilyViewProps {
  title: string;
  process: ToyProcessId;
  cut: number;
  realizations: number;
  seed: number;
}

/**
 * A process as a function of two arguments, X(t, omega). Realizations are
 * drawn one at a time: fixing omega gives a whole path, the newest one in
 * color; fixing t gives one value per path, and the values accumulated at
 * the cut form the distribution of the random variable X_t.
 */
export function FamilyView({
  title,
  process,
  cut,
  realizations,
  seed: initialSeed,
}: FamilyViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'proceso',
          label: 'Proceso',
          options: FAMILY_PROCESSES.map((value) => ({ value, label: TOY_LABELS[value] })),
          default: process,
        },
        {
          type: 'number',
          key: 'corte',
          label: 'Instante fijo (fracción del horizonte)',
          min: 0.05,
          max: 1,
          step: 0.05,
          digits: 2,
          default: cut,
        },
        {
          type: 'number',
          key: 'realizaciones',
          label: 'Número de resultados ω',
          symbol: 'K',
          min: 5,
          max: 400,
          step: 5,
          default: realizations,
        },
      ]),
    [process, cut, realizations],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values;
  const id = values.proceso as ToyProcessId;
  const count = values.realizaciones;
  const grid = TOY_PROCESS_GRID[id];
  const times = useMemo(() => toyTimes(id), [id]);
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateToyProcess(id, random));
  }, [id, count, seed.seed]);
  const { shown, playback } = useReveal(
    count,
    REALIZATIONS_PER_SECOND,
    `${id}|${count}|${seed.seed}`,
    1,
  );

  const cutIndex = Math.round(values.corte * (grid.points - 1));
  const cutTime = times[cutIndex] ?? 0;
  const symbol = timeSymbol(grid.discreteTime);
  const visible = useMemo(() => {
    const list = paths.slice(0, shown);
    const latest = list.pop();
    return latest ? [latest, ...list] : list;
  }, [paths, shown]);
  const atCut = paths.slice(0, shown).map((path) => path[cutIndex] ?? 0);
  const latestValue = atCut.at(-1) ?? 0;
  const moments = toyMoments(id, cutTime);

  const yDomain = useMemo<[number, number]>(() => {
    if (id === 'markov') return [-0.3, 2.3];
    let lo = 0;
    let hi = 0;
    for (const path of paths)
      for (const v of path) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    const pad = Math.max(1, (hi - lo) * 0.06);
    return [Math.floor(lo - pad), Math.ceil(hi + pad)];
  }, [paths, id]);

  const distribution = (() => {
    if (id === 'ar1' || id === 'browniano') {
      const sd = Math.sqrt(moments?.variance ?? 1) || 1;
      const lo = -4 * sd;
      const hi = 4 * sd;
      const bins = makeBins(lo, hi, null);
      return (
        <DensityHistogram
          start={bins.start}
          width={bins.width}
          densities={binValues(atCut, bins)}
          curves={
            cutTime > 0
              ? [
                  {
                    f: (x) => Math.exp(-(x * x) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)),
                    color: DATA_COLORS.primary,
                  },
                ]
              : []
          }
          domain={[lo, hi]}
          label={`Histograma de X en ${symbol} = ${formatNumber(cutTime, 2)} sobre ${shown} resultados`}
          axisLabel={`valor de X(${symbol}₀)`}
          aspect={0.36}
        />
      );
    }
    let bars: DiscreteBar[];
    let domain: [number, number] = [0, 2];
    let barWidth = 1;
    const frequency = (k: number) =>
      atCut.filter((v) => v === k).length / Math.max(1, atCut.length);
    if (id === 'markov') {
      const exact = distributionAfter(WEATHER_INITIAL, WEATHER_TRANSITION, cutIndex);
      bars = [0, 1, 2].map((k) => ({ x: k, value: frequency(k), exact: exact[k] ?? 0 }));
    } else if (id === 'caminata') {
      const n = cutIndex;
      domain = [-Math.max(4, n), Math.max(4, n)];
      barWidth = 2;
      bars = Array.from({ length: n + 1 }, (_, i) => -n + 2 * i).map((k) => ({
        x: k,
        value: frequency(k),
        exact: walkProbability(n, k),
      }));
    } else {
      const lambda = TOY_POISSON_RATE * cutTime;
      const poissonLaw = poisson(lambda);
      const top = Math.max(6, Math.ceil(lambda + 4 * Math.sqrt(lambda + 1)));
      domain = [0, top];
      bars = Array.from({ length: top + 1 }, (_, k) => ({
        x: k,
        value: frequency(k),
        exact: poissonLaw.pmf(k),
      }));
    }
    return (
      <DiscreteBars
        bars={bars}
        domain={domain}
        barWidth={barWidth}
        label={`Frecuencias de X en ${symbol} = ${formatNumber(cutTime, 2)} sobre ${shown} resultados, con las probabilidades exactas`}
        xLabel={
          id === 'markov' ? 'estado (0 soleado, 1 nublado, 2 lluvioso)' : `valor de X(${symbol}₀)`
        }
        aspect={0.36}
        minTop={0.2}
      />
    );
  })();

  const latestLabel =
    id === 'markov'
      ? (WEATHER_STATES[latestValue] ?? String(latestValue))
      : formatNumber(latestValue, 2);
  const description =
    `${TOY_LABELS[id]}: ${shown} de ${count} resultados ω simulados. Para el último resultado, la trayectoria completa es la línea de color; ` +
    `en ${symbol} = ${formatNumber(cutTime, 2)} vale ${latestLabel}. Los valores de todas las trayectorias en ese instante forman la distribución de la variable aleatoria X(${symbol}).`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Resultados ω simulados', value: `${shown} de ${count}` },
        {
          label: `Instante fijo ${symbol}₀`,
          value: formatNumber(cutTime, 2),
          color: DATA_COLORS.highlight,
        },
        {
          label: `X(${symbol}₀, ω) del último resultado`,
          value: latestLabel,
          color: DATA_COLORS.primary,
        },
        ...(id === 'markov'
          ? []
          : [
              { label: `Media observada de X(${symbol}₀)`, value: formatNumber(mean(atCut), 2) },
              {
                label: `Varianza observada de X(${symbol}₀)`,
                value: atCut.length > 1 ? formatNumber(variance(atCut), 2) : 'sin datos',
              },
              ...(moments
                ? [
                    { label: 'Media teórica', value: formatNumber(moments.mean, 2) },
                    { label: 'Varianza teórica', value: formatNumber(moments.variance, 2) },
                  ]
                : []),
            ]),
      ]}
      legend={[
        {
          label: 'ω fijo: trayectoria del último resultado',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Trayectorias anteriores', color: DATA_COLORS.neutral, shape: 'line' },
        { label: `${symbol} fijo: corte vertical`, color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Frecuencia observada en el corte', color: DATA_COLORS.secondary },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`X(${symbol}_0, \\omega_{${shown}}) = X(${formatNumber(cutTime, 2)}, \\omega_{${shown}}) = ${id === 'markov' ? `\\text{${latestLabel}}` : latestLabel}`}
      />
      <p className={styles.panelTitle}>ω fijo: cada resultado produce una trayectoria completa</p>
      <ProcessCanvas
        times={times}
        paths={visible}
        revealed={times.length}
        yDomain={yDomain}
        label={description}
        xLabel={symbol}
        pathStyle={grid.discreteTime ? 'dots' : id === 'poisson' ? 'step' : 'line'}
        highlightColors={[DATA_COLORS.primary]}
        cuts={[
          {
            t: cutTime,
            color: DATA_COLORS.highlight,
            label: `${symbol}₀ = ${formatNumber(cutTime, 2)}`,
          },
        ]}
        markers={
          visible.length > 0 ? [{ path: 0, index: cutIndex, color: DATA_COLORS.highlight }] : []
        }
        yTicks={id === 'markov' ? 3 : 5}
        aspect={0.42}
      />
      <p className={styles.panelTitle}>
        {symbol} fijo: los valores en {symbol}₀ = {formatNumber(cutTime, 2)} forman una variable
        aleatoria
      </p>
      {distribution}
    </VizFrame>
  );
}
