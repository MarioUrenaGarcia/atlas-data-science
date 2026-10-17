import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { walkFromSteps } from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

const FLIPS_PER_SECOND = 8;
/** Flips shown in the header formula before it is abbreviated. */
const FORMULA_FLIPS = 12;

interface RealizationViewProps {
  title: string;
  steps: number;
  realizations: number;
  p: number;
  seed: number;
}

/**
 * Each outcome omega is a whole sequence of coin flips, and it fixes the
 * entire trajectory n -> S_n(omega). The current omega is revealed flip by
 * flip; finished trajectories stay on the chart, and together they form the
 * fan of possible realizations.
 */
export function RealizationView({
  title,
  steps: initialSteps,
  realizations: initialRealizations,
  p: initialP,
  seed: initialSeed,
}: RealizationViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'pasos',
          label: 'Volados por resultado',
          symbol: 'n',
          min: 3,
          max: 40,
          step: 1,
          default: initialSteps,
        },
        {
          type: 'number',
          key: 'realizaciones',
          label: 'Resultados ω',
          symbol: 'K',
          min: 1,
          max: 300,
          step: 1,
          default: initialRealizations,
        },
        {
          type: 'number',
          key: 'p',
          label: 'Probabilidad de sol',
          symbol: 'p',
          min: 0.05,
          max: 0.95,
          step: 0.05,
          digits: 2,
          default: initialP,
        },
      ]),
    [initialSteps, initialRealizations, initialP],
  );
  const parameters = useParameters(definitions);
  const { pasos: n, realizaciones: count, p } = parameters.values;
  const seed = useSeed(initialSeed);
  const flips = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () =>
      Array.from({ length: n }, () => (random.bernoulli(p) ? 1 : -1)),
    );
  }, [count, n, p, seed.seed]);
  const paths = useMemo(() => flips.map((sequence) => walkFromSteps(sequence)), [flips]);
  const total = count * n;
  const { shown, playback } = useReveal(
    total,
    FLIPS_PER_SECOND * Math.max(1, n / 10),
    `${n}|${count}|${p}|${seed.seed}`,
    1,
  );

  const finished = shown >= total;
  const current = finished ? count - 1 : Math.floor(shown / n);
  const revealedFlips = finished ? n : shown - current * n;
  const sequence = flips[current] ?? [];
  const omega = sequence
    .slice(0, revealedFlips)
    .map((step) => (step === 1 ? 'S' : 'A'))
    .join('');
  const currentPath = useMemo(() => paths[current] ?? new Int32Array(1), [paths, current]);
  const ordered = useMemo(
    () => [currentPath, ...paths.slice(0, current)],
    [currentPath, paths, current],
  );
  const times = useMemo(() => Float64Array.from({ length: n + 1 }, (_, i) => i), [n]);
  const distinct = useMemo(
    () => new Set(paths.slice(0, current + (finished ? 1 : 0)).map((path) => path.join(','))).size,
    [paths, current, finished],
  );
  const position = currentPath[revealedFlips] ?? 0;
  const limit = useMemo(() => {
    let extreme = 3;
    for (const path of paths)
      for (const value of path) extreme = Math.max(extreme, Math.abs(value));
    return Math.min(n, extreme + 1);
  }, [paths, n]);

  const shownFlips = sequence.slice(0, Math.min(revealedFlips, FORMULA_FLIPS));
  const shownPath = Array.from(currentPath.slice(0, Math.min(revealedFlips, FORMULA_FLIPS) + 1));
  const ellipsis = revealedFlips > FORMULA_FLIPS ? ', \\dots' : '';
  const tex =
    revealedFlips === 0
      ? `\\omega_{${current + 1}} = (\\,) \\;\\mapsto\\; S_0 = 0`
      : `\\omega_{${current + 1}} = (${shownFlips.map((s) => (s === 1 ? '\\text{S}' : '\\text{A}')).join(', ')}${ellipsis}) \\;\\mapsto\\; (S_0, S_1, \\dots) = (${shownPath.join(', ')}${ellipsis})`;

  const description =
    `Resultado ω número ${current + 1} de ${count}: ${omega || 'sin volados todavía'}. ` +
    `Después de ${revealedFlips} volados la caminata vale ${position}. ` +
    `Se han completado ${current + (finished ? 1 : 0)} trayectorias, ${distinct} distintas entre ${2 ** n} posibles.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Resultado actual', value: `ω${current + 1} de ${count}` },
        { label: 'Volados revelados', value: `${revealedFlips} de ${n}` },
        { label: 'Posición actual Sₖ(ω)', value: String(position), color: DATA_COLORS.primary },
        { label: 'Trayectorias completas', value: String(current + (finished ? 1 : 0)) },
        { label: 'Trayectorias distintas observadas', value: String(distinct) },
        { label: 'Trayectorias posibles', value: `2^${n} = ${formatNumber(2 ** n, 0)}` },
      ]}
      legend={[
        { label: 'Trayectoria del resultado actual', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Trayectorias de resultados anteriores',
          color: DATA_COLORS.neutral,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={tex} />
      <ol className={styles.flips} aria-label={`Volados del resultado actual: ${omega}`}>
        {sequence.map((step, i) => (
          <li
            key={i}
            className={`${styles.flip} ${
              i < revealedFlips
                ? step === 1
                  ? styles.flipHeads
                  : styles.flipTails
                : styles.flipPending
            }`}
          >
            {i < revealedFlips ? (step === 1 ? 'S' : 'A') : '?'}
          </li>
        ))}
      </ol>
      <ProcessCanvas
        times={times}
        paths={ordered}
        revealed={n + 1}
        leadRevealed={revealedFlips + 1}
        yDomain={[-limit, limit]}
        label={description}
        xLabel="número de volado n"
        pathStyle="dots"
        highlightColors={[DATA_COLORS.primary]}
        markers={[{ path: 0, index: revealedFlips, color: DATA_COLORS.highlight }]}
        aspect={0.5}
      />
    </VizFrame>
  );
}
