import { useMemo } from 'react';
import { finiteClassBound, vcBound } from '../../../lib/ml/theory.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { interpolate } from '../BiasVarianceViz/common.ts';
import type { LearningTheoryConfig } from './schema.ts';

const THETA = 0.4;
const SIZES = [10, 20, 40, 70, 100, 150, 200, 300, 400, 500];
const TRIALS = 150;
const SIZES_PER_SECOND = 1;

/**
 * Largest gap between true and empirical error over K thresholds on a
 * grid, for uniform inputs whose labels follow the threshold THETA and are
 * flipped with probability eta. The true error of threshold t has the
 * closed form eta + (1 - 2 eta) |t - THETA|.
 */
function supremumGap(random: Random, n: number, grid: readonly number[], eta: number): number {
  const x = Array.from({ length: n }, () => random.uniform());
  const y = x.map((value) => {
    const clean = value >= THETA ? 1 : 0;
    return random.uniform() < eta ? 1 - clean : clean;
  });
  let worst = 0;
  for (const t of grid) {
    let mistakes = 0;
    for (let i = 0; i < n; i += 1) if (((x[i] ?? 0) >= t ? 1 : 0) !== y[i]) mistakes += 1;
    const empirical = mistakes / n;
    const truth = eta + (1 - 2 * eta) * Math.abs(t - THETA);
    worst = Math.max(worst, Math.abs(truth - empirical));
  }
  return worst;
}

interface BoundsViewProps {
  config: LearningTheoryConfig;
  conceptId: string;
  title: string;
}

/**
 * Generalization bounds against what actually happens. For a finite class
 * of K thresholds, Hoeffding's inequality plus the union bound guarantee
 * that, with probability at least 1 - delta, every hypothesis has a gap
 * between true and empirical error below sqrt((log K + log(2/delta))/(2n)).
 * The simulated 1 - delta quantile of the largest gap stays under the
 * bound and shrinks at the same 1/sqrt(n) rate; the VC bound, valid for
 * the infinite class, is looser.
 */
export function BoundsView({ config, conceptId, title }: BoundsViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Tamaño de la muestra', 'n', SIZES[0] ?? 10, SIZES[SIZES.length - 1] ?? 500, 10, initial.n ?? 100, 0),
      num('k', 'Hipótesis en la clase finita', 'K', 2, 200, 1, initial.k ?? 20, 0),
      num('delta', 'Probabilidad de fallar permitida', 'δ', 0.01, 0.3, 0.01, initial.delta ?? 0.05, 2),
      num('eta', 'Ruido en las etiquetas', 'η', 0, 0.4, 0.05, initial.eta ?? 0.1, 2),
    ],
    [initial.n, initial.k, initial.delta, initial.eta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const k = Number(v.k);
  const delta = Number(v.delta);
  const eta = Number(v.eta);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const grid = useMemo(() => Array.from({ length: k }, (_, i) => (i + 0.5) / k), [k]);
  const simulated = useMemo(() => {
    const random = new Random(seed.seed);
    return SIZES.map((size) => {
      const gaps = Array.from({ length: TRIALS }, () => supremumGap(random, size, grid, eta)).sort((a, b) => a - b);
      return gaps[Math.min(TRIALS - 1, Math.floor((1 - delta) * TRIALS))] ?? 0;
    });
  }, [seed.seed, grid, eta, delta]);
  const finite = finiteClassBound(k, n, delta);
  const vc = vcBound(1, n, delta);
  const observed = interpolate(SIZES, simulated)(n);
  const sizeIndex = SIZES.findIndex((size) => size >= n);
  const playback = usePlayback({
    step: () => {
      const next = SIZES.find((size) => size > n);
      if (next !== undefined) parameters.set('n', next);
    },
    reset: () => parameters.set('n', SIZES[0] ?? 10),
    rate: SIZES_PER_SECOND,
    done: n >= (SIZES[SIZES.length - 1] ?? 500),
    autoplay: false,
  });
  const yMax = Math.min(1, Math.max(vcBound(1, SIZES[0] ?? 10, delta), finiteClassBound(k, SIZES[0] ?? 10, delta)) * 1.05);
  const description =
    `Clase de ${k} umbrales con n = ${n}, δ = ${formatNumber(delta, 2)} y ruido η = ${formatNumber(eta, 2)}. ` +
    `Cota de Hoeffding con unión ${formatNumber(finite, 3)}, cota VC ${formatNumber(vc, 3)}; ` +
    `el cuantil ${formatNumber(1 - delta, 2)} simulado de la mayor brecha es ${formatNumber(observed, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Cota de clase finita', value: formatNumber(finite, 3), color: DATA_COLORS.primary },
        { label: 'Cota VC (d = 1)', value: formatNumber(vc, 3), color: DATA_COLORS.tertiary },
        { label: `Brecha simulada (cuantil ${formatNumber(1 - delta, 2)})`, value: formatNumber(observed, 3), color: DATA_COLORS.secondary },
        { label: 'n que reduce la cota a la mitad', value: String(4 * n) },
        { label: 'Repeticiones por tamaño', value: String(TRIALS) },
        { label: 'Tamaño simulado más cercano', value: String(SIZES[Math.max(0, sizeIndex)] ?? n) },
      ]}
      legend={[
        { label: 'Cota de Hoeffding y unión', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Cota VC', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
        { label: 'Mayor brecha simulada', color: DATA_COLORS.secondary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\sup_{h} |R(h) - \\hat R_n(h)| \\le \\sqrt{\\frac{\\ln ${k} + \\ln(2/${formatNumber(delta, 2)})}{2 \\cdot ${n}}} = ${formatNumber(finite, 3)}\\quad \\text{con probabilidad} \\ge ${formatNumber(1 - delta, 2)}`}
      />
      <FunctionPlot
        xDomain={[SIZES[0] ?? 10, SIZES[SIZES.length - 1] ?? 500]}
        yDomain={[0, yMax]}
        xLabel="tamaño de la muestra n"
        label={description}
        curves={[
          { f: (size) => finiteClassBound(k, size, delta), color: DATA_COLORS.primary, width: 2.5 },
          { f: (size) => vcBound(1, size, delta), color: DATA_COLORS.tertiary, width: 2, dashed: true },
          { f: interpolate(SIZES, simulated), color: DATA_COLORS.secondary, width: 2.5 },
        ]}
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            <line x1={x(n)} x2={x(n)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.muted} strokeDasharray="4 3" />
            {SIZES.map((size, i) => (
              <circle key={size} cx={x(size)} cy={y(simulated[i] ?? 0)} r={3.5} fill={DATA_COLORS.secondary} />
            ))}
            <circle cx={x(n)} cy={y(Math.min(yMax, finite))} r={6} fill={DATA_COLORS.primary} stroke="var(--color-surface)" strokeWidth={2} />
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
