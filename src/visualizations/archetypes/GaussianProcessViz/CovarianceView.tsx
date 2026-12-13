import { useMemo, useState } from 'react';
import {
  gram,
  kernel,
  linspace,
  sampleFunctions,
  type KernelId,
} from '../../../lib/ml/gaussianProcess.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './GaussianProcessViz.module.css';

const X_RANGE: [number, number] = [-5, 5];
const GRID = 120;
const SAMPLES = 3;
const STEPS_PER_SECOND = 0.6;
/** Length scales visited by the animation; for the linear kernel they act as the slope variance. */
const SCALES = [0.3, 0.5, 1, 2, 4];
const PERIOD = 2;
const SAMPLE_COLORS = [DATA_COLORS.primary, DATA_COLORS.secondary, DATA_COLORS.tertiary];

const TEX: Readonly<Record<KernelId, (l: string) => string>> = {
  rbf: (l) => `k(x, x') = \\exp\\!\\Big(-\\frac{(x - x')^2}{2 \\cdot ${l}^2}\\Big)`,
  matern32: (l) =>
    `k(x, x') = \\Big(1 + \\frac{\\sqrt{3}\\,r}{${l}}\\Big)e^{-\\sqrt{3}\\,r/${l}},\\ r = |x - x'|`,
  matern52: (l) =>
    `k(x, x') = \\Big(1 + \\frac{\\sqrt{5}\\,r}{${l}} + \\frac{5r^2}{3 \\cdot ${l}^2}\\Big)e^{-\\sqrt{5}\\,r/${l}}`,
  periodica: (l) =>
    `k(x, x') = \\exp\\!\\Big(-\\frac{2\\sin^2(\\pi |x - x'| / ${PERIOD})}{${l}^2}\\Big)`,
  lineal: (l) => `k(x, x') = ${l}\\,x\\,x'`,
  racional: (l) => `k(x, x') = \\Big(1 + \\frac{(x - x')^2}{2 \\cdot ${l}^2}\\Big)^{-1}`,
};

interface CovarianceViewProps {
  title: string;
  kernelId: KernelId;
  seed: number;
}

/**
 * A covariance function decides what the functions of a GP look like. Left:
 * the covariance k(r, x) between the value at a reference point r and the value
 * at x, with r = 0, or r = 1 for the linear kernel, whose covariance with 0 vanishes. Right:
 * functions drawn from the prior. The animation stretches the length scale;
 * longer scales give slower, smoother functions.
 */
export function CovarianceView({ title, kernelId, seed: initialSeed }: CovarianceViewProps) {
  const seed = useSeed(initialSeed);
  const [step, setStep] = useState(0);
  const last = SCALES.length - 1;
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(last, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= last,
  });
  const l = SCALES[step] ?? 1;
  const linear = kernelId === 'lineal';
  const ref = linear ? 1 : 0;
  const k = useMemo(
    () =>
      kernel(
        kernelId,
        linear
          ? { lengthScale: 1, variance: l / 4 }
          : { lengthScale: l, variance: 1, period: PERIOD, alpha: 1 },
      ),
    [kernelId, l, linear],
  );
  const grid = useMemo(() => linspace(X_RANGE[0], X_RANGE[1], GRID), []);
  const samples = useMemo(
    () =>
      sampleFunctions(
        new Random(seed.seed),
        grid.map(() => 0),
        gram(k, grid, grid),
        SAMPLES,
      ),
    [k, grid, seed.seed],
  );
  const shownValue = linear ? formatNumber(l / 4, 3) : formatNumber(l, 2);
  const description =
    `${linear ? 'Varianza de la pendiente' : 'Escala de longitud'} ${shownValue}: ` +
    `la covarianza entre f(${ref}) y f(${ref + 1}) es ${formatNumber(k(ref, ref + 1), 3)} y entre f(${ref}) y f(${ref + 3}) es ${formatNumber(k(ref, ref + 3), 3)}.`;
  const yLimit = linear ? 4 : 3;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: linear ? 'Varianza de la pendiente' : 'Escala de longitud l', value: shownValue },
        {
          label: `k(${ref}, ${ref + 1})`,
          value: formatNumber(k(ref, ref + 1), 3),
          color: DATA_COLORS.highlight,
        },
        { label: `k(${ref}, ${ref + 3})`, value: formatNumber(k(ref, ref + 3), 3) },
      ]}
      legend={[
        { label: `Covarianza k(${ref}, x)`, color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Funciones muestreadas del prior', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={TEX[kernelId](shownValue)} />
      <div className={styles.pair}>
        <FunctionPlot
          xDomain={X_RANGE}
          yDomain={linear ? [-5, 5] : [-0.1, 1.1]}
          label={`Covarianza con el punto ${ref}. ${description}`}
          curves={[{ f: (x) => k(ref, x), color: DATA_COLORS.highlight, width: 3 }]}
        />
        <FunctionPlot
          xDomain={X_RANGE}
          yDomain={[-yLimit, yLimit]}
          label={`Funciones del prior. ${description}`}
          curves={[]}
        >
          {({ x, y }) => (
            <g aria-hidden="true" fill="none">
              {samples.map((s, i) => (
                <polyline
                  key={i}
                  points={grid
                    .map(
                      (g, j) =>
                        `${x(g)},${y(Math.max(-yLimit - 1, Math.min(yLimit + 1, s[j] ?? 0)))}`,
                    )
                    .join(' ')}
                  stroke={SAMPLE_COLORS[i % SAMPLE_COLORS.length]}
                  strokeWidth={2}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
