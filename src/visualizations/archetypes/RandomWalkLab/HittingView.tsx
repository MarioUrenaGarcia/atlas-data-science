import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  eventualHitProbability,
  firstHittingIndex,
  firstPassageCdf,
  firstPassageProbability,
  simulateWalk,
  walkProbability,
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

const SWEEP_SECONDS = 10;
const DRAWN_PATHS = 25;
const MAX_BARS = 60;

interface HittingViewProps {
  title: string;
  level: number;
  p: number;
  horizon: number;
  walkers: number;
  seed: number;
}

/**
 * First passage time T_a of the level a. All walkers move together; each
 * one stops when it first touches a, and its hitting time joins the
 * histogram. The exact law comes from the hitting time theorem
 * P(T_a = n) = (a / n) P(S_n = a). In the fair game the tail is heavy
 * (about n^{-3/2}), so T_a is finite with probability 1 but has infinite mean.
 */
export function HittingView({
  title,
  level,
  p: initialP,
  horizon: initialHorizon,
  walkers: initialWalkers,
  seed: initialSeed,
}: HittingViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'nivel',
          label: 'Nivel',
          symbol: 'a',
          min: 1,
          max: 10,
          step: 1,
          default: level,
        },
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
          key: 'horizonte',
          label: 'Horizonte',
          symbol: 'N',
          min: 20,
          max: 1000,
          step: 10,
          default: initialHorizon,
        },
        {
          type: 'number',
          key: 'caminantes',
          label: 'Caminantes',
          symbol: 'K',
          min: 50,
          max: 3000,
          step: 50,
          default: initialWalkers,
        },
      ]),
    [level, initialP, initialHorizon, initialWalkers],
  );
  const parameters = useParameters(definitions);
  const { nivel: a, p, horizonte: horizon, caminantes: count } = parameters.values;
  const seed = useSeed(initialSeed);
  const simulation = useMemo(() => {
    const random = new Random(seed.seed);
    const hits: number[] = [];
    const drawn: Int32Array[] = [];
    for (let k = 0; k < count; k += 1) {
      const path = simulateWalk(horizon, p, random);
      const hit = firstHittingIndex(path, a);
      hits.push(hit);
      if (k < DRAWN_PATHS) {
        // Freeze each drawn path at its hitting time, as the walker stops there.
        if (hit >= 0) for (let i = hit + 1; i <= horizon; i += 1) path[i] = a;
        drawn.push(path);
      }
    }
    return { hits, drawn };
  }, [a, p, horizon, count, seed.seed]);
  const { shown: n, playback } = useReveal(
    horizon,
    horizon / SWEEP_SECONDS,
    `${a}|${p}|${horizon}|${count}|${seed.seed}`,
    0,
  );
  const times = useMemo(() => Float64Array.from({ length: horizon + 1 }, (_, i) => i), [horizon]);

  const group = Math.max(1, Math.ceil(horizon / 2 / MAX_BARS));
  const width = 2 * group;
  const bars: { x: number; value: number; exact: number }[] = [];
  for (let start = a; start <= horizon; start += width) {
    let exact = 0;
    let observed = 0;
    for (let m = start; m < start + width && m <= horizon; m += 2) {
      exact += firstPassageProbability(a, m, p);
    }
    for (const hit of simulation.hits)
      if (hit >= start && hit < start + width && hit <= n) observed += 1;
    bars.push({ x: start + (width - 2) / 2, value: observed / count, exact });
  }
  // Latest time with the parity of a, where P(T_a = m) can be positive.
  const m = Math.max(a, n - ((((n - a) % 2) + 2) % 2));
  const hitByNow = simulation.hits.filter((hit) => hit >= 0 && hit <= n).length / count;
  const cdf = firstPassageCdf(a, n, p);
  const eventual = eventualHitProbability(a, p);
  const meanTime = p > 0.5 ? a / (2 * p - 1) : Number.POSITIVE_INFINITY;
  const lowest = Math.min(-4, ...simulation.drawn.map((path) => Math.min(...path)));

  const description =
    `Primera llegada al nivel ${a} con p = ${formatNumber(p, 2)}. En el paso ${n} ya llegó una fracción ${formatNumber(hitByNow, 3)} de los ${count} caminantes; ` +
    `la probabilidad exacta es ${formatNumber(cdf, 3)}. La probabilidad de llegar alguna vez es ${formatNumber(eventual, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso n', value: `${n} de ${horizon}` },
        {
          label: 'Ya llegaron, observado',
          value: formatNumber(hitByNow, 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'P(Tₐ ≤ n) exacta', value: formatNumber(cdf, 3), color: DATA_COLORS.primary },
        { label: 'P(Tₐ < ∞)', value: formatNumber(eventual, 4) },
        {
          label: 'E[Tₐ]',
          value: Number.isFinite(meanTime) ? formatNumber(meanTime, 2) : 'infinita',
        },
      ]}
      legend={[
        { label: 'Caminantes (se detienen al llegar)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Nivel a', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Frecuencia de Tₐ', color: DATA_COLORS.secondary },
        { label: 'P(Tₐ = n) exacta', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(T_{${a}} = ${m}) = \\frac{${a}}{${m}}\\, P(S_{${m}} = ${a}) = \\frac{${a}}{${m}} \\cdot ${formatNumber(walkProbability(m, a, p), 4)} = ${formatNumber(firstPassageProbability(a, m, p), 4)}`}
      />
      <ProcessCanvas
        times={times}
        paths={simulation.drawn}
        revealed={n + 1}
        yDomain={[lowest - 1, a + 2]}
        label={`Trayectorias de ${simulation.drawn.length} caminantes que se detienen al llegar al nivel ${a}`}
        xLabel="n (pasos)"
        levels={[{ y: a, color: DATA_COLORS.highlight, dashed: true, label: `a = ${a}` }]}
        aspect={0.36}
        maxHeight={280}
      />
      <p className={styles.panelTitle}>Distribución del tiempo de primera llegada</p>
      <DiscreteBars
        bars={bars}
        domain={[a, horizon]}
        barWidth={width}
        label={`Histograma de los tiempos de primera llegada al nivel ${a} hasta el paso ${n}`}
        xLabel="tiempo de primera llegada"
        aspect={0.34}
        minTop={0.02}
      />
    </VizFrame>
  );
}
