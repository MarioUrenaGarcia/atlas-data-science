import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import { simulateWalk, walkMean, walkTail, walkVariance } from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { useReveal } from '../../shared/useReveal.ts';

const SWEEP_SECONDS = 8;

interface BiasViewProps {
  title: string;
  p: number;
  steps: number;
  paths: number;
  seed: number;
}

/**
 * Symmetric and asymmetric walks side by side in one chart: the dashed line
 * is the drift n(2p - 1) and the band the drift plus and minus two standard
 * deviations 2 sqrt(n p q). The drift grows like n and the spread like
 * sqrt(n), so any bias eventually dominates the fluctuations.
 */
export function BiasView({
  title,
  p: initialP,
  steps: initialSteps,
  paths: initialPaths,
  seed: initialSeed,
}: BiasViewProps) {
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
          min: 20,
          max: 500,
          step: 10,
          default: initialSteps,
        },
        {
          type: 'number',
          key: 'trayectorias',
          label: 'Trayectorias',
          symbol: 'K',
          min: 5,
          max: 300,
          step: 5,
          default: initialPaths,
        },
      ]),
    [initialP, initialSteps, initialPaths],
  );
  const parameters = useParameters(definitions);
  const { p, pasos: steps, trayectorias: count } = parameters.values;
  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => simulateWalk(steps, p, random));
  }, [count, steps, p, seed.seed]);
  const { shown: n, playback } = useReveal(
    steps,
    steps / SWEEP_SECONDS,
    `${p}|${steps}|${count}|${seed.seed}`,
    0,
  );
  const times = useMemo(() => Float64Array.from({ length: steps + 1 }, (_, i) => i), [steps]);
  const band = useMemo(() => {
    const center = Float64Array.from({ length: steps + 1 }, (_, i) => walkMean(i, p));
    const sd = Float64Array.from(
      { length: steps + 1 },
      (_, i) => 2 * Math.sqrt(walkVariance(i, p)),
    );
    const symmetric = Float64Array.from({ length: steps + 1 }, (_, i) => 2 * Math.sqrt(i));
    return {
      center,
      lower: center.map((value, i) => value - (sd[i] ?? 0)),
      upper: center.map((value, i) => value + (sd[i] ?? 0)),
      symLower: symmetric.map((value) => -value),
      symUpper: symmetric,
    };
  }, [steps, p]);
  const positions = paths.map((path) => path[n] ?? 0);
  const positive = positions.filter((value) => value > 0).length / Math.max(1, count);
  const drift = walkMean(n, p);
  const spread = Math.sqrt(walkVariance(n, p));
  const reach = Math.max(
    Math.abs(walkMean(steps, p)) + 2.5 * Math.sqrt(walkVariance(steps, p)),
    2.5 * Math.sqrt(steps),
  );

  const description =
    `${count} caminatas con p = ${formatNumber(p, 2)} hasta el paso ${n}. La deriva esperada es ${formatNumber(drift, 1)} ` +
    `y la desviación estándar ${formatNumber(spread, 1)}. Una fracción ${formatNumber(positive, 2)} de las caminatas está arriba de 0.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso n', value: `${n} de ${steps}` },
        { label: 'Deriva n(2p - 1)', value: formatNumber(drift, 2), color: DATA_COLORS.secondary },
        { label: 'Desviación estándar 2√(npq)', value: formatNumber(spread, 2) },
        {
          label: 'Cociente deriva / desviación',
          value: spread > 0 ? formatNumber(drift / spread, 2) : 'sin datos',
        },
        { label: 'Posición media observada', value: formatNumber(mean(positions), 2) },
        {
          label: 'Fracción arriba de 0',
          value: formatNumber(positive, 3),
          color: DATA_COLORS.primary,
        },
        { label: 'P(Sₙ > 0) exacta', value: formatNumber(walkTail(n, 1, p), 3) },
      ]}
      legend={[
        { label: 'Caminatas destacadas', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Deriva y banda de dos desviaciones',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
        { label: 'Banda de la caminata simétrica ±2√n', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\mathbb{E}[S_{${n}}] = ${n}(2 \\cdot ${formatNumber(p, 2)} - 1) = ${formatNumber(drift, 2)}, \\qquad \\sqrt{\\operatorname{Var}(S_{${n}})} = 2\\sqrt{${n} \\cdot ${formatNumber(p, 2)} \\cdot ${formatNumber(1 - p, 2)}} = ${formatNumber(spread, 2)}`}
      />
      <ProcessCanvas
        times={times}
        paths={paths}
        revealed={n + 1}
        yDomain={[-reach, reach]}
        label={description}
        xLabel="n (pasos)"
        bands={[
          { lower: band.symLower, upper: band.symUpper, color: DATA_COLORS.muted, dashed: true },
          {
            lower: band.lower,
            upper: band.upper,
            center: band.center,
            color: DATA_COLORS.secondary,
            dashed: true,
          },
        ]}
        aspect={0.55}
      />
    </VizFrame>
  );
}
