import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import {
  exitRates,
  generatorFromRates,
  holdingTimes,
  simulateCtmc,
} from '../../../lib/stochastic/ctmc.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import styles from './ContinuousMarkovViz.module.css';
import type { ModeConfig } from './schema.ts';

const FRAMES = 300;
const FRAMES_PER_SECOND = 25;

interface HoldingViewProps {
  config: ModeConfig<'permanencia'>;
  title: string;
  seed: number;
}

/**
 * Holding times of a continuous-time chain. Every visit to state i lasts an
 * Exp(q_i) time, independent of everything else. The histogram of completed
 * visits matches the exponential density, and the visits that have already
 * lasted s have a remaining time with the same law: the clock does not age.
 */
export function HoldingView({ config, title, seed: initialSeed }: HoldingViewProps) {
  const states = config.estados;
  const generator = useMemo(() => generatorFromRates(config.tasas), [config.tasas]);
  const rates = exitRates(generator);
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'estado',
          label: 'Estado observado i',
          default: String(config.inicial ?? 0),
          options: states.map((state, index) => ({ value: String(index), label: state })),
        },
        {
          type: 'number',
          key: 'espera',
          label: 'Tiempo ya transcurrido',
          symbol: 's',
          min: 0,
          max: 5,
          step: 0.1,
          digits: 1,
          default: 0.5,
        },
      ]),
    [states, config.inicial],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values;
  const state = Number(values.estado);
  const s = values.espera;
  const q = rates[state] ?? 0;
  const horizon = config.horizonte ?? 400;
  const seed = useSeed(initialSeed);
  const jumps = useMemo(
    () => simulateCtmc(generator, config.inicial ?? 0, horizon, new Random(seed.seed)),
    [generator, config.inicial, horizon, seed.seed],
  );
  const { shown, playback } = useReveal(FRAMES, FRAMES_PER_SECOND, `${seed.seed}|${horizon}`, 1);
  const t = (horizon * shown) / FRAMES;
  const visible = useMemo(() => jumps.filter((jump) => jump.time <= t), [jumps, t]);
  const holdings = holdingTimes(visible, states.length)[state] ?? [];
  const residual = holdings.filter((h) => h > s).map((h) => h - s);
  const hi = q > 0 ? 5 / q : 1;
  const bins = makeBins(0, hi, null);
  const density = (x: number) => (x < 0 ? 0 : q * Math.exp(-q * x));
  const survival = Math.exp(-q * s);

  const description =
    `Estado ${states[state]}: ${holdings.length} visitas completas hasta t = ${formatNumber(t, 0)}, con duración media ${formatNumber(mean(holdings), 3)} (exacta ${formatNumber(1 / Math.max(q, 1e-12), 3)}). ` +
    `De ellas, ${residual.length} duraron más de ${formatNumber(s, 1)}; su tiempo restante promedia ${formatNumber(mean(residual), 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tiempo simulado', value: `${formatNumber(t, 0)} de ${horizon}` },
        { label: `Visitas completas a ${states[state]}`, value: String(holdings.length) },
        {
          label: 'Duración media observada',
          value: formatNumber(mean(holdings), 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'Duración media exacta 1/qᵢ', value: formatNumber(1 / Math.max(q, 1e-12), 3) },
        {
          label: `Fracción que duró más de s`,
          value: formatNumber(residual.length / Math.max(1, holdings.length), 3),
          color: DATA_COLORS.tertiary,
        },
        { label: 'P(H > s) exacta', value: formatNumber(survival, 3) },
        {
          label: 'Tiempo restante medio tras s',
          value: formatNumber(mean(residual), 3),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Histograma de duraciones', color: DATA_COLORS.secondary },
        { label: 'Densidad Exp(qᵢ)', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`H \\sim \\operatorname{Exp}(q_{\\text{${states[state]}}} = ${formatNumber(q, 2)}), \\qquad P(H > s + u \\mid H > s) = e^{-${formatNumber(q, 2)}u} = P(H > u)`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Duración de las visitas a {states[state]}</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(holdings, bins)}
            curves={[{ f: density, color: DATA_COLORS.primary }]}
            domain={[0, hi]}
            label="Histograma de las duraciones con la densidad exponencial"
            axisLabel="duración de la visita"
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Tiempo restante de las visitas que ya duraron s</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(residual, bins)}
            curves={[{ f: density, color: DATA_COLORS.primary }]}
            domain={[0, hi]}
            label="Histograma del tiempo restante con la misma densidad exponencial"
            axisLabel="tiempo restante"
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
