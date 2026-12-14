import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { logLogSlope } from '../../../lib/stochastic/brownian.ts';
import {
  brownianIncrements,
  coarsen,
  gbmErrorStudy,
  gbmExact,
  gbmSde,
  integrate,
  type Scheme,
} from '../../../lib/stochastic/sde.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { LineCanvas } from '../../shared/LineCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import type { ModeConfig } from './schema.ts';
import styles from './SDELab.module.css';

const S0 = 1;
const HORIZON = 1;
/** Grids of 2^level steps, from coarse to fine. */
const LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const FINEST = Math.max(...LEVELS);
const LEVELS_PER_SECOND = 1;

const SCHEME_LABELS: Record<Scheme, string> = {
  'euler-maruyama': 'Euler-Maruyama',
  milstein: 'Milstein',
};

interface SchemesViewProps {
  config: ModeConfig<'esquemas'>;
  title: string;
  seed: number;
}

/**
 * Euler-Maruyama and Milstein on geometric Brownian motion, whose exact
 * solution driven by the same noise is known. The path panel compares both
 * schemes with the exact path on a grid that is refined step by step; the
 * error panel shows, on log-log axes, the strong error (mean distance at T)
 * with slopes near 1/2 for Euler-Maruyama and 1 for Milstein, and the weak
 * error (error of the mean) with slope near 1 for both.
 */
export function SchemesView({ config, title, seed: initialSeed }: SchemesViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'esquema',
        label: 'Esquema destacado',
        options: (['euler-maruyama', 'milstein'] as const).map((value) => ({
          value,
          label: SCHEME_LABELS[value],
        })),
        default: config.esquema ?? 'euler-maruyama',
      },
      {
        type: 'number',
        key: 'mu',
        label: 'Deriva',
        symbol: 'μ',
        min: -1,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.mu ?? 1,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Volatilidad',
        symbol: 'σ',
        min: 0.1,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.sigma ?? 1,
      },
    ],
    [config.esquema, config.mu, config.sigma],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const scheme = values.esquema as Scheme;
  const mu = Number(values.mu);
  const sigma = Number(values.sigma);
  const paths = config.trayectorias ?? 500;
  const seed = useSeed(initialSeed);

  const study = useMemo(() => {
    const euler = gbmErrorStudy(
      'euler-maruyama',
      mu,
      sigma,
      S0,
      HORIZON,
      LEVELS,
      paths,
      new Random(seed.seed),
    );
    const milstein = gbmErrorStudy(
      'milstein',
      mu,
      sigma,
      S0,
      HORIZON,
      LEVELS,
      paths,
      new Random(seed.seed),
    );
    return { euler, milstein };
  }, [mu, sigma, paths, seed.seed]);
  const sample = useMemo(() => {
    const fineSteps = 2 ** FINEST;
    const dt = HORIZON / fineSteps;
    const increments = brownianIncrements(fineSteps, dt, new Random(seed.seed + 1));
    const exact = new Float64Array(fineSteps + 1);
    let w = 0;
    exact[0] = S0;
    increments.forEach((d, i) => {
      w += d;
      exact[i + 1] = gbmExact(S0, mu, sigma, (i + 1) * dt, w);
    });
    return { increments, exact };
  }, [mu, sigma, seed.seed]);

  const { index, playback } = useStepTimeline({
    count: LEVELS.length - 1,
    labels: LEVELS.map((level) => `Δt = 1/${2 ** level}`),
    rate: LEVELS_PER_SECOND,
    resetKey: `${seed.seed}|${mu}|${sigma}|${paths}`,
  });
  const level = LEVELS[index] ?? LEVELS[0] ?? 2;
  const steps = 2 ** level;
  const dt = HORIZON / steps;
  const coarse = coarsen(sample.increments, 2 ** (FINEST - level));
  const sde = gbmSde(mu, sigma);
  const eulerPath = integrate(sde, S0, coarse, dt, 'euler-maruyama');
  const milsteinPath = integrate(sde, S0, coarse, dt, 'milstein');
  const exactT = sample.exact[2 ** FINEST] ?? 0;
  const eulerStrong = study.euler[index]?.strong ?? 0;
  const milsteinStrong = study.milstein[index]?.strong ?? 0;
  const shownEuler = study.euler.slice(0, index + 1);
  const shownMilstein = study.milstein.slice(0, index + 1);
  const slope = (points: { dt: number; strong: number }[]) =>
    logLogSlope(points.map((p) => ({ x: p.dt, y: p.strong })));
  const eulerSlope = slope(study.euler);
  const milsteinSlope = slope(study.milstein);
  const eulerWeakSlope = logLogSlope(study.euler.map((p) => ({ x: p.dt, y: p.weak })));
  const f = (v: number, d = 3) => formatNumber(v, d);

  let low = Infinity;
  let high = -Infinity;
  for (const series of [sample.exact, eulerPath, milsteinPath]) {
    for (const v of series) {
      if (!Number.isFinite(v)) continue;
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  const pad = (high - low) * 0.08 + 1e-6;
  const allStrong = [...study.euler, ...study.milstein]
    .flatMap((p) => [p.strong, p.weak])
    .filter((v) => v > 0);
  const highlightEuler = scheme === 'euler-maruyama';

  const header = highlightEuler
    ? `X_{k+1} = X_k + \\mu X_k\\, \\Delta t + \\sigma X_k\\, \\Delta W_k, \\qquad \\Delta t = 1/${steps}: \\ \\mathbb{E}|X_T - X_T^{\\Delta t}| = ${f(eulerStrong, 4)}`
    : `X_{k+1} = X_k + \\mu X_k\\, \\Delta t + \\sigma X_k\\, \\Delta W_k + \\tfrac{1}{2}\\sigma^2 X_k \\big((\\Delta W_k)^2 - \\Delta t\\big), \\quad \\mathbb{E}|X_T - X_T^{\\Delta t}| = ${f(milsteinStrong, 4)}`;
  const description =
    `Browniano geométrico con μ = ${f(mu, 1)} y σ = ${f(sigma, 1)} en [0, 1] con Δt = 1/${steps}. ` +
    `Error fuerte medio en T: Euler-Maruyama ${f(eulerStrong, 4)}, Milstein ${f(milsteinStrong, 4)}. ` +
    `Pendientes en escala logarítmica: ${f(eulerSlope, 2)} para Euler-Maruyama y ${f(milsteinSlope, 2)} para Milstein.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Paso de tiempo Δt', value: `1/${steps}` },
        {
          label: 'Valor exacto X_T de la trayectoria',
          value: f(exactT, 4),
          color: DATA_COLORS.text,
        },
        {
          label: 'Euler-Maruyama en T',
          value: f(eulerPath[steps] ?? 0, 4),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Milstein en T',
          value: f(milsteinPath[steps] ?? 0, 4),
          color: DATA_COLORS.primary,
        },
        { label: 'Error fuerte de Euler-Maruyama', value: f(eulerStrong, 4) },
        { label: 'Error fuerte de Milstein', value: f(milsteinStrong, 4) },
        {
          label: 'Orden fuerte estimado (Euler / Milstein)',
          value: `${f(eulerSlope, 2)} / ${f(milsteinSlope, 2)}`,
        },
        { label: 'Orden débil estimado de Euler', value: f(eulerWeakSlope, 2) },
      ]}
      legend={[
        { label: 'Solución exacta con el mismo ruido', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Euler-Maruyama', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Milstein', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Error débil (Euler)', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Una trayectoria con Δt = 1/{steps}</p>
          <LineCanvas
            series={[
              {
                values: sample.exact,
                x0: 0,
                dx: HORIZON / 2 ** FINEST,
                color: DATA_COLORS.text,
                width: 1.2,
              },
              {
                values: eulerPath,
                x0: 0,
                dx: dt,
                color: DATA_COLORS.secondary,
                width: highlightEuler ? 2.4 : 1.4,
                alpha: highlightEuler ? 1 : 0.6,
              },
              {
                values: milsteinPath,
                x0: 0,
                dx: dt,
                color: DATA_COLORS.primary,
                width: highlightEuler ? 1.4 : 2.4,
                alpha: highlightEuler ? 0.6 : 1,
              },
            ]}
            xDomain={[0, HORIZON]}
            yDomain={[Math.max(0, low - pad), high + pad]}
            label={description}
            xLabel="tiempo t"
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Errores contra Δt (escala logarítmica)</p>
          <SeriesChart
            series={[
              {
                points: shownEuler.map((p) => ({ x: p.dt, y: Math.max(p.strong, 1e-8) })),
                color: DATA_COLORS.secondary,
                width: highlightEuler ? 2.4 : 1.4,
                dots: true,
              },
              {
                points: shownMilstein.map((p) => ({ x: p.dt, y: Math.max(p.strong, 1e-8) })),
                color: DATA_COLORS.primary,
                width: highlightEuler ? 1.4 : 2.4,
                dots: true,
              },
              {
                points: shownEuler.map((p) => ({ x: p.dt, y: Math.max(p.weak, 1e-8) })),
                color: DATA_COLORS.highlight,
                width: 1.2,
                dashed: true,
              },
            ]}
            xDomain={[HORIZON / 2 ** FINEST, HORIZON / 2 ** (LEVELS[0] ?? 2)]}
            yDomain={[Math.min(...allStrong) / 2, Math.max(...allStrong) * 2]}
            logX
            logY
            xLabel="Δt"
            label={`Error fuerte de Euler-Maruyama y de Milstein, y error débil de Euler, contra el paso de tiempo.`}
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
