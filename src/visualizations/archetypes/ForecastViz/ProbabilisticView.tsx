import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const POINTS = 241;
const STAGES = ['Distribución predictiva', 'Media y mediana', 'Cantidad óptima'];

/**
 * A probabilistic forecast of tomorrow's demand (lognormal with the given
 * median and 90 % quantile) and the newsvendor decision: with a cost per
 * unit left over and per unit short, the quantity that minimizes the expected
 * cost is the quantile tau = c_short / (c_short + c_over).
 */
export function ProbabilisticView({
  title,
  median: median0,
  q90: q900,
  over: over0,
  short: short0,
}: {
  title: string;
  median: number;
  q90: number;
  over: number;
  short: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'sobra',
      label: 'Costo de cada unidad que sobra',
      min: 0.5,
      max: 20,
      step: 0.5,
      default: over0,
      symbol: 'c_s',
      unit: 'pesos',
      digits: 1,
    },
    {
      type: 'number',
      key: 'falta',
      label: 'Costo de cada unidad que falta',
      min: 0.5,
      max: 20,
      step: 0.5,
      default: short0,
      symbol: 'c_f',
      unit: 'pesos',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const cs = Number(parameters.values.sobra);
  const cf = Number(parameters.values.falta);
  const z = normal();
  const sigma = (Math.log(q900) - Math.log(median0)) / z.quantile(0.9);
  const mu = Math.log(median0);
  const tau = cf / (cf + cs);
  const quantile = (p: number) => Math.exp(mu + sigma * z.quantile(p));
  const optimum = quantile(tau);
  const mean = Math.exp(mu + (sigma * sigma) / 2);
  const pdf = (x: number) =>
    x <= 0
      ? 0
      : Math.exp(-0.5 * ((Math.log(x) - mu) / sigma) ** 2) / (x * sigma * Math.sqrt(2 * Math.PI));
  const lo = quantile(0.001);
  const hi = quantile(0.999);
  const xs = Array.from({ length: POINTS }, (_, i) => lo + ((hi - lo) * i) / (POINTS - 1));
  // Densities are drawn per 100 units so that the axis ticks stay short.
  const peak = 100 * Math.max(...xs.map(pdf));
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${cs}|${cf}`,
  });
  const g = (v: number, d = 1) => formatNumber(v, d);
  const tex = `\\tau = \\frac{c_f}{c_f + c_s} = \\frac{${g(cf)}}{${g(cf + cs)}} = ${g(tau, 3)},\\quad \\sigma = \\frac{\\log ${q900} - \\log ${median0}}{1.2816} = ${g(sigma, 3)},\\quad q_\\tau = ${g(optimum)}`;
  const description =
    `Demanda lognormal con mediana ${median0} y cuantil 0.9 de ${q900} (σ = ${g(sigma, 3)} en escala logarítmica, media ${g(mean)}). ` +
    `Con costos de ${g(cs)} por sobrante y ${g(cf)} por faltante, el cuantil óptimo es ${g(tau, 3)} y la cantidad óptima ${g(optimum)} unidades.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Media', value: g(mean), color: DATA_COLORS.tertiary },
        { label: 'Mediana', value: g(median0), color: DATA_COLORS.secondary },
        { label: 'Cuantil óptimo τ', value: g(tau, 3) },
        {
          label: 'Cantidad óptima',
          value: index >= 2 ? `${g(optimum)} unidades` : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Densidad predictiva', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Media', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Mediana', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Cantidad óptima', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Cuantiles de la demanda',
        columns: ['nivel', 'cuantil'],
        rows: [0.1, 0.25, 0.5, 0.75, 0.8, 0.9, 0.95].map((p) => [p, g(quantile(p))]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: xs.map((x) => ({ x, y: 100 * pdf(x) })),
            color: DATA_COLORS.primary,
            width: 2.4,
          },
        ]}
        xDomain={[lo, hi]}
        yDomain={[0, peak * 1.15]}
        xLabel="demanda de mañana (unidades)"
        yLabel="densidad × 100"
        aspect={0.45}
      >
        {({ x, y }) => (
          <g>
            {index >= 1 && (
              <>
                <line
                  x1={x(mean)}
                  x2={x(mean)}
                  y1={y(0)}
                  y2={y(peak)}
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                />
                <line
                  x1={x(median0)}
                  x2={x(median0)}
                  y1={y(0)}
                  y2={y(peak)}
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2}
                  strokeDasharray="2 3"
                />
              </>
            )}
            {index >= 2 && (
              <line
                x1={x(optimum)}
                x2={x(optimum)}
                y1={y(0)}
                y2={y(peak * 1.1)}
                stroke={DATA_COLORS.highlight}
                strokeWidth={3}
              />
            )}
          </g>
        )}
      </SeriesChart>
      <p className={styles.caption}>
        A la izquierda de la línea gruesa queda una fracción τ de la probabilidad de la demanda.
      </p>
    </VizFrame>
  );
}
