import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  linearizedTransform,
  sigmaPoints,
  unscentedTransform,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { TrackPlane } from './TrackPlane.tsx';

const SAMPLES = 1500;
const LAMBDA = 1;
const STAGES = [
  'Nube real transformada',
  'Aproximación del filtro extendido',
  'Puntos sigma y aproximación unscented',
];

const toCartesian = (p: readonly number[]): number[] => [
  (p[0] ?? 0) * Math.cos(p[1] ?? 0),
  (p[0] ?? 0) * Math.sin(p[1] ?? 0),
];
const jacobian = (p: readonly number[]) => {
  const r = p[0] ?? 0;
  const th = p[1] ?? 0;
  return [
    [Math.cos(th), -r * Math.sin(th)],
    [Math.sin(th), r * Math.cos(th)],
  ];
};

/**
 * A Gaussian in polar coordinates (distance and angle) mapped to the plane.
 * Thousands of transformed samples show the real banana-shaped cloud; the
 * extended filter keeps the mapped mean and a linearized ellipse; the
 * unscented transform maps five sigma points and recovers mean and covariance.
 */
export function UkfView({
  title,
  angleSd: angleSd0,
  rangeSd: rangeSd0,
  seed: seed0,
}: {
  title: string;
  angleSd: number;
  rangeSd: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'angulo',
      label: 'Incertidumbre del ángulo',
      min: 1,
      max: 60,
      step: 1,
      default: angleSd0,
      symbol: 'σ_θ',
      unit: '°',
    },
    {
      type: 'number',
      key: 'distancia',
      label: 'Incertidumbre de la distancia',
      min: 0.005,
      max: 0.2,
      step: 0.005,
      default: rangeSd0,
      symbol: 'σ_r',
      digits: 3,
    },
  ];
  const parameters = useParameters(definitions);
  const sdTheta = (Number(parameters.values.angulo) * Math.PI) / 180;
  const sdR = Number(parameters.values.distancia);
  const seed = useSeed(seed0);
  const polar = {
    mean: [1, Math.PI / 2],
    cov: [
      [sdR * sdR, 0],
      [0, sdTheta * sdTheta],
    ],
  };
  const cloud = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: SAMPLES }, () =>
      toCartesian([1 + sdR * random.normal(), Math.PI / 2 + sdTheta * random.normal()]),
    );
  }, [seed.seed, sdR, sdTheta]);
  const mcMean = [0, 1].map((k) => cloud.reduce((a, p) => a + (p[k] ?? 0), 0) / SAMPLES);
  const mcCov = [0, 1].map((a) =>
    [0, 1].map(
      (b) =>
        cloud.reduce(
          (s, p) => s + ((p[a] ?? 0) - (mcMean[a] ?? 0)) * ((p[b] ?? 0) - (mcMean[b] ?? 0)),
          0,
        ) / SAMPLES,
    ),
  );
  const ekf = linearizedTransform(polar, toCartesian, jacobian);
  const ukf = unscentedTransform(polar, toCartesian, LAMBDA);
  const sigma = sigmaPoints(polar, LAMBDA).points.map(toCartesian);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${seed.seed}|${sdR}|${sdTheta}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const tex =
    [
      `\\bar{y}_{\\text{real}} = ${g(mcMean[1] ?? 0)}`,
      `\\bar{y}_{\\text{extendido}} = g(\\boldsymbol\\mu) = ${g(ekf.mean[1] ?? 0)}`,
      `\\bar{y}_{\\text{unscented}} = \\textstyle\\sum_i W_i\\,g(\\mathcal{X}_i) = ${g(ukf.mean[1] ?? 0)}`,
    ][index] ?? '';
  const description =
    `Distancia 1 con desviación ${g(sdR)} y ángulo de 90 grados con desviación ${formatNumber((sdTheta * 180) / Math.PI, 0)} grados. ` +
    `Altura media real ${g(mcMean[1] ?? 0)}; el filtro extendido la pone en ${g(ekf.mean[1] ?? 0)} y la transformación unscented en ${g(ukf.mean[1] ?? 0)}.`;
  const ellipses = [
    { center: mcMean, cov: mcCov, color: DATA_COLORS.text, dashed: true },
    ...(index >= 1 ? [{ center: ekf.mean, cov: ekf.cov, color: DATA_COLORS.negative }] : []),
    ...(index >= 2 ? [{ center: ukf.mean, cov: ukf.cov, color: DATA_COLORS.primary }] : []),
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Media real (Monte Carlo)',
          value: `(${g(mcMean[0] ?? 0)}, ${g(mcMean[1] ?? 0)})`,
        },
        {
          label: 'Media del filtro extendido',
          value: index >= 1 ? `(${g(ekf.mean[0] ?? 0)}, ${g(ekf.mean[1] ?? 0)})` : 'en el paso 2',
          color: DATA_COLORS.negative,
        },
        {
          label: 'Media unscented',
          value: index >= 2 ? `(${g(ukf.mean[0] ?? 0)}, ${g(ukf.mean[1] ?? 0)})` : 'al terminar',
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Puntos transformados', color: DATA_COLORS.muted, shape: 'circle' },
        { label: 'Elipse real', color: DATA_COLORS.text, shape: 'dashed' },
        { label: 'Elipse del filtro extendido', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Elipse unscented y puntos sigma', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Puntos sigma transformados',
        columns: ['punto', 'x', 'y'],
        rows: sigma.map((p, i) => [i, g(p[0] ?? 0), g(p[1] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <TrackPlane
        label={description}
        truth={[]}
        measurements={[]}
        estimates={[]}
        dots={index >= 2 ? [...cloud, ...sigma] : cloud}
        ellipses={ellipses}
        domain={{ x: [-1.3, 1.3], y: [-0.4, 1.4] }}
        xLabel="x"
        yLabel="y"
      />
    </VizFrame>
  );
}
