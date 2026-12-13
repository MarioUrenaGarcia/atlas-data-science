import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import {
  simulateWalk,
  walkMean,
  walkProbability,
  walkVariance,
} from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import styles from './RandomWalkLab.module.css';

const STEPS_PER_SECOND = 6;
const DRAWN_PATHS = 40;

interface ParticleViewProps {
  title: string;
  p: number;
  steps: number;
  walkers: number;
  seed: number;
}

/**
 * Many independent walkers start at 0 and move together, one step per tick.
 * The paths of a few are drawn, and the positions of all of them after n
 * steps form a histogram that matches the exact law of S_n: a binomial
 * count of up-steps placed on the lattice -n, -n + 2, ..., n.
 */
export function ParticleView({
  title,
  p: initialP,
  steps: initialSteps,
  walkers: initialWalkers,
  seed: initialSeed,
}: ParticleViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'p',
          label: 'Probabilidad de subir',
          symbol: 'p',
          min: 0.05,
          max: 0.95,
          step: 0.01,
          digits: 2,
          default: initialP,
        },
        {
          type: 'number',
          key: 'pasos',
          label: 'Pasos',
          symbol: 'n',
          min: 4,
          max: 200,
          step: 1,
          default: initialSteps,
        },
        {
          type: 'number',
          key: 'caminantes',
          label: 'Caminantes',
          symbol: 'K',
          min: 20,
          max: 2000,
          step: 10,
          default: initialWalkers,
        },
      ]),
    [initialP, initialSteps, initialWalkers],
  );
  const parameters = useParameters(definitions);
  const { p, pasos: steps, caminantes: count } = parameters.values;
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateWalk(steps, p, random));
  }, [count, steps, p, seed.seed]);
  const { shown: n, playback } = useReveal(
    steps,
    STEPS_PER_SECOND * Math.max(1, steps / 60),
    `${p}|${steps}|${count}|${seed.seed}`,
    0,
  );
  const times = useMemo(() => Float64Array.from({ length: steps + 1 }, (_, i) => i), [steps]);
  const positions = paths.map((path) => path[n] ?? 0);
  const theoryMean = walkMean(n, p);
  const theoryVariance = walkVariance(n, p);
  const frequency = new Map<number, number>();
  for (const value of positions) frequency.set(value, (frequency.get(value) ?? 0) + 1);
  const width = Math.max(
    6,
    Math.ceil(Math.abs(walkMean(steps, p)) + 3.5 * Math.sqrt(walkVariance(steps, p) + 1)),
  );
  const lo = Math.max(-steps, Math.round(walkMean(steps, p)) - width);
  const hi = Math.min(steps, Math.round(walkMean(steps, p)) + width);
  const bars = [];
  for (let k = -n; k <= n; k += 2) {
    if (k < lo - 2 || k > hi + 2) continue;
    bars.push({ x: k, value: (frequency.get(k) ?? 0) / count, exact: walkProbability(n, k, p) });
  }
  const ups = Math.round((n + (positions[0] ?? 0)) / 2);

  const description =
    `${count} caminantes con probabilidad de subir ${formatNumber(p, 2)} después de ${n} pasos. ` +
    `Posición media observada ${formatNumber(mean(positions), 2)} (teórica ${formatNumber(theoryMean, 2)}), ` +
    `varianza observada ${positions.length > 1 ? formatNumber(variance(positions), 2) : '0'} (teórica ${formatNumber(theoryVariance, 2)}).`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso n', value: `${n} de ${steps}` },
        {
          label: 'Posición del caminante destacado',
          value: String(positions[0] ?? 0),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Media observada de Sₙ',
          value: formatNumber(mean(positions), 2),
          color: DATA_COLORS.secondary,
        },
        { label: 'Media teórica n(2p - 1)', value: formatNumber(theoryMean, 2) },
        {
          label: 'Varianza observada de Sₙ',
          value: positions.length > 1 ? formatNumber(variance(positions), 2) : '0',
          color: DATA_COLORS.secondary,
        },
        { label: 'Varianza teórica 4np(1 - p)', value: formatNumber(theoryVariance, 2) },
      ]}
      legend={[
        { label: 'Caminante destacado', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Otros caminantes', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Frecuencia de posiciones', color: DATA_COLORS.secondary },
        { label: 'Probabilidad exacta P(Sₙ = k)', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`S_{${n}} = ${ups}\\cdot(+1) + ${n - ups}\\cdot(-1) = ${positions[0] ?? 0}, \\qquad \\mathbb{E}[S_{${n}}] = ${formatNumber(theoryMean, 2)}, \\ \\operatorname{Var}(S_{${n}}) = ${formatNumber(theoryVariance, 2)}`}
      />
      <ProcessCanvas
        times={times}
        paths={paths.slice(0, DRAWN_PATHS)}
        revealed={n + 1}
        yDomain={[lo, hi]}
        label={`Trayectorias de ${Math.min(DRAWN_PATHS, count)} caminantes hasta el paso ${n}`}
        xLabel="n (pasos)"
        highlightColors={[DATA_COLORS.primary]}
        markers={[{ path: 0, index: n, color: DATA_COLORS.highlight }]}
        aspect={0.36}
        maxHeight={300}
      />
      <p className={styles.panelTitle}>
        Posiciones de los {count} caminantes en el paso {n}
      </p>
      <DiscreteBars
        bars={bars}
        domain={[lo, hi]}
        barWidth={2}
        label={`Histograma de posiciones en el paso ${n} con la probabilidad exacta`}
        xLabel="posición k"
        aspect={0.32}
        minTop={0.1}
      />
    </VizFrame>
  );
}
