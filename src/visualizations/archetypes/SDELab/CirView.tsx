import { useMemo } from 'react';
import { gamma } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import {
  cirEulerStep,
  cirExactStep,
  cirMean,
  cirStationary,
  cirVariance,
  fellerHolds,
  type CirParameters,
} from '../../../lib/stochastic/sde.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import type { ModeConfig } from './schema.ts';
import styles from './SDELab.module.css';

const STEPS = 200;
const FRAMES = 100;
const FRAMES_PER_SECOND = 10;
const DRAWN = 25;

interface CirViewProps {
  config: ModeConfig<'cir'>;
  title: string;
  seed: number;
}

/**
 * The Cox-Ingersoll-Ross process dX = kappa (theta - X) dt + sigma sqrt(X) dW,
 * simulated exactly (noncentral chi-square transitions) and with a plain
 * Euler scheme driven by its own noise. The exact paths never go below zero;
 * the Euler paths can, and the share that does grows when the Feller
 * condition 2 kappa theta >= sigma^2 fails. The histogram at the current time
 * approaches the stationary Gamma law.
 */
export function CirView({ config, title, seed: initialSeed }: CirViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'kappa',
        label: 'Velocidad de reversión',
        symbol: 'κ',
        min: 0.1,
        max: 5,
        step: 0.1,
        digits: 1,
        default: config.kappa ?? 1,
      },
      {
        type: 'number',
        key: 'theta',
        label: 'Nivel de largo plazo',
        symbol: 'θ',
        min: 0.01,
        max: 0.2,
        step: 0.005,
        digits: 3,
        default: config.theta ?? 0.05,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Volatilidad',
        symbol: 'σ',
        min: 0.01,
        max: 0.6,
        step: 0.01,
        digits: 2,
        default: config.sigma ?? 0.2,
      },
    ],
    [config.kappa, config.theta, config.sigma],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const p: CirParameters = {
    kappa: Number(values.kappa),
    theta: Number(values.theta),
    sigma: Number(values.sigma),
  };
  const { kappa, theta, sigma } = p;
  const x0 = config.inicial ?? 0.03;
  const horizon = config.horizonte ?? 10;
  const count = config.trayectorias ?? 500;
  const seed = useSeed(initialSeed);
  const dt = horizon / STEPS;

  const run = useMemo(() => {
    const random = new Random(seed.seed);
    const params = { kappa, theta, sigma };
    const exact: Float64Array[] = [];
    const euler: Float64Array[] = [];
    for (let i = 0; i < count; i += 1) {
      const a = new Float64Array(STEPS + 1);
      const b = new Float64Array(STEPS + 1);
      a[0] = x0;
      b[0] = x0;
      for (let k = 0; k < STEPS; k += 1) {
        a[k + 1] = cirExactStep(a[k] ?? 0, params, dt, random);
        b[k + 1] = cirEulerStep(b[k] ?? 0, params, dt, Math.sqrt(dt) * random.normal());
      }
      exact.push(a);
      euler.push(b);
    }
    return { exact, euler };
  }, [seed.seed, kappa, theta, sigma, x0, dt, count]);
  const { exact, euler } = run;

  const { index, playback } = useStepTimeline({
    count: FRAMES,
    rate: FRAMES_PER_SECOND,
    resetKey: `${seed.seed}|${kappa}|${theta}|${sigma}|${x0}|${horizon}|${count}`,
  });
  const step = Math.round((STEPS * index) / FRAMES);
  const t = step * dt;
  const exactSlice = exact.map((path) => path[step] ?? 0);
  const eulerNegative = euler.filter((path) => {
    for (let k = 0; k <= step; k += 1) if ((path[k] ?? 0) < 0) return true;
    return false;
  }).length;
  const feller = fellerHolds(p);
  const stationary = cirStationary(p);
  const law = gamma(stationary.shape, stationary.rate);
  const exactMean = cirMean(x0, p, t);
  const exactVariance = cirVariance(x0, p, t);
  const f = (v: number, d = 4) => formatNumber(v, d);

  let high = 0;
  let low = 0;
  for (const path of [...exact.slice(0, DRAWN), ...euler.slice(0, DRAWN)]) {
    for (const v of path) {
      high = Math.max(high, v);
      low = Math.min(low, v);
    }
  }
  const yDomain: [number, number] = [Math.min(0, low) * 1.1, high * 1.1 + 1e-6];
  const drawn = (paths: Float64Array[], color: string): CanvasSeries[] =>
    paths.slice(0, DRAWN).map((path) => ({
      values: path,
      x0: 0,
      dx: dt,
      count: step + 1,
      color,
      width: 1,
      alpha: 0.6,
    }));
  const histogramTop = Math.max(...exactSlice, theta * 4);
  const bins = makeBins(0, histogramTop, null);

  const header = `dX_t = ${f(kappa, 1)}\\,(${f(theta, 3)} - X_t)\\, dt + ${f(sigma, 2)}\\sqrt{X_t}\\, dW_t, \\qquad 2\\kappa\\theta = ${f(2 * kappa * theta)} ${feller ? '\\ge' : '<'} \\sigma^2 = ${f(sigma * sigma)}`;
  const description =
    `Proceso CIR con κ = ${f(kappa, 1)}, θ = ${f(theta, 3)}, σ = ${f(sigma, 2)} desde X₀ = ${f(x0, 3)}. La condición de Feller ${feller ? 'se cumple' : 'no se cumple'}. ` +
    `En t = ${f(t, 2)} la media exacta es ${f(exactMean)} y la simulada ${f(mean(exactSlice))}; ` +
    `${eulerNegative} de ${count} trayectorias de Euler ya tomaron valores negativos.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: f(t, 2) },
        { label: 'Condición de Feller 2κθ ≥ σ²', value: feller ? 'se cumple' : 'no se cumple' },
        { label: 'Media exacta E[Xₜ]', value: f(exactMean), color: DATA_COLORS.secondary },
        {
          label: 'Media simulada (exacta)',
          value: f(mean(exactSlice)),
          color: DATA_COLORS.primary,
        },
        { label: 'Desviación exacta', value: f(Math.sqrt(exactVariance)) },
        {
          label: 'Trayectorias de Euler con valores negativos',
          value: `${eulerNegative} de ${count}`,
          color: DATA_COLORS.negative,
        },
        {
          label: 'Ley estacionaria Gamma (forma, tasa)',
          value: `${f(stationary.shape, 2)}, ${f(stationary.rate, 1)}`,
        },
      ]}
      legend={[
        { label: 'Simulación exacta', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Esquema de Euler', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Densidad Gamma estacionaria', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Simulación exacta</p>
          <LineCanvas
            series={drawn(exact, DATA_COLORS.primary)}
            xDomain={[0, horizon]}
            yDomain={yDomain}
            hRules={[
              { value: theta, color: DATA_COLORS.secondary, dashed: true, label: 'θ' },
              { value: 0, color: DATA_COLORS.muted },
            ]}
            label={`Trayectorias exactas del proceso CIR hasta t = ${f(t, 2)}; nunca bajan de cero.`}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Esquema de Euler sin corrección</p>
          <LineCanvas
            series={drawn(euler, DATA_COLORS.negative)}
            xDomain={[0, horizon]}
            yDomain={yDomain}
            hRules={[
              { value: theta, color: DATA_COLORS.secondary, dashed: true, label: 'θ' },
              { value: 0, color: DATA_COLORS.muted },
            ]}
            label={`Trayectorias de Euler: ${eulerNegative} de ${count} ya tomaron valores negativos.`}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>
        Distribución exacta en t = {f(t, 2)} contra la ley estacionaria
      </p>
      <DensityHistogram
        start={bins.start}
        width={bins.width}
        densities={binValues(exactSlice, bins)}
        curves={[{ f: (x: number) => law.pdf(x), color: DATA_COLORS.secondary }]}
        domain={[0, histogramTop]}
        label={`Histograma de las ${count} trayectorias exactas en t = ${f(t, 2)} contra la densidad Gamma estacionaria.`}
        axisLabel="valor de X"
        aspect={0.3}
        minHeight={180}
      />
    </VizFrame>
  );
}
