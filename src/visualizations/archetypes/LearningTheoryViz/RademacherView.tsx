import { useCallback, useMemo, useState } from 'react';
import { rademacherEstimate, rademacherSup, type RademacherClass } from '../../../lib/ml/theory.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { interpolate } from '../BiasVarianceViz/common.ts';
import type { LearningTheoryConfig } from './schema.ts';

const MAX_DRAWS = 2000;
const DRAWS_PER_SECOND = 2;
const QUICK_DRAWS = 100;
// Enough draws for the running average to open near the expected value instead of a single 0 or 1.
const INITIAL_DRAWS = 200;
const CURVE_DRAWS = 200;
const CURVE_SIZES = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160, 200];

const CLASS_LABELS: Record<RademacherClass, string> = {
  umbrales: 'umbrales con las dos orientaciones',
  intervalos: 'intervalos',
  todas: 'todas las funciones',
};

/** Growth function of each class on n distinct points of a line, used by Massart's bound. */
function growth(kind: RademacherClass, n: number): number {
  if (kind === 'umbrales') return 2 * n;
  if (kind === 'intervalos') return (n * (n + 1)) / 2 + 1;
  return 2 ** n;
}

/** The hypothesis that attains the supremum for one sign vector, as values in {-1, 1}. */
function bestHypothesis(kind: RademacherClass, sigma: readonly number[]): number[] {
  const n = sigma.length;
  if (kind === 'todas') return [...sigma];
  if (kind === 'umbrales') {
    const total = sigma.reduce((s, v) => s + v, 0);
    let best = { score: Math.abs(total), cut: 0, sign: total >= 0 ? 1 : -1 };
    let left = 0;
    for (let k = 0; k < n; k += 1) {
      left += sigma[k] ?? 0;
      const gap = total - 2 * left;
      if (Math.abs(gap) > best.score) best = { score: Math.abs(gap), cut: k + 1, sign: gap >= 0 ? 1 : -1 };
    }
    return sigma.map((_, i) => (i < best.cut ? -best.sign : best.sign));
  }
  let bestSum = 0;
  let bestRange: [number, number] = [0, -1];
  let running = 0;
  let start = 0;
  sigma.forEach((value, i) => {
    if (running + value < 0) {
      running = 0;
      start = i + 1;
    } else {
      running += value;
      if (running > bestSum) {
        bestSum = running;
        bestRange = [start, i];
      }
    }
  });
  return sigma.map((_, i) => (i >= bestRange[0] && i <= bestRange[1] ? 1 : -1));
}

interface RademacherViewProps {
  config: LearningTheoryConfig;
  conceptId: string;
  title: string;
}

/**
 * Rademacher complexity measures how well a class can correlate with pure
 * noise. Each draw assigns random signs to n points and finds the
 * hypothesis that agrees with them best; the average of that best
 * correlation is the empirical Rademacher complexity. Rich classes match
 * almost any noise; simple ones cannot, and their complexity falls with n.
 */
export function RademacherView({ config, conceptId, title }: RademacherViewProps) {
  const initial = config.valores ?? {};
  const [view, setView] = useState<string>('sorteo');
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'clase',
        label: 'Clase de hipótesis',
        options: (['umbrales', 'intervalos', 'todas'] as const).map((id) => ({ value: id, label: CLASS_LABELS[id] })),
        default: config.clase === 'intervalos' || config.clase === 'todas' ? config.clase : 'umbrales',
      },
      num('n', 'Número de puntos', 'n', 4, 60, 1, initial.n ?? 12, 0),
    ],
    [config.clase, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const kind = v.clase as RademacherClass;
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random) => {
      const sigma = Array.from({ length: n }, () => (random.uniform() < 0.5 ? -1 : 1));
      return { sigma, sup: rademacherSup(kind, sigma) };
    },
    [n, kind],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${kind}|${n}`, draw, {
    max: MAX_DRAWS,
    rate: DRAWS_PER_SECOND,
    initial: INITIAL_DRAWS,
  });
  const estimate = samples.reduce((s, d) => s + d.sup, 0) / Math.max(1, samples.length);
  const massart = Math.min(1, Math.sqrt((2 * Math.log(growth(kind, n))) / n));
  const last = samples[samples.length - 1];
  const best = last ? bestHypothesis(kind, last.sigma) : [];
  const curve = useMemo(() => {
    const random = new Random(seed.seed);
    return (['umbrales', 'intervalos'] as const).map((id) => ({
      id,
      values: CURVE_SIZES.map((size) => rademacherEstimate(id, size, CURVE_DRAWS, random)),
    }));
  }, [seed.seed]);
  const description =
    `Clase de ${CLASS_LABELS[kind]} sobre ${n} puntos. ${samples.length} sorteos de signos; la mejor correlación del último fue ${formatNumber(last?.sup ?? 0, 3)}. ` +
    `Complejidad de Rademacher estimada ${formatNumber(estimate, 3)}, cota de Massart ${formatNumber(massart, 3)}.`;
  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_DRAWS} onClick={() => stepMany(QUICK_DRAWS)} />}
      views={{
        options: [
          { value: 'sorteo', label: 'Ruido y mejor hipótesis' },
          { value: 'tamano', label: 'Complejidad contra n' },
        ],
        value: view,
        onChange: setView,
      }}
      readouts={[
        { label: 'Sorteos de signos', value: String(samples.length) },
        { label: 'Mejor correlación del último sorteo', value: formatNumber(last?.sup ?? 0, 3), color: DATA_COLORS.secondary },
        { label: 'Complejidad estimada R̂ₙ', value: formatNumber(estimate, 3), color: DATA_COLORS.primary },
        { label: 'Cota de Massart √(2 ln Π(n) / n)', value: formatNumber(massart, 3) },
        { label: 'Etiquetados posibles Π(n)', value: kind === 'todas' ? `2^${n}` : String(growth(kind, n)) },
      ]}
      legend={
        view === 'sorteo'
          ? [
              { label: 'Signo +1', color: DATA_COLORS.secondary, shape: 'circle' as const },
              { label: 'Signo -1', color: DATA_COLORS.primary, shape: 'circle' as const },
              { label: 'Mejor hipótesis: +1', color: DATA_COLORS.secondary },
            ]
          : [
              { label: 'Umbrales', color: DATA_COLORS.primary, shape: 'line' as const },
              { label: 'Intervalos', color: DATA_COLORS.secondary, shape: 'line' as const },
              { label: 'Todas las funciones', color: DATA_COLORS.text, shape: 'dashed' as const },
            ]
      }
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat{\\mathfrak{R}}_{${n}} = \\mathbb{E}_{\\sigma}\\Big[\\sup_{h} \\frac{1}{${n}}\\sum_{i=1}^{${n}} \\sigma_i h(x_i)\\Big] \\approx ${formatNumber(estimate, 3)},\\quad \\text{último: } ${formatNumber(last?.sup ?? 0, 3)}`}
      />
      {view === 'sorteo' ? (
        <ChartSvg label={description} aspect={0.28} minHeight={140} maxHeight={200}>
          {(box) => {
            const px = (i: number) => box.inner.left + ((i + 0.5) / n) * box.inner.width;
            const step = box.inner.width / n;
            const signY = box.inner.top + box.inner.height * 0.3;
            const bandY = box.inner.top + box.inner.height * 0.62;
            return (
              <g aria-hidden="true">
                <text x={box.inner.left} y={box.inner.top + 10} fontSize={12} fill="var(--color-text-muted)">
                  signos al azar σᵢ
                </text>
                {last?.sigma.map((s, i) => (
                  <g key={i}>
                    <circle cx={px(i)} cy={signY} r={Math.min(9, step / 2.6)} fill={s > 0 ? DATA_COLORS.secondary : DATA_COLORS.primary} />
                    <text x={px(i)} y={signY + 4} fontSize={10} textAnchor="middle" fill="var(--color-surface)">
                      {n <= 30 ? (s > 0 ? '+' : '-') : ''}
                    </text>
                  </g>
                ))}
                <text x={box.inner.left} y={bandY - 8} fontSize={12} fill="var(--color-text-muted)">
                  mejor hipótesis h(xᵢ)
                </text>
                {best.map((h, i) => (
                  <rect
                    key={i}
                    x={px(i) - step / 2}
                    y={bandY}
                    width={step}
                    height={box.inner.height * 0.25}
                    fill={h > 0 ? DATA_COLORS.secondary : DATA_COLORS.primary}
                    fillOpacity={0.35}
                    stroke={(last?.sigma[i] ?? 0) === h ? 'none' : DATA_COLORS.text}
                    strokeDasharray="3 2"
                  />
                ))}
              </g>
            );
          }}
        </ChartSvg>
      ) : (
        <FunctionPlot
          xDomain={[CURVE_SIZES[0] ?? 4, CURVE_SIZES[CURVE_SIZES.length - 1] ?? 200]}
          yDomain={[0, 1.05]}
          xLabel="número de puntos n"
          label={description}
          curves={[
            { f: () => 1, color: DATA_COLORS.text, dashed: true, width: 1.5 },
            ...curve.map((c) => ({
              f: interpolate(CURVE_SIZES, c.values),
              color: c.id === 'umbrales' ? DATA_COLORS.primary : DATA_COLORS.secondary,
              width: 2.5,
            })),
          ]}
        />
      )}
    </VizFrame>
  );
}
