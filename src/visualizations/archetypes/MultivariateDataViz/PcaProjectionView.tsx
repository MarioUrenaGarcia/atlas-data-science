import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { pca } from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import {
  applyMatrix3,
  LinearSpace3D,
  type LinearArrow,
  type LinearCurve,
  type LinearPlane,
  type LinearPoint,
  type Matrix3,
  type Vec3,
} from '../../core/three/index.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { defaultNames, principalSample } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

/** Frames of the projection, from the original cloud (0) to the flattened one. */
const STEPS = 40;
const STEPS_PER_SECOND = 16;
/** Length of each drawn component direction, in standard deviations. */
const AXIS_SCALE = 2;
const COMPONENT_TONES = [1, 2, 3] as const;
const COMPONENT_COLORS = [DATA_COLORS.secondary, DATA_COLORS.tertiary, DATA_COLORS.quaternary];

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

const fmt = (value: number) => formatNumber(value, 2);
const pct = (value: number) => `${formatNumber(100 * value, 1)} %`;
const toVec3 = (v: readonly number[]): Vec3 => [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];

/**
 * Principal component analysis of a three-variable cloud seen in real 3D.
 * The arrows are the principal directions, two standard deviations long. The
 * animation moves every centered observation straight toward the subspace of
 * the first k components: the path is perpendicular to that subspace, so the
 * cloud keeps the variance along the kept directions and loses only the
 * variance of the discarded ones, which the header follows frame by frame.
 */
export function PcaProjectionView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const sample = useMemo(
    () => principalSample(config, seed.seed, 150).map((row) => row.slice(0, 3)),
    [config, seed.seed],
  );
  const n = sample.length;
  const standardize = config.estandarizar ?? false;
  const kept = Math.min(2, config.componentes ?? 2);
  const names = (config.nombres ?? defaultNames(3)).slice(0, 3);
  const result = useMemo(() => pca(sample, standardize), [sample, standardize]);
  const { variances, explained, vectors } = result;
  const directions = useMemo(
    () => [0, 1, 2].map((k) => toVec3(vectors.map((row) => row[k] ?? 0))),
    [vectors],
  );
  // Orthogonal projection onto the span of the kept directions: P = Σ v_k v_kᵀ.
  const projection = useMemo<Matrix3>(() => {
    const entry = (i: number, j: number) =>
      directions.slice(0, kept).reduce((sum, v) => sum + (v[i] ?? 0) * (v[j] ?? 0), 0);
    const row = (i: number): Vec3 => [entry(i, 0), entry(i, 1), entry(i, 2)];
    return [row(0), row(1), row(2)];
  }, [directions, kept]);
  const prepared = useMemo(
    () =>
      sample.map((row) =>
        toVec3(row.map((value, j) => (value - (result.mean[j] ?? 0)) / (result.scale[j] ?? 1))),
      ),
    [sample, result],
  );
  const [run, setRun] = useState(0);
  const [frame, update] = useResettableState<number>(`${seed.seed}|${n}|${kept}|${run}`, () => 0);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(STEPS, previous + 1)),
    stepMany: (count) => update((previous) => Math.min(STEPS, previous + count)),
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: frame >= STEPS,
  });
  const t = frame / STEPS;
  const extent = Math.max(2, Math.ceil(2 * Math.sqrt(variances[0] ?? 1)));

  const points = useMemo<LinearPoint[]>(
    () => prepared.map((at) => ({ at, transformed: true, tone: 0 })),
    [prepared],
  );
  const arrows = useMemo<LinearArrow[]>(
    () =>
      directions.map((v, k) => {
        const length = AXIS_SCALE * Math.sqrt(variances[k] ?? 0);
        return {
          to: [v[0] * length, v[1] * length, v[2] * length] as Vec3,
          from: [-v[0] * length, -v[1] * length, -v[2] * length] as Vec3,
          label: `CP${k + 1}`,
          tone: COMPONENT_TONES[k] ?? 1,
        };
      }),
    [directions, variances],
  );
  const planes = useMemo<LinearPlane[]>(
    () => (kept === 2 ? [{ normal: directions[2] ?? [0, 0, 1], tone: 1 }] : []),
    [directions, kept],
  );
  // Once the cloud is flat, each residual joins an observation with its projection.
  const residuals = useMemo<LinearCurve[]>(() => {
    if (frame < STEPS) return [];
    return prepared.map((x) => ({
      points: [x, applyMatrix3(projection, x)],
      tone: 'highlight' as const,
    }));
  }, [frame, prepared, projection]);

  const keptVariance = variances.slice(0, kept).reduce((sum, value) => sum + value, 0);
  const lostVariances = variances.slice(kept);
  const shrink = (1 - t) * (1 - t);
  const current = keptVariance + shrink * lostVariances.reduce((sum, value) => sum + value, 0);
  const total = variances.reduce((sum, value) => sum + value, 0);
  const keptTerms = variances
    .slice(0, kept)
    .map((value) => fmt(value))
    .join(' + ');
  const lostTerms = lostVariances.map((value) => fmt(value)).join(' + ');
  const header =
    `\\operatorname{Var}_{\\text{total}} = ${keptTerms} + (1 - ${formatNumber(t, 2)})^2 \\cdot ` +
    `${lostVariances.length > 1 ? `(${lostTerms})` : lostTerms} = ${fmt(current)}` +
    `\\quad \\text{de } ${fmt(total)}`;
  const description =
    `Nube de ${n} observaciones de ${names.join(', ')}${standardize ? ' estandarizadas' : ' centradas'}. ` +
    `Varianzas de las componentes ${variances.map(fmt).join(', ')} (${explained.map(pct).join(', ')} del total). ` +
    `Proyección sobre ${kept === 2 ? 'el plano de CP1 y CP2' : 'la recta de CP1'} al ${formatNumber(100 * t, 0)} %: ` +
    `la nube conserva ${fmt(current)} de ${fmt(total)} unidades de varianza.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={config.datos ? undefined : seed}
      readouts={[
        { label: 'Observaciones', value: String(n) },
        ...variances.map((value, k) => ({
          label: `CP${k + 1}: λ${k + 1} = ${fmt(value)}`,
          value: pct(explained[k] ?? 0),
          color: COMPONENT_COLORS[k],
        })),
        {
          label: `Varianza conservada con ${kept} componente${kept > 1 ? 's' : ''}`,
          value: pct(keptVariance / total),
        },
        { label: 'Avance de la proyección', value: `${formatNumber(100 * t, 0)} %` },
        { label: 'Varianza actual de la nube', value: `${fmt(current)} de ${fmt(total)}` },
      ]}
      legend={[
        { label: 'Observaciones centradas', color: DATA_COLORS.primary, shape: 'circle' },
        ...[0, 1, 2].map((k) => ({
          label: `Dirección de CP${k + 1} (2 desviaciones)`,
          color: COMPONENT_COLORS[k] ?? DATA_COLORS.secondary,
          shape: 'line' as const,
        })),
        ...(kept === 2
          ? [
              {
                label: 'Plano de CP1 y CP2',
                color: DATA_COLORS.secondary,
                shape: 'square' as const,
              },
            ]
          : []),
        { label: 'Residuo de cada observación', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        {config.contexto ??
          `Ejes x, y, z: ${names.join(', ')}${standardize ? ' estandarizadas' : ' centradas en su media'}.`}
      </p>
      <LinearSpace3D
        label={description}
        extent={extent}
        matrix={projection}
        t={t}
        points={points}
        arrows={arrows}
        planes={planes}
        curves={residuals}
      />
    </VizFrame>
  );
}
