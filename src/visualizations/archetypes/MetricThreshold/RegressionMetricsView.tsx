import { useMemo } from 'react';
import { regressionMetrics } from '../../../lib/ml/metrics.ts';
import { huberLine } from '../../../lib/ml/regression.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { MetricThresholdConfig } from './schema.ts';

const N = 30;
const X_DOMAIN: [number, number] = [0, 10];
/** Fraction of the displacement added per playback step, and steps per second. */
const SWEEP_STEP = 0.05;
const SWEEP_STEPS_PER_SECOND = 6;
/** Huge delta turns the Huber fit into ordinary least squares. */
const LEAST_SQUARES_DELTA = 1e9;
const f3 = (x: number) => formatNumber(x, 3);

interface RegressionMetricsViewProps {
  config: MetricThresholdConfig;
  conceptId: string;
  title: string;
}

/**
 * Error metrics of a regression line on daily deliveries against hours of
 * operation. The residuals are drawn as segments. One point can be pulled
 * away as an outlier: MSE and RMSE react strongly, MAE less, and MAPE
 * depends on the size of the true values. The line can be fitted by
 * least squares or with the Huber loss, which resists the outlier.
 */
export function RegressionMetricsView({ config, conceptId, title }: RegressionMetricsViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'ajuste',
        label: 'Ajuste de la recta',
        options: [
          { value: 'minimos-cuadrados', label: 'mínimos cuadrados' },
          { value: 'huber', label: 'pérdida de Huber' },
        ],
        default: config.ajuste ?? 'minimos-cuadrados',
      },
      num('atipico', 'Desplazamiento del punto atípico', 'Δ', -40, 40, 1, initial.atipico ?? 0, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.5, 8, 0.5, initial.ruido ?? 2, 1),
      num('delta', 'Umbral de Huber', 'δ', 0.5, 10, 0.5, initial.delta ?? 2, 1),
    ],
    [config.ajuste, initial.atipico, initial.ruido, initial.delta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const fitKind = v.ajuste as 'minimos-cuadrados' | 'huber';
  const targetShift = Number(v.atipico);
  const sigma = Number(v.ruido);
  const delta = Number(v.delta);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  // The view opens with the outlier at its chosen displacement; a restart moves it there
  // gradually from 0, so the metrics and the fitted line can be watched reacting.
  const [progress, setProgress] = useResettableState(`${targetShift}|${seed.seed}|${sigma}`, () => 1);
  const shift = Math.round(targetShift * progress);
  const playback = usePlayback({
    step: () => setProgress((p) => Math.min(1, p + SWEEP_STEP)),
    reset: () => setProgress(() => 0),
    rate: SWEEP_STEPS_PER_SECOND,
    done: progress >= 1 || targetShift === 0,
    autoplay: false,
  });
  const base = useMemo(() => {
    const random = new Random(seed.seed);
    const x = Array.from({ length: N }, (_, i) => X_DOMAIN[0] + ((X_DOMAIN[1] - X_DOMAIN[0]) * (i + 0.5)) / N);
    return { x, y: x.map((xi) => 20 + 3 * xi + random.normal(0, sigma)) };
  }, [seed.seed, sigma]);
  // The outlier is the point at about two thirds of the range.
  const outlier = Math.floor((2 * N) / 3);
  const y = base.y.map((value, i) => (i === outlier ? value + shift : value));
  const line = huberLine(base.x, y, fitKind === 'huber' ? delta : LEAST_SQUARES_DELTA);
  const predict = (x: number) => line.intercept + line.slope * x;
  const yHat = base.x.map(predict);
  const m = regressionMetrics(y, yHat);
  const description =
    `Recta ${fitKind === 'huber' ? 'de Huber' : 'de mínimos cuadrados'}: ${formatNumber(line.intercept, 2)} + ${formatNumber(line.slope, 2)} x, con el punto atípico desplazado ${shift}. ` +
    `MAE ${f3(m.mae)}, MSE ${f3(m.mse)}, RMSE ${f3(m.rmse)}, R cuadrada ${f3(m.r2)} y MAPE ${formatNumber(m.mape, 2)} %.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v, disabled: fitKind === 'huber' ? [] : ['delta'] }}
      readouts={[
        { label: 'MAE', value: f3(m.mae), color: DATA_COLORS.primary },
        { label: 'MSE', value: f3(m.mse), color: DATA_COLORS.secondary },
        { label: 'RMSE', value: f3(m.rmse) },
        { label: 'R cuadrada', value: f3(m.r2) },
        { label: 'MAPE', value: `${formatNumber(m.mape, 2)} %` },
        { label: 'Pendiente ajustada (real: 3)', value: formatNumber(line.slope, 3) },
      ]}
      legend={[
        { label: 'Datos', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Punto atípico', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.text, shape: 'line' as const },
        { label: 'Residuos', color: DATA_COLORS.muted, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{MAE} = \\tfrac{1}{n}\\textstyle\\sum |y_i - \\hat y_i| = ${f3(m.mae)},\\quad \\text{RMSE} = \\sqrt{\\tfrac{1}{n}\\textstyle\\sum (y_i - \\hat y_i)^2} = ${f3(m.rmse)},\\quad R^2 = 1 - \\frac{SS_{\\text{res}}}{SS_{\\text{tot}}} = ${f3(m.r2)}`}
      />
      <FunctionPlot
        xDomain={X_DOMAIN}
        yDomain={[Math.min(0, ...y) - 2, Math.max(70, ...y) + 2]}
        xLabel="horas de operación"
        label={description}
        curves={[{ f: predict, color: DATA_COLORS.text, width: 2.5 }]}
      >
        {({ x: sx, y: sy }) => (
          <g aria-hidden="true">
            {base.x.map((xi, i) => (
              <g key={i}>
                <line x1={sx(xi)} x2={sx(xi)} y1={sy(y[i] ?? 0)} y2={sy(yHat[i] ?? 0)} stroke={DATA_COLORS.muted} strokeWidth={1.2} />
                <circle cx={sx(xi)} cy={sy(y[i] ?? 0)} r={i === outlier ? 6 : 4} fill={i === outlier ? DATA_COLORS.secondary : DATA_COLORS.primary} />
              </g>
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
