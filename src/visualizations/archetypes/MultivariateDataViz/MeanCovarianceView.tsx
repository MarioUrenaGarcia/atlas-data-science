import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { eigenSymmetric, type Matrix } from '../../../lib/linalg/index.ts';
import { covarianceMatrix, meanVector } from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import { Arrow3D } from '../../core/scene3d/Arrow3D.tsx';
import { CameraSliders } from '../../core/scene3d/CameraSliders.tsx';
import { add3, scale3, type Camera, type Vec3 } from '../../core/scene3d/projection.ts';
import { Scene3D } from '../../core/scene3d/Scene3D.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DEFAULT_COVARIANCE_3, DEFAULT_MEAN_3, drawSample, formatVector } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

const POINTS_PER_SECOND = 10;
const EXTENT = 3;
/** Half-axis length of the drawn ellipsoid axes, in standard deviations. */
const AXIS_SCALE = 2;
const AXIS_COLORS = [DATA_COLORS.secondary, DATA_COLORS.tertiary, DATA_COLORS.quaternary];

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

const toVec3 = (v: readonly number[]): Vec3 => [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];
const fmt = (value: number) => formatNumber(value, 2);

/**
 * The sample mean vector and covariance matrix of a three-dimensional cloud.
 * Observations arrive one at a time; the large point is the mean vector and
 * the arrows are the principal axes of the sample covariance, each two
 * standard deviations long, drawn next to the population axes (dashed). The
 * matrices below the scene follow the estimates as n grows.
 */
export function MeanCovarianceView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const mean = config.media ?? DEFAULT_MEAN_3;
  const sigma = config.covarianza ?? DEFAULT_COVARIANCE_3;
  const datos = config.datos;
  const n = datos?.length ?? config.n ?? 150;
  const names = config.nombres ?? ['x₁', 'x₂', 'x₃'];
  const sample = useMemo(
    () => datos ?? drawSample(mean, sigma, n, seed.seed),
    [datos, mean, sigma, n, seed.seed],
  );
  // With explicit data the scene is centered on their mean so any units fit the view.
  const offset = useMemo(() => (datos ? meanVector(datos) : [0, 0, 0]), [datos]);
  const shift = (v: readonly number[]): Vec3 =>
    toVec3(v.map((value, j) => value - (offset[j] ?? 0)));
  const [camera, setCamera] = useState<Camera>({ azimuth: 35, elevation: 25 });
  const [run, setRun] = useState(0);
  const [count, update] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () => 3);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(n, previous + 1)),
    stepMany: (steps) => update((previous) => Math.min(n, previous + steps)),
    reset: () => setRun((value) => value + 1),
    rate: POINTS_PER_SECOND,
    done: count >= n,
  });
  const visible = sample.slice(0, count);
  const xbar = meanVector(visible);
  const s = covarianceMatrix(visible);
  const sampleAxes = eigenSymmetric(s);
  const populationAxes = eigenSymmetric(sigma);
  const axesOf = (eigen: { values: number[]; vectors: Matrix }) =>
    eigen.values.map((value, k) => {
      const direction = toVec3(eigen.vectors.map((row) => row[k] ?? 0));
      return scale3(direction, AXIS_SCALE * Math.sqrt(Math.max(0, value)));
    });
  const center = shift(xbar);
  const header = `\\bar{\\mathbf{x}} = \\frac{1}{${count}}\\sum_{i=1}^{${count}} \\mathbf{x}_i = ${formatVector(xbar).replace(/\(/, '\\left(').replace(/\)$/, '\\right)')}`;
  const description =
    `Muestra de ${count} de ${n} observaciones de tres variables (${names.join(', ')}). Vector de medias ${formatVector(xbar)}; ` +
    `varianzas muestrales ${s.map((row, j) => fmt(row[j] ?? 0)).join(', ')}` +
    (datos
      ? '.'
      : ` contra las poblacionales ${sigma.map((row, j) => fmt(row[j] ?? 0)).join(', ')}.`);
  const byDepth = visible.map((point) => shift(point)).map((point, index) => ({ point, index }));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      controls={<CameraSliders camera={camera} setCamera={setCamera} />}
      readouts={[
        { label: 'Observaciones', value: `${count} de ${n}` },
        { label: 'Vector de medias muestral', value: formatVector(xbar) },
        ...(datos ? [] : [{ label: 'Vector de medias poblacional', value: formatVector(mean) }]),
        ...names.map((name, j) => ({
          label: datos ? `Varianza de ${name}` : `Varianza de ${name}: muestral y poblacional`,
          value: datos
            ? fmt(s[j]?.[j] ?? 0)
            : `${fmt(s[j]?.[j] ?? 0)} y ${fmt(sigma[j]?.[j] ?? 0)}`,
          color: AXIS_COLORS[j],
        })),
        {
          label: 'Varianza total (traza de S)',
          value: fmt(s.reduce((t, row, j) => t + (row[j] ?? 0), 0)),
        },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Vector de medias muestral', color: DATA_COLORS.highlight, shape: 'circle' },
        {
          label: 'Ejes principales de S (2 desviaciones)',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        ...(datos
          ? []
          : [
              {
                label: 'Ejes principales de Σ',
                color: DATA_COLORS.muted,
                shape: 'dashed' as const,
              },
            ]),
      ]}
      description={description}
      graphic="svg"
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <Scene3D camera={camera} setCamera={setCamera} extent={EXTENT} label={description}>
        {(screen) => {
          const sorted = [...byDepth].sort(
            (a, b) => screen.at(b.point).depth - screen.at(a.point).depth,
          );
          return (
            <>
              <g aria-hidden="true">
                {sorted.map(({ point, index }) => {
                  const p = screen.at(point);
                  return (
                    <circle
                      key={index}
                      cx={p.x}
                      cy={p.y}
                      r={3.2}
                      fill={DATA_COLORS.primary}
                      fillOpacity={index === count - 1 ? 1 : 0.55}
                      stroke={index === count - 1 ? DATA_COLORS.text : 'none'}
                    />
                  );
                })}
              </g>
              {!datos &&
                axesOf(populationAxes).map((axis, k) => (
                  <Arrow3D
                    key={`p${k}`}
                    screen={screen}
                    from={add3(shift(mean), scale3(axis, -1))}
                    to={add3(shift(mean), axis)}
                    color={DATA_COLORS.muted}
                    dashed
                    width={1.5}
                  />
                ))}
              {count >= 4 &&
                axesOf(sampleAxes).map((axis, k) => (
                  <Arrow3D
                    key={`s${k}`}
                    screen={screen}
                    from={add3(center, scale3(axis, -1))}
                    to={add3(center, axis)}
                    color={AXIS_COLORS[k] ?? DATA_COLORS.secondary}
                    width={2.5}
                  />
                ))}
              <circle
                aria-hidden="true"
                cx={screen.at(center).x}
                cy={screen.at(center).y}
                r={7}
                fill={DATA_COLORS.highlight}
                stroke={DATA_COLORS.text}
                strokeWidth={1.5}
              />
            </>
          );
        }}
      </Scene3D>
      <div className={styles.matrices}>
        <MatrixDisplay
          matrix={s}
          name="S"
          label={`Matriz de covarianza muestral con ${count} observaciones`}
          format={fmt}
          rowLabels={names}
          heat={{ max: Math.max(...(datos ? s : sigma).flat().map(Math.abs)) }}
        />
        {!datos && (
          <MatrixDisplay
            matrix={sigma}
            name="Σ"
            label="Matriz de covarianza poblacional"
            format={fmt}
            rowLabels={names}
            heat={{ max: Math.max(...sigma.flat().map(Math.abs)) }}
          />
        )}
      </div>
    </VizFrame>
  );
}
