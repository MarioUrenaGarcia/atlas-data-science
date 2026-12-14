import { normal, studentT } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  normalExpectedShortfall,
  normalVar,
  studentTExpectedShortfall,
  studentTVar,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';

const STAGES = ['Distribución de la pérdida', 'Valor en riesgo', 'Cola y déficit esperado'];
const POINTS = 241;

export type LossDistribution = 'normal' | 't3' | 't5';

/**
 * Loss density (normal or Student t scaled to the same standard deviation)
 * with the VaR, the shaded tail beyond it and the expected shortfall as the
 * mean of that tail, revealed in three steps.
 */
export function ShortfallView({
  title,
  distribution: distribution0,
  level: level0,
  volatility: volatility0,
}: {
  title: string;
  distribution: LossDistribution;
  level: number;
  volatility: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'dist',
      label: 'Distribución de la pérdida',
      options: [
        { value: 'normal', label: 'normal' },
        { value: 't5', label: 't de Student con 5 g. l.' },
        { value: 't3', label: 't de Student con 3 g. l.' },
      ],
      default: distribution0,
    },
    {
      type: 'number',
      key: 'nivel',
      label: 'Nivel',
      min: 0.9,
      max: 0.995,
      step: 0.005,
      default: level0,
      symbol: 'α',
      digits: 3,
    },
    {
      type: 'number',
      key: 'vol',
      label: 'Desviación estándar de la pérdida',
      min: 0.5,
      max: 5,
      step: 0.1,
      default: volatility0,
      symbol: 'σ',
      unit: '%',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const dist = parameters.values.dist as LossDistribution;
  const level = Number(parameters.values.nivel);
  const sigma = Number(parameters.values.vol);
  const nu = dist === 't3' ? 3 : dist === 't5' ? 5 : 0;
  const scale = nu ? sigma * Math.sqrt((nu - 2) / nu) : sigma;
  const pdf = (x: number) => (nu ? studentT(nu).pdf(x / scale) / scale : normal(0, sigma).pdf(x));
  const varLevel = nu ? studentTVar(sigma, nu, level) : normalVar(0, sigma, level);
  const es = nu
    ? studentTExpectedShortfall(sigma, nu, level)
    : normalExpectedShortfall(0, sigma, level);
  const var99 = nu ? studentTVar(sigma, nu, 0.99) : normalVar(0, sigma, 0.99);
  const esNormal = normalExpectedShortfall(0, sigma, level);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${dist}|${level}|${sigma}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const lo = -5 * sigma;
  const hi = 7 * sigma;
  const xs = Array.from({ length: POINTS }, (_, i) => lo + ((hi - lo) * i) / (POINTS - 1));
  const curve = xs.map((x) => ({ x, y: pdf(x) }));
  const peak = Math.max(...curve.map((p) => p.y));
  const name = nu ? `t de Student con ${nu} grados de libertad` : 'normal';
  const zq = normal().quantile(level);
  const tex =
    index === 0
      ? `L \\sim \\text{${nu ? `t con ${nu} g. l.` : 'normal'}},\\quad \\sigma = ${g(sigma, 1)}\\,\\%`
      : index === 1
        ? `\\mathrm{VaR}_{${level}} = ${g(varLevel)}\\,\\%`
        : nu
          ? `\\mathrm{ES}_{${level}} = \\mathbb{E}[L \\mid L \\ge \\mathrm{VaR}] = ${g(es)}\\,\\%`
          : `\\mathrm{ES}_{${level}} = ${g(sigma, 1)} \\times \\frac{\\varphi(${g(zq)})}{${g(1 - level)}} = ${g(es)}\\,\\%`;
  const description =
    `Pérdida ${name} con desviación ${g(sigma, 1)} %. Al nivel ${level}: VaR ${g(varLevel)} % y déficit esperado ${g(es)} %; ` +
    `con la normal el déficit sería ${g(esNormal)} %. VaR al 99 %: ${g(var99)} %.`;
  const tail = curve.filter((p) => p.x >= varLevel);

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        {
          label: `VaR al ${g(level * 100, 1)} %`,
          value: index >= 1 ? `${g(varLevel)} %` : 'en el paso 2',
          color: DATA_COLORS.negative,
        },
        {
          label: `Déficit esperado al ${g(level * 100, 1)} %`,
          value: index >= 2 ? `${g(es)} %` : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Déficit esperado con la normal', value: `${g(esNormal)} %` },
        { label: 'VaR al 99 %', value: `${g(var99)} %` },
      ]}
      legend={[
        { label: 'Densidad de la pérdida', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'VaR', color: DATA_COLORS.negative, shape: 'dashed' },
        { label: 'Cola más allá del VaR', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Déficit esperado', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Medidas de riesgo por nivel',
        columns: ['nivel', 'VaR', 'déficit esperado'],
        rows: [0.95, 0.975, 0.99, 0.995].map((a) => [
          a,
          g(nu ? studentTVar(sigma, nu, a) : normalVar(0, sigma, a)),
          g(nu ? studentTExpectedShortfall(sigma, nu, a) : normalExpectedShortfall(0, sigma, a)),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[{ points: curve, color: DATA_COLORS.primary, width: 2.2 }]}
        xDomain={[lo, hi]}
        yDomain={[0, peak * 1.1]}
        xLabel="pérdida L (%)"
        yLabel="densidad"
        aspect={0.45}
      >
        {({ x, y }) => (
          <g>
            {index >= 2 && tail.length > 1 && (
              <path
                d={`M${x(tail[0]?.x ?? 0)},${y(0)} ${tail.map((p) => `L${x(p.x)},${y(p.y)}`).join(' ')} L${x(hi)},${y(0)} Z`}
                fill={DATA_COLORS.secondary}
                opacity={0.45}
              />
            )}
            {index >= 1 && (
              <line
                x1={x(varLevel)}
                x2={x(varLevel)}
                y1={y(0)}
                y2={y(peak)}
                stroke={DATA_COLORS.negative}
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
            {index >= 2 && (
              <line
                x1={x(es)}
                x2={x(es)}
                y1={y(0)}
                y2={y(peak * 0.7)}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2.5}
                strokeDasharray="3 3"
              />
            )}
          </g>
        )}
      </SeriesChart>
    </VizFrame>
  );
}
