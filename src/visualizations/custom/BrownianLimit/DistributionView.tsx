import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import { DATA_COLORS, SERIES_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import styles from './BrownianLimit.module.css';
import { STEP_LAWS, type StepLaw } from './schema.ts';

const LAW_LABELS: Record<StepLaw, string> = {
  signo: 'Signo ±1',
  uniforme: 'Uniforme centrada',
  exponencial: 'Exponencial centrada (asimétrica)',
  dado: 'Dado centrado',
};

/** Draws one step with mean 0 and variance 1. */
function drawStep(law: StepLaw, random: Random): number {
  switch (law) {
    case 'signo':
      return random.bernoulli(0.5) ? 1 : -1;
    case 'uniforme':
      return random.uniform(-Math.sqrt(3), Math.sqrt(3));
    case 'exponencial':
      return random.exponential(1) - 1;
    case 'dado':
      return (random.int(1, 6) - 3.5) / Math.sqrt(35 / 12);
  }
}

const SHOWN_WALKS = 12;
const STAGES_PER_SECOND = 1.2;
const WINDOW: [number, number] = [-4, 4];
const BINS = 40;

function skewness(values: readonly number[]): number {
  const m = mean(values);
  let m2 = 0;
  let m3 = 0;
  for (const v of values) {
    m2 += (v - m) ** 2;
    m3 += (v - m) ** 3;
  }
  m2 /= values.length;
  m3 /= values.length;
  return m2 > 0 ? m3 / m2 ** 1.5 : 0;
}

interface DistributionViewProps {
  title: string;
  law: StepLaw;
  exponent: number;
  maxLevel: number;
  walks: number;
  seed: number;
}

/**
 * Many walks with standardized steps of a chosen law, rescaled as S_n / n^a
 * while n doubles. With a = 1/2 the paths keep the same look and the values
 * at t = 1 approach N(0, 1) whatever the step law (invariance principle);
 * other exponents make the picture collapse or blow up.
 */
export function DistributionView({
  title,
  law: initialLaw,
  exponent: initialExponent,
  maxLevel,
  walks,
  seed: initialSeed,
}: DistributionViewProps) {
  const definitions = useMemo(
    () => [
      {
        type: 'select' as const,
        key: 'pasos',
        label: 'Ley de cada paso',
        options: STEP_LAWS.map((value) => ({ value, label: LAW_LABELS[value] })),
        default: initialLaw,
      },
      {
        type: 'number' as const,
        key: 'exponente',
        label: 'Exponente de la normalización',
        symbol: 'a',
        min: 0.2,
        max: 1,
        step: 0.05,
        digits: 2,
        default: initialExponent,
      },
    ],
    [initialLaw, initialExponent],
  );
  const parameters = useParameters(definitions);
  const law = parameters.values.pasos as StepLaw;
  const a = Number(parameters.values.exponente);
  const seed = useSeed(initialSeed);
  const nMax = 2 ** maxLevel;

  // Steps of the walks drawn in full and the sums S_n of all walks at n = 2^level.
  const simulation = useMemo(() => {
    const random = new Random(seed.seed);
    const shown = Array.from({ length: SHOWN_WALKS }, () => {
      const sums = new Float64Array(nMax + 1);
      for (let k = 1; k <= nMax; k += 1) sums[k] = (sums[k - 1] ?? 0) + drawStep(law, random);
      return sums;
    });
    const sums: number[][] = Array.from({ length: maxLevel + 1 }, () => []);
    for (let w = 0; w < walks; w += 1) {
      const full = shown[w];
      let s = 0;
      let k = 0;
      for (let level = 0; level <= maxLevel; level += 1) {
        const n = 2 ** level;
        if (full) s = full[n] ?? 0;
        else for (; k < n; k += 1) s += drawStep(law, random);
        sums[level]?.push(s);
      }
    }
    return { shown, sums };
  }, [seed.seed, law, maxLevel, nMax, walks]);

  const { index: stage, playback } = useStepTimeline({
    count: maxLevel,
    labels: Array.from({ length: maxLevel + 1 }, (_, level) => `n = ${2 ** level}`),
    rate: STAGES_PER_SECOND,
    resetKey: `${seed.seed}|${law}|${maxLevel}`,
  });

  const n = 2 ** stage;
  const scale = n ** a;
  const scaled = useMemo(
    () => (simulation.sums[stage] ?? []).map((s) => s / scale),
    [simulation, stage, scale],
  );
  const series = useMemo<CanvasSeries[]>(
    () =>
      simulation.shown.map((sums, index) => ({
        values: Float64Array.from({ length: n + 1 }, (_, k) => (sums[k] ?? 0) / scale),
        x0: 0,
        dx: 1 / n,
        color: index < 3 ? (SERIES_COLORS[index] ?? DATA_COLORS.primary) : DATA_COLORS.neutral,
        width: index < 3 ? 1.8 : 1,
        alpha: index < 3 ? 0.95 : 0.5,
        step: n <= 64,
      })),
    [simulation, n, scale],
  );

  const binWidth = (WINDOW[1] - WINDOW[0]) / BINS;
  const densities = binValues(scaled, { start: WINDOW[0], width: binWidth, count: BINS });
  const outside = scaled.filter((v) => v < WINDOW[0] || v > WINDOW[1]).length / scaled.length;
  const theoreticalVariance = n ** (1 - 2 * a);
  const observedVariance = variance(scaled);
  const skew = skewness(scaled);
  const curves = useMemo(
    () => [
      {
        f: (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI),
        color: DATA_COLORS.primary,
      },
    ],
    [],
  );

  const description =
    `${walks} caminatas con pasos de ley ${LAW_LABELS[law].toLowerCase()}, n = ${n}, divididas entre n^${formatNumber(a, 2)}. ` +
    `La varianza observada de S_n / n^a es ${formatNumber(observedVariance, 3)} y la teórica ${formatNumber(theoreticalVariance, 3)}; ` +
    `la asimetría observada es ${formatNumber(skew, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Número de pasos n', value: String(n) },
        { label: 'Divisor n^a', value: formatNumber(scale, 3) },
        { label: 'Varianza observada', value: formatNumber(observedVariance, 3) },
        {
          label: 'Varianza teórica n^(1-2a)',
          value: formatNumber(theoreticalVariance, 3),
          color: DATA_COLORS.primary,
        },
        { label: 'Asimetría observada', value: formatNumber(skew, 3) },
        { label: 'Fracción fuera de [-4, 4]', value: formatNumber(outside, 3) },
      ]}
      legend={[
        { label: 'Caminatas reescaladas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Histograma de Sₙ / nᵃ', color: DATA_COLORS.secondary },
        { label: 'Normal estándar', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`n = ${n}:\\quad \\operatorname{Var}\\!\\left(\\frac{S_{${n}}}{${n}^{${formatNumber(a, 2)}}}\\right) = ${n}^{1 - 2(${formatNumber(a, 2)})} = ${formatNumber(theoreticalVariance, 3)}`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Caminatas S⌊nt⌋ / nᵃ en [0, 1]</p>
          <LineCanvas
            series={series}
            xDomain={[0, 1]}
            yDomain={[-3.5, 3.5]}
            label={description}
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Distribución en t = 1</p>
          <DensityHistogram
            start={WINDOW[0]}
            width={binWidth}
            densities={densities}
            curves={curves}
            domain={WINDOW}
            label={`Histograma de S_n / n^a con n = ${n} contra la normal estándar.`}
            axisLabel="Sₙ / nᵃ"
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
