import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { designMatrix, hatMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { LinearSpace3D, type LinearArrow, type LinearCurve, type LinearPlane, type LinearPoint, type Vec3 } from '../../core/three/index.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';

const STEPS = 30;
const STEPS_PER_SECOND = 15;
const ONES: Vec3 = [1, 1, 1];
const f2 = (x: number) => formatNumber(x, 2);
const vec = (v: readonly number[]): Vec3 => [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);

interface ProjectionViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * Least squares as an orthogonal projection, drawn in the space of the
 * observations. With three observations every column of X and the
 * response are arrows in three dimensions: the columns span a plane, the
 * fitted values are the point of that plane closest to y, and the
 * residual vector is perpendicular to it. The reproduction drops y onto
 * the plane along the residual.
 */
export function ProjectionView({ config, title }: ProjectionViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('y1', 'Respuesta de la observación 1', 'y₁', -3, 3, 0.1, initial.y1 ?? 1, 1),
      num('y2', 'Respuesta de la observación 2', 'y₂', -3, 3, 0.1, initial.y2 ?? 2.5, 1),
      num('y3', 'Respuesta de la observación 3', 'y₃', -3, 3, 0.1, initial.y3 ?? 1.5, 1),
    ],
    [initial.y1, initial.y2, initial.y3],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const y = useMemo<Vec3>(() => [Number(v.y1), Number(v.y2), Number(v.y3)], [v.y1, v.y2, v.y3]);
  // The explanatory variable of the three observations, from the frontmatter points when given.
  const xs = useMemo<Vec3>(() => vec(config.puntos?.map((p) => p[0]) ?? [-1, 0, 1]), [config.puntos]);
  const design = useMemo(() => designMatrix([xs]), [xs]);
  const fit = useMemo(() => ols(design, y), [design, y]);
  const fitted = useMemo(() => vec(fit?.fitted ?? [0, 0, 0]), [fit]);
  const residual = useMemo<Vec3>(() => [y[0] - fitted[0], y[1] - fitted[1], y[2] - fitted[2]], [y, fitted]);
  const hat = fit ? hatMatrix(design, fit.xtxInverse) : [];
  const [step, setStep] = useResettableState(`${y.join('|')}|${xs.join('|')}`, () => STEPS);
  const playback = usePlayback({
    step: () => setStep((s) => Math.min(STEPS, s + 1)),
    reset: () => setStep(() => 0),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
    autoplay: false,
  });
  const t = step / STEPS;
  const falling = useMemo<Vec3>(() => [y[0] - t * residual[0], y[1] - t * residual[1], y[2] - t * residual[2]], [y, residual, t]);
  const extent = Math.ceil(Math.max(2, ...y.map(Math.abs), ...xs.map(Math.abs), ...fitted.map(Math.abs)) + 0.5);
  const arrows = useMemo<LinearArrow[]>(
    () => [
      { to: ONES, label: '1', tone: 0 },
      { to: xs, label: 'x', tone: 0 },
      { to: y, label: 'y', tone: 1 },
      { to: fitted, label: 'ŷ', tone: 2 },
      { from: fitted, to: y, label: 'e', tone: 'highlight' },
    ],
    [y, xs, fitted],
  );
  const planes = useMemo<LinearPlane[]>(() => [{ normal: cross(ONES, xs), tone: 0, label: 'espacio columna' }], [xs]);
  const curves = useMemo<LinearCurve[]>(() => [{ points: [y, falling], tone: 'highlight' }], [y, falling]);
  const points = useMemo<LinearPoint[]>(() => [{ at: falling, tone: 'highlight' }], [falling]);
  const orthogonality = [dot(ONES, residual), dot(xs, residual)];
  const description =
    `y = (${y.map(f2).join(', ')}) se proyecta sobre el plano de 1 y x en ŷ = (${fitted.map(f2).join(', ')}). ` +
    `El residuo e = (${residual.map(f2).join(', ')}) es perpendicular a las dos columnas: sus productos punto valen ${f2(orthogonality[0] ?? 0)} y ${f2(orthogonality[1] ?? 0)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      graphic="canvas"
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Valores ajustados ŷ', value: fitted.map(f2).join(', '), color: DATA_COLORS.tertiary },
        { label: 'Residuo e', value: residual.map(f2).join(', '), color: DATA_COLORS.highlight },
        { label: 'Producto punto con la columna de unos', value: f2(orthogonality[0] ?? 0) },
        { label: 'Producto punto con la columna x', value: f2(orthogonality[1] ?? 0) },
        { label: 'Longitud al cuadrado de e (suma de cuadrados)', value: f2(dot(residual, residual)) },
      ]}
      legend={[
        { label: 'Columnas de X: 1 y x', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Respuesta y', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Proyección ŷ', color: DATA_COLORS.tertiary, shape: 'line' as const },
        { label: 'Residuo e, perpendicular al plano', color: DATA_COLORS.highlight, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat{\\mathbf{y}} = \\mathbf{H}\\mathbf{y} = (${fitted.map(f2).join(',\\ ')}),\\qquad \\mathbf{X}^\\top\\mathbf{e} = (${orthogonality.map(f2).join(',\\ ')})`}
      />
      <LinearSpace3D label={description} extent={extent} arrows={arrows} planes={planes} curves={curves} points={points} />
      <MatrixDisplay label="Matriz sombrero H, que lleva y a ŷ" name="H" matrix={hat} format={(value) => formatNumber(value, 2)} />
    </VizFrame>
  );
}
