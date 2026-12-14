import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { crpsNormal, pinballLoss } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const POINTS = 201;
const STAGES = ['Pérdida pinball', 'Distribución pronosticada y observación', 'CRPS'];

/**
 * Scoring probabilistic forecasts. Left: the pinball loss of a quantile
 * forecast as a function of the forecast, for level tau and the observed
 * value. Right: the forecast CDF, the step of the observation and the
 * shaded squared gap between them, whose integral is the CRPS.
 */
export function PinballView({
  title,
  tau: tau0,
  quantileForecast: q0,
  mean: mean0,
  sd: sd0,
  observed: observed0,
}: {
  title: string;
  tau: number;
  quantileForecast: number;
  mean: number;
  sd: number;
  observed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'tau',
      label: 'Nivel del cuantil',
      min: 0.05,
      max: 0.95,
      step: 0.05,
      default: tau0,
      symbol: 'τ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'q',
      label: 'Cuantil pronosticado',
      min: 50,
      max: 200,
      step: 1,
      default: q0,
      symbol: 'q',
    },
    {
      type: 'number',
      key: 'mu',
      label: 'Media del pronóstico',
      min: 50,
      max: 200,
      step: 1,
      default: mean0,
      symbol: 'μ',
    },
    {
      type: 'number',
      key: 'sigma',
      label: 'Desviación del pronóstico',
      min: 1,
      max: 40,
      step: 1,
      default: sd0,
      symbol: 'σ',
    },
    {
      type: 'number',
      key: 'y',
      label: 'Valor observado',
      min: 50,
      max: 200,
      step: 1,
      default: observed0,
      symbol: 'y',
    },
  ];
  const parameters = useParameters(definitions);
  const tau = Number(parameters.values.tau);
  const q = Number(parameters.values.q);
  const mu = Number(parameters.values.mu);
  const sigma = Number(parameters.values.sigma);
  const y = Number(parameters.values.y);
  const loss = pinballLoss(y, q, tau);
  const crps = crpsNormal(y, mu, sigma);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${tau}|${q}|${mu}|${sigma}|${y}`,
  });
  const g = (v: number, d = 2) => formatNumber(v, d);
  const lo = Math.min(y, mu - 4 * sigma, q) - 10;
  const hi = Math.max(y, mu + 4 * sigma, q) + 10;
  const xs = Array.from({ length: POINTS }, (_, i) => lo + ((hi - lo) * i) / (POINTS - 1));
  const cdf = normal(mu, sigma);
  const u = (y - mu) / sigma;
  const tex =
    index === 0
      ? `L_{${g(tau)}}(${g(y, 0)}, ${g(q, 0)}) = ${y >= q ? `${g(tau)} \\times ${g(y - q, 0)}` : `${g(1 - tau)} \\times ${g(q - y, 0)}`} = ${g(loss)}`
      : `\\text{CRPS} = \\sigma\\left[u(2\\Phi(u) - 1) + 2\\varphi(u) - \\tfrac{1}{\\sqrt{\\pi}}\\right] = ${g(sigma, 0)}\\,[${g(u)}(${g(2 * cdf.cdf(y) - 1, 3)}) + ${g(2 * normal().pdf(u), 4)} - 0.5642] = ${g(crps)}`;
  const description =
    `Pérdida pinball del cuantil ${g(tau)} pronosticado en ${g(q, 0)} con observación ${g(y, 0)}: ${g(loss)}. ` +
    `CRPS del pronóstico normal con media ${g(mu, 0)} y desviación ${g(sigma, 0)}: ${g(crps)}.`;
  const lossCurve = xs.map((x) => ({ x, y: pinballLoss(y, x, tau) }));

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Pérdida pinball', value: g(loss), color: DATA_COLORS.primary },
        { label: 'Error absoluto |y - q|', value: g(Math.abs(y - q)) },
        {
          label: 'CRPS',
          value: index >= 2 ? g(crps) : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Pérdida pinball según el pronóstico', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Distribución acumulada pronosticada',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        { label: 'Escalera de la observación', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Diferencia cuadrada (CRPS)', color: DATA_COLORS.highlight, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pérdida pinball según el cuantil pronosticado',
        columns: ['pronóstico', 'pérdida'],
        rows: xs.filter((_, i) => i % 20 === 0).map((x) => [g(x, 0), g(pinballLoss(y, x, tau))]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Pérdida pinball para τ = {g(tau)}</p>
          <SeriesChart
            label="Pérdida pinball"
            series={[{ points: lossCurve, color: DATA_COLORS.primary, width: 2.4 }]}
            xDomain={[lo, hi]}
            yDomain={[0, Math.max(...lossCurve.map((p) => p.y)) * 1.1]}
            xLabel="cuantil pronosticado"
            yLabel="pérdida"
            aspect={0.75}
          >
            {({ x, y: ys }) => (
              <circle cx={x(q)} cy={ys(loss)} r={6} fill={DATA_COLORS.highlight} />
            )}
          </SeriesChart>
        </div>
        <div>
          <p className={styles.panelTitle}>Distribución acumulada y observación</p>
          <SeriesChart
            label="Distribución acumulada del pronóstico y escalera de la observación"
            series={
              index >= 1
                ? [
                    {
                      points: xs.map((x) => ({ x, y: cdf.cdf(x) })),
                      color: DATA_COLORS.secondary,
                      width: 2.2,
                    },
                    {
                      points: [
                        { x: lo, y: 0 },
                        { x: y, y: 0 },
                        { x: y, y: 1 },
                        { x: hi, y: 1 },
                      ],
                      color: DATA_COLORS.text,
                      width: 1.8,
                    },
                  ]
                : []
            }
            xDomain={[lo, hi]}
            yDomain={[0, 1]}
            xLabel="valor"
            yLabel="probabilidad acumulada"
            aspect={0.75}
          >
            {({ x, y: ys }) =>
              index >= 2 ? (
                <path
                  d={`${xs.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(v)},${ys(cdf.cdf(v))}`).join(' ')} ${[
                    ...xs,
                  ]
                    .reverse()
                    .map((v) => `L${x(v)},${ys(v >= y ? 1 : 0)}`)
                    .join(' ')} Z`}
                  fill={DATA_COLORS.highlight}
                  opacity={0.35}
                />
              ) : null
            }
          </SeriesChart>
        </div>
      </div>
    </VizFrame>
  );
}
