import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { sigmaPoints, unscentedTransform } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './KalmanTracker.module.css';

const SAMPLES = 2000;
const STAGES = [
  'Distribución de x',
  'Puntos sigma',
  'Puntos sigma transformados por x²',
  'Medias comparadas',
];

/**
 * The scalar unscented transform of x ~ N(0, s^2) through g(x) = x^2: the
 * sigma points 0 and +/- sqrt(1 + lambda) s, their weights, their images and
 * the resulting mean, against the linearized mean g(0) = 0 and the true mean s^2.
 */
export function SquareTransformView({
  title,
  lambda: lambda0,
  seed: seed0,
}: {
  title: string;
  lambda: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'lambda',
      label: 'Dispersión de los puntos sigma',
      min: 0,
      max: 5,
      step: 0.5,
      default: lambda0,
      symbol: 'λ',
      digits: 1,
    },
    {
      type: 'number',
      key: 's',
      label: 'Desviación de x',
      min: 0.5,
      max: 2,
      step: 0.1,
      default: 1,
      symbol: 's',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const lambda = Number(parameters.values.lambda);
  const s = Number(parameters.values.s);
  const seed = useSeed(seed0);
  const g = { mean: [0], cov: [[s * s]] };
  const sp = sigmaPoints(g, lambda);
  const ut = unscentedTransform(g, (x) => [(x[0] ?? 0) ** 2], lambda);
  const samples = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: SAMPLES }, () => (s * random.normal()) ** 2);
  }, [seed.seed, s]);
  const mc = samples.reduce((a, b) => a + b, 0) / SAMPLES;
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${lambda}|${s}|${seed.seed}`,
  });
  const f = (v: number) => formatNumber(v, 3);
  const pts = sp.points.map((p) => p[0] ?? 0);
  const tex =
    [
      `x \\sim \\mathcal{N}(0,\\ ${f(s * s)})`,
      `\\mathcal{X} = ${pts.map(f).join(',\\ ')},\\quad W = ${sp.meanWeights.map(f).join(',\\ ')}`,
      `g(\\mathcal{X}) = ${ut.mapped.map((p) => f(p[0] ?? 0)).join(',\\ ')}`,
      `\\textstyle\\sum W_i\\,g(\\mathcal{X}_i) = ${f(ut.mean[0] ?? 0)},\\quad g(0) = 0,\\quad \\mathbb{E}[x^2] = ${f(s * s)}`,
    ][index] ?? '';
  const description =
    `Puntos sigma ${pts.map(f).join(', ')} con pesos ${sp.meanWeights.map(f).join(', ')}; transformados ${ut.mapped.map((p) => f(p[0] ?? 0)).join(', ')}. ` +
    `Media unscented ${f(ut.mean[0] ?? 0)}, media linealizada 0 y media verdadera ${f(s * s)} (simulada: ${f(mc)}).`;
  const xs = Array.from({ length: 121 }, (_, i) => -4 * s + (8 * s * i) / 120);
  const density = xs.map((x) => ({
    x,
    y: Math.exp(-0.5 * (x / s) ** 2) / (s * Math.sqrt(2 * Math.PI)),
  }));
  const parabola = xs.map((x) => ({ x, y: x * x }));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Media verdadera de x²', value: f(s * s) },
        {
          label: 'Media unscented',
          value: index >= 3 ? f(ut.mean[0] ?? 0) : 'al terminar',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Media linealizada',
          value: index >= 3 ? '0' : 'al terminar',
          color: DATA_COLORS.negative,
        },
        { label: `Media simulada (${SAMPLES} puntos)`, value: f(mc) },
      ]}
      legend={[
        { label: 'Densidad de x', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'g(x) = x²', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Punto sigma', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Imagen del punto sigma', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Puntos sigma',
        columns: ['punto', 'peso', 'g'],
        rows: pts.map((p, i) => [f(p), f(sp.meanWeights[i] ?? 0), f(ut.mapped[i]?.[0] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: density.map((p) => ({ x: p.x, y: p.y * 4 * s })),
            color: DATA_COLORS.secondary,
            width: 2,
          },
          { points: parabola, color: DATA_COLORS.muted, width: 1.5, dashed: true },
        ]}
        xDomain={[-4 * s, 4 * s]}
        yDomain={[-0.3, Math.max(4, (pts[1] ?? 0) ** 2 + 1)]}
        xLabel="x"
        yLabel="g(x)"
        aspect={0.5}
      >
        {({ x, y }) => (
          <g>
            {index >= 1 &&
              pts.map((p, i) => (
                <circle key={`p${i}`} cx={x(p)} cy={y(0)} r={6} fill={DATA_COLORS.primary} />
              ))}
            {index >= 2 &&
              pts.map((p, i) => (
                <circle key={`g${i}`} cx={x(p)} cy={y(p * p)} r={6} fill={DATA_COLORS.highlight} />
              ))}
            {index >= 3 && (
              <>
                <line
                  x1={x(-4 * s)}
                  x2={x(4 * s)}
                  y1={y(ut.mean[0] ?? 0)}
                  y2={y(ut.mean[0] ?? 0)}
                  stroke={DATA_COLORS.primary}
                  strokeDasharray="6 3"
                  strokeWidth={2}
                />
                <line
                  x1={x(-4 * s)}
                  x2={x(4 * s)}
                  y1={y(0)}
                  y2={y(0)}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="2 3"
                  strokeWidth={2}
                />
              </>
            )}
          </g>
        )}
      </SeriesChart>
      <p className={styles.caption}>
        La curva de la densidad de x está reescalada para compartir el eje con g(x).
      </p>
    </VizFrame>
  );
}
