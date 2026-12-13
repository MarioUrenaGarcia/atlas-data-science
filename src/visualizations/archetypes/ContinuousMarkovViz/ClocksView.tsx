import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import { exitRates, generatorFromRates } from '../../../lib/stochastic/ctmc.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { GroupedBars } from '../MarkovAnalysis/GroupedBars.tsx';
import styles from './ContinuousMarkovViz.module.css';
import type { ModeConfig } from './schema.ts';

const SWEEP_SECONDS = 15;

interface ClocksViewProps {
  config: ModeConfig<'relojes'>;
  title: string;
  seed: number;
}

/**
 * The generator read as competing alarm clocks: in state i an exponential
 * clock with rate q_ij runs for every possible destination j. The first to
 * ring decides the jump, so the destination is j with probability q_ij / q_i
 * and the waiting time, the minimum of the clocks, is Exp(q_i).
 */
export function ClocksView({ config, title, seed: initialSeed }: ClocksViewProps) {
  const states = config.estados;
  const generator = useMemo(() => generatorFromRates(config.tasas), [config.tasas]);
  const definitions = useMemo(
    () => [
      {
        type: 'select' as const,
        key: 'desde',
        label: 'Estado actual i',
        default: String(config.inicial ?? 0),
        options: states.map((state, index) => ({ value: String(index), label: state })),
      },
    ],
    [states, config.inicial],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const from = Number(values.desde ?? 0);
  const rates = exitRates(generator);
  const q = rates[from] ?? 0;
  const races = config.carreras ?? 1500;
  const seed = useSeed(initialSeed);
  const outcomes = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: races }, () => {
      let winner = -1;
      let best = Infinity;
      (generator[from] ?? []).forEach((rate, j) => {
        if (j === from || rate <= 0) return;
        const time = random.exponential(rate);
        if (time < best) {
          best = time;
          winner = j;
        }
      });
      return { winner, time: best };
    });
  }, [generator, from, races, seed.seed]);
  const { shown, playback } = useReveal(
    races,
    races / SWEEP_SECONDS,
    `${from}|${races}|${seed.seed}`,
    1,
  );
  const done = outcomes.slice(0, shown);
  const destinations = states
    .map((_, j) => j)
    .filter((j) => j !== from && (generator[from]?.[j] ?? 0) > 0);
  const frequencies = destinations.map(
    (j) => done.filter((o) => o.winner === j).length / Math.max(1, done.length),
  );
  const exact = destinations.map((j) => (generator[from]?.[j] ?? 0) / Math.max(q, 1e-12));
  const times = done.map((o) => o.time);
  const hi = q > 0 ? 5 / q : 1;
  const bins = makeBins(0, hi, null);
  const last = done[done.length - 1];
  const matrixTex = `\\mathbf{Q} = \\begin{pmatrix} ${generator.map((row) => row.map((v) => formatNumber(v, 2)).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;

  const description =
    `Desde ${states[from]}, ${shown} carreras de relojes. Destinos: ${destinations.map((j, k) => `${states[j]} ganó ${formatNumber(frequencies[k] ?? 0, 3)} de las veces (exacto ${formatNumber(exact[k] ?? 0, 3)})`).join('; ')}. ` +
    `Tiempo medio de permanencia observado ${formatNumber(mean(times), 3)}, exacto 1/q = ${formatNumber(1 / Math.max(q, 1e-12), 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Carreras', value: `${shown} de ${races}` },
        { label: `Tasa total de salida q = -q_ii`, value: formatNumber(q, 3) },
        {
          label: 'Última carrera',
          value:
            last && last.winner >= 0
              ? `${states[last.winner]} en ${formatNumber(last.time, 3)}`
              : 'sin datos',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Permanencia media observada',
          value: formatNumber(mean(times), 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'Permanencia media exacta 1/q', value: formatNumber(1 / Math.max(q, 1e-12), 3) },
      ]}
      legend={[
        { label: 'Frecuencia observada', color: DATA_COLORS.secondary },
        { label: 'Valor exacto', color: DATA_COLORS.text, shape: 'dashed' },
        { label: 'Densidad Exp(q)', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={matrixTex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>¿Qué reloj suena primero? Frecuencia contra qᵢⱼ / qᵢ</p>
          <GroupedBars
            groups={destinations.map((j) => `a ${states[j]}`)}
            series={[{ values: frequencies, color: DATA_COLORS.secondary }]}
            groupReferences={exact}
            yMax={1}
            label="Frecuencia con la que gana cada destino, con su probabilidad exacta"
            aspect={0.75}
            minHeight={220}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Tiempo hasta el primer reloj contra Exp(qᵢ)</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(times, bins)}
            curves={[{ f: (x) => (x < 0 ? 0 : q * Math.exp(-q * x)), color: DATA_COLORS.primary }]}
            domain={[0, hi]}
            label="Histograma del tiempo de permanencia con la densidad exponencial"
            axisLabel="tiempo de permanencia"
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
