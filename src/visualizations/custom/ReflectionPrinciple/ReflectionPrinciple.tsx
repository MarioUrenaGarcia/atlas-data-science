import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  firstHittingIndex,
  maxAtLeastProbability,
  pathMaximum,
  reflectAfterHitting,
  simulateWalk,
  walkProbability,
  walkTail,
} from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import type { ReflectionPrincipleConfig } from './schema.ts';
import styles from './ReflectionPrinciple.module.css';

/** Seconds to go through all the walks; a single walk is revealed step by step instead. */
const SWEEP_SECONDS = 20;
const SINGLE_WALK_STEPS_PER_SECOND = 4;

/**
 * Reflection principle for the symmetric walk. Each walk that touches the
 * level a is shown together with its mirror image after the first visit to
 * a; the mirror ends at 2a - b when the walk ends at b. That bijection gives
 * P(M_n >= a, S_n = b) = P(S_n = 2a - b) for b <= a, and summing over b,
 * P(M_n >= a) = 2 P(S_n > a) + P(S_n = a). The bars compare the simulated
 * joint frequencies with that identity.
 */
export default function ReflectionPrinciple({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ReflectionPrincipleConfig;
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'pasos',
          label: 'Pasos',
          symbol: 'n',
          min: 4,
          max: 200,
          step: 1,
          default: config.pasos ?? 20,
        },
        {
          type: 'number',
          key: 'nivel',
          label: 'Nivel',
          symbol: 'a',
          min: 1,
          max: 20,
          step: 1,
          default: config.nivel ?? 3,
        },
        {
          type: 'number',
          key: 'caminatas',
          label: 'Caminatas',
          symbol: 'K',
          min: 1,
          max: 3000,
          step: 1,
          default: config.caminatas ?? 400,
        },
      ]),
    [config.pasos, config.nivel, config.caminatas],
  );
  const parameters = useParameters(definitions);
  const { pasos: n, caminatas: count } = parameters.values;
  const a = Math.min(parameters.values.nivel, n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const walks = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateWalk(n, 0.5, random));
  }, [n, count, seed.seed]);
  const single = count === 1;
  // One walk is drawn step by step; many walks are drawn one per tick.
  const total = single ? n : count;
  const { shown, playback } = useReveal(
    total,
    single ? SINGLE_WALK_STEPS_PER_SECOND : Math.max(2, count / SWEEP_SECONDS),
    `${n}|${a}|${count}|${seed.seed}`,
    single ? 0 : 1,
  );
  const visibleWalks = single ? 1 : shown;
  const revealedSteps = single ? shown : n;
  const current = useMemo(
    () => walks[visibleWalks - 1] ?? new Int32Array(n + 1),
    [walks, visibleWalks, n],
  );
  const hit = firstHittingIndex(current, a);
  const hitVisible = hit >= 0 && hit <= revealedSteps;
  const reflected = useMemo(() => reflectAfterHitting(current, a), [current, a]);
  const times = useMemo(() => Float64Array.from({ length: n + 1 }, (_, i) => i), [n]);

  let touched = 0;
  const joint = new Map<number, number>();
  for (const walk of walks.slice(0, visibleWalks)) {
    if (pathMaximum(walk) >= a) {
      touched += 1;
      const end = walk[n] ?? 0;
      joint.set(end, (joint.get(end) ?? 0) + 1);
    }
  }
  const observed = touched / Math.max(1, visibleWalks);
  const exact = maxAtLeastProbability(n, a);
  const above = walkTail(n, a, 0.5, true);
  const atLevel = walkProbability(n, a);
  const bars = [];
  for (let b = -n; b <= n; b += 2) {
    const value = (joint.get(b) ?? 0) / Math.max(1, visibleWalks);
    const theory = b <= a ? walkProbability(n, 2 * a - b) : walkProbability(n, b);
    if (theory === 0 && value === 0) continue;
    bars.push({
      x: b,
      value,
      exact: theory,
      color: b < a ? DATA_COLORS.tertiary : DATA_COLORS.secondary,
    });
  }
  const end = current[n] ?? 0;
  const reach =
    Math.max(a + 2, ...current.map((v) => Math.abs(v)), ...reflected.map((v) => Math.abs(v))) + 1;

  const description =
    (hitVisible
      ? `La caminata actual toca el nivel ${a} por primera vez en el paso ${hit}; su reflejo a partir de ahí termina en ${2 * a - end} en lugar de ${end}. `
      : `La caminata actual ${revealedSteps < n ? 'todavía no' : 'no'} toca el nivel ${a}. `) +
    `Con ${visibleWalks} caminatas, la fracción que alcanzó el nivel es ${formatNumber(observed, 3)}; el principio de reflexión da ${formatNumber(exact, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: single ? 'Pasos revelados' : 'Caminatas',
          value: single ? `${shown} de ${n}` : `${shown} de ${count}`,
        },
        { label: 'Primer paso en el nivel a', value: hitVisible ? String(hit) : 'todavía no' },
        {
          label: 'Final de la caminata y de su reflejo',
          value: hitVisible && revealedSteps === n ? `${end} y ${2 * a - end}` : 'sin reflejo',
        },
        {
          label: 'Fracción con máximo ≥ a',
          value: formatNumber(observed, 3),
          color: DATA_COLORS.secondary,
        },
        {
          label: '2P(Sₙ > a) + P(Sₙ = a)',
          value: formatNumber(exact, 4),
          color: DATA_COLORS.primary,
        },
        { label: 'P(Sₙ ≥ a), sin reflexión', value: formatNumber(walkTail(n, a), 4) },
      ]}
      legend={[
        { label: 'Caminata', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Tramo reflejado tras la primera llegada',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        { label: 'Nivel a', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Finales debajo de a, contados por su reflejo', color: DATA_COLORS.tertiary },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(M_{${n}} \\ge ${a}) = 2P(S_{${n}} > ${a}) + P(S_{${n}} = ${a}) = 2(${formatNumber(above, 4)}) + ${formatNumber(atLevel, 4)} = ${formatNumber(exact, 4)}`}
      />
      <ProcessCanvas
        times={times}
        paths={hitVisible ? [reflected, current] : [current]}
        revealed={revealedSteps + 1}
        yDomain={[-reach, reach]}
        label={description}
        xLabel="paso"
        highlightColors={
          hitVisible ? [DATA_COLORS.secondary, DATA_COLORS.primary] : [DATA_COLORS.primary]
        }
        levels={[{ y: a, color: DATA_COLORS.highlight, dashed: true, label: `a = ${a}` }]}
        markers={hitVisible ? [{ path: 1, index: hit, color: DATA_COLORS.highlight }] : []}
        intervals={
          hitVisible ? [{ from: hit, to: n, color: DATA_COLORS.secondary, label: 'reflejo' }] : []
        }
        aspect={0.42}
      />
      <p className={styles.panelTitle}>
        Frecuencia de terminar en b habiendo tocado a, contra P(Sₙ = 2a - b)
      </p>
      <DiscreteBars
        bars={bars}
        domain={[-n, n]}
        barWidth={2}
        label={`Frecuencias conjuntas de tocar el nivel ${a} y terminar en cada valor, con las probabilidades dadas por la reflexión`}
        xLabel="valor final b"
        aspect={0.32}
        minTop={0.05}
      />
    </VizFrame>
  );
}
