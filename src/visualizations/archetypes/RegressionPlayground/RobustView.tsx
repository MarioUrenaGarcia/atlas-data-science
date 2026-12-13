import { useCallback, useMemo } from 'react';
import { studentT } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { robustStandardErrors, type RobustType } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { SPREAD_TRUE_SLOPE, spreadData, type SpreadShape } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const MAX_SAMPLES = 2000;
const SAMPLES_PER_SECOND = 8;
const INITIAL_SAMPLES = 200;
const QUICK = 500;
const SHOWN = 40;
const LEVEL = 0.95;
const BASE_SD = 1;
const ROBUST: RobustType = 'HC3';
const f3 = (x: number) => formatNumber(x, 3);
const pct = (x: number) => `${formatNumber(100 * x, 1)} %`;

interface Interval {
  slope: number;
  classical: number;
  robust: number;
}

interface RobustViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Coverage of 95 % intervals for the slope under heteroscedasticity. Each
 * sample gives the least squares slope with two standard errors: the
 * classical one, which assumes a common error variance, and the HC3
 * sandwich. The chart draws both intervals for the latest samples and the
 * readouts accumulate how often each one contains the true slope.
 */
export function RobustView({ config, conceptId, title }: RobustViewProps) {
  const initial = config.valores ?? {};
  const shape: SpreadShape = config.forma ?? 'en-u';
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('intensidad', 'Intensidad del cambio de dispersión', 'γ', 0, 1, 0.05, initial.intensidad ?? 1, 2),
      num('n', 'Observaciones por muestra', 'n', 15, 300, 1, initial.n ?? 50, 0),
    ],
    [initial.intensidad, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const strength = Number(v.intensidad);
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const quantile = studentT(n - 2).quantile(1 - (1 - LEVEL) / 2);
  const draw = useCallback(
    (random: Random): Interval => {
      const data = spreadData(random, n, shape, strength, BASE_SD);
      const x = designMatrix([data.map((p) => p.x)]);
      const fit = ols(x, data.map((p) => p.y));
      if (!fit) return { slope: NaN, classical: NaN, robust: NaN };
      return { slope: fit.coefficients[1] ?? NaN, classical: fit.standardErrors[1] ?? NaN, robust: robustStandardErrors(x, fit, ROBUST)[1] ?? NaN };
    },
    [n, shape, strength],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${n}|${shape}|${strength}`, draw, { max: MAX_SAMPLES, rate: SAMPLES_PER_SECOND, initial: INITIAL_SAMPLES });
  const covers = (s: Interval, se: number) => Math.abs(s.slope - SPREAD_TRUE_SLOPE) <= quantile * se;
  const classicalCoverage = samples.filter((s) => covers(s, s.classical)).length / Math.max(1, samples.length);
  const robustCoverage = samples.filter((s) => covers(s, s.robust)).length / Math.max(1, samples.length);
  const sd = (() => {
    const m = samples.reduce((acc, s) => acc + s.slope, 0) / Math.max(1, samples.length);
    return Math.sqrt(samples.reduce((acc, s) => acc + (s.slope - m) ** 2, 0) / Math.max(1, samples.length - 1));
  })();
  const meanOf = (key: 'classical' | 'robust') => samples.reduce((acc, s) => acc + s[key], 0) / Math.max(1, samples.length);
  const shown = samples.slice(-SHOWN);
  const half = Math.max(0.2, ...shown.map((s) => quantile * Math.max(s.classical, s.robust) + Math.abs(s.slope - SPREAD_TRUE_SLOPE))) * 1.05;
  const description =
    `${samples.length} muestras de ${n} observaciones. Desviación real de la pendiente entre muestras ${f3(sd)}; ` +
    `error estándar clásico promedio ${f3(meanOf('classical'))} y robusto promedio ${f3(meanOf('robust'))}. ` +
    `Cobertura de los intervalos de 95 %: clásicos ${pct(classicalCoverage)}, robustos ${pct(robustCoverage)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: 'Desviación real de la pendiente', value: f3(sd) },
        { label: 'Error estándar clásico promedio', value: f3(meanOf('classical')), color: DATA_COLORS.secondary },
        { label: 'Error estándar robusto (HC3) promedio', value: f3(meanOf('robust')), color: DATA_COLORS.tertiary },
        { label: 'Cobertura clásica', value: pct(classicalCoverage), color: DATA_COLORS.secondary },
        { label: 'Cobertura robusta', value: pct(robustCoverage), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Intervalo clásico', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Intervalo robusto', color: DATA_COLORS.tertiary, shape: 'line' as const },
        { label: 'No contiene la pendiente verdadera', color: DATA_COLORS.negative, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\widehat{\\operatorname{Var}}_{\\text{HC}}(\\hat{\\boldsymbol\\beta}) = (\\mathbf{X}^\\top\\mathbf{X})^{-1}\\Big(\\sum_i \\tfrac{e_i^2}{(1 - h_i)^2}\\,\\mathbf{x}_i\\mathbf{x}_i^\\top\\Big)(\\mathbf{X}^\\top\\mathbf{X})^{-1}`}
      />
      <FunctionPlot
        xDomain={[0, SHOWN + 1]}
        yDomain={[SPREAD_TRUE_SLOPE - half, SPREAD_TRUE_SLOPE + half]}
        aspect={0.55}
        xLabel="muestra (las más recientes)"
        label={description}
        curves={[{ f: () => SPREAD_TRUE_SLOPE, color: DATA_COLORS.text, width: 1.2, dashed: true }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text="pendiente" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {shown.map((s, i) => {
              const position = SHOWN - shown.length + i + 1;
              return (
                <g key={samples.length - shown.length + i}>
                  {(['classical', 'robust'] as const).map((key, k) => {
                    const se = s[key];
                    const color = covers(s, se) ? (key === 'classical' ? DATA_COLORS.secondary : DATA_COLORS.tertiary) : DATA_COLORS.negative;
                    const cx = x(position + (k === 0 ? -0.2 : 0.2));
                    return <line key={key} x1={cx} x2={cx} y1={y(s.slope - quantile * se)} y2={y(s.slope + quantile * se)} stroke={color} strokeWidth={2} />;
                  })}
                  <circle cx={x(position)} cy={y(s.slope)} r={2} fill={DATA_COLORS.text} />
                </g>
              );
            })}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
