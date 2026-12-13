import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  occupationTimes,
  semiMarkovTimeFractions,
  type Jump,
} from '../../../lib/stochastic/ctmc.ts';
import { normalizeRows, stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { GroupedBars } from '../MarkovAnalysis/GroupedBars.tsx';
import styles from './ContinuousMarkovViz.module.css';
import { pathPoints } from './paths.ts';
import type { HoldingLawId, ModeConfig } from './schema.ts';

const FRAMES = 500;
const FRAMES_PER_SECOND = 35;
const GAMMA_SHAPE = 4;

const LAW_LABELS: Record<HoldingLawId, string> = {
  exponencial: 'exponencial',
  constante: 'constante',
  uniforme: 'uniforme',
  gamma: 'gamma de forma 4',
};

/** One holding time with the given law and mean. */
function sampleHolding(law: HoldingLawId, mean: number, random: Random): number {
  switch (law) {
    case 'exponencial':
      return random.exponential(1 / mean);
    case 'constante':
      return mean;
    case 'uniforme':
      return random.uniform(0, 2 * mean);
    case 'gamma':
      return random.gamma(GAMMA_SHAPE, GAMMA_SHAPE / mean);
  }
}

interface SemiMarkovViewProps {
  config: ModeConfig<'semi-markov'>;
  title: string;
  seed: number;
}

/**
 * A semi-Markov process jumps like a Markov chain but stays in each state for
 * a time with any law, not necessarily exponential. The long-run fraction of
 * time in state i depends only on the embedded stationary law nu and the mean
 * holding times: nu_i m_i / sum_j nu_j m_j.
 */
export function SemiMarkovView({ config, title, seed: initialSeed }: SemiMarkovViewProps) {
  const states = config.estados;
  const chain = useMemo(() => normalizeRows(config.saltos), [config.saltos]);
  const nu = useMemo(() => stationaryDistribution(chain), [chain]);
  const means = config.permanencias.map((p) => p.media);
  const fractions = semiMarkovTimeFractions(nu, means);
  const horizon = config.horizonte ?? 120;
  const seed = useSeed(initialSeed);
  const jumps = useMemo(() => {
    const random = new Random(seed.seed);
    const result: Jump[] = [{ time: 0, state: config.inicial ?? 0 }];
    let state = config.inicial ?? 0;
    let time = 0;
    while (time < horizon && result.length < 100000) {
      const law = config.permanencias[state] ?? { ley: 'exponencial' as const, media: 1 };
      time += sampleHolding(law.ley, law.media, random);
      if (time > horizon) break;
      state = random.categorical(chain[state] ?? []);
      result.push({ time, state });
    }
    return result;
  }, [chain, config.permanencias, config.inicial, horizon, seed.seed]);
  const { shown, playback } = useReveal(FRAMES, FRAMES_PER_SECOND, `${seed.seed}|${horizon}`, 0);
  const t = (horizon * shown) / FRAMES;
  const visible = jumps.filter((jump) => jump.time <= t);
  const shares = occupationTimes(visible, Math.max(t, 1e-9), states.length).map(
    (v) => v / Math.max(t, 1e-9),
  );
  const total = nu.reduce((s, v, i) => s + v * (means[i] ?? 0), 0);

  const description =
    `Hasta t = ${formatNumber(t, 1)}, fracción del tiempo en cada estado: ${states.map((s, i) => `${s} ${formatNumber(shares[i] ?? 0, 3)}`).join(', ')}. ` +
    `Teórica νᵢmᵢ / Σνⱼmⱼ: ${states.map((s, i) => `${s} ${formatNumber(fractions[i] ?? 0, 3)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Tiempo t', value: `${formatNumber(t, 1)} de ${horizon}` },
        { label: 'Saltos', value: String(visible.length - 1) },
        ...states.map((s, i) => ({
          label: `${s}: permanencia ${LAW_LABELS[config.permanencias[i]?.ley ?? 'exponencial']}, media`,
          value: formatNumber(means[i] ?? 0, 2),
        })),
        {
          label: 'ν de la cadena de saltos',
          value: nu.map((v) => formatNumber(v, 3)).join(', '),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Fracción de tiempo observada', color: DATA_COLORS.secondary },
        { label: 'νᵢmᵢ / Σνⱼmⱼ', color: DATA_COLORS.text, shape: 'dashed' },
        { label: 'Trayectoria', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\frac{\\nu_i m_i}{\\sum_j \\nu_j m_j}: \\quad ${states.map((_, i) => `\\frac{${formatNumber(nu[i] ?? 0, 3)} \\cdot ${formatNumber(means[i] ?? 0, 2)}}{${formatNumber(total, 3)}} = ${formatNumber(fractions[i] ?? 0, 3)}`).join(',\\ ')}`}
      />
      <SeriesChart
        series={[
          { points: pathPoints(jumps, t), color: DATA_COLORS.primary, width: 2, step: true },
        ]}
        xDomain={[0, horizon]}
        yDomain={[-0.5, states.length - 0.5]}
        label="Trayectoria del proceso semi-Markov en el tiempo"
        xLabel="t"
        yTickFormat={(v) => (Number.isInteger(v) ? (states[v] ?? '') : '')}
        aspect={0.3}
        minHeight={170}
      />
      <p className={styles.panelTitle}>Fracción del tiempo en cada estado</p>
      <GroupedBars
        groups={states}
        series={[{ values: shares, color: DATA_COLORS.secondary }]}
        groupReferences={fractions}
        yMax={1}
        label="Fracción del tiempo en cada estado con el valor teórico"
        aspect={0.35}
        minHeight={180}
      />
    </VizFrame>
  );
}
