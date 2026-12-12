import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { PointCloud3D, type AxisDef, type CloudPoint } from '../../core/three/index.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { PLANE_INTERCEPT as INTERCEPT, PLANE_RANGE as RANGE, sampleCorrelation, twoPredictorData } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const START_ROWS = 4;
const ROWS_PER_SECOND = 2;
/** Rows of the design matrix written out under the chart. */
const SHOWN_ROWS = 5;
const f2 = (x: number) => formatNumber(x, 2);

interface PlaneViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Multiple regression with two predictors: the observations as a cloud in
 * three dimensions and the fitted plane y = b0 + b1 x1 + b2 x2 through it.
 * The model is y = X b + e, with one row of X per observation and a first
 * column of ones; the reproduction adds rows one at a time and refits.
 */
export function PlaneView({ config, conceptId, title }: PlaneViewProps) {
  const names = { x1: config.nombres?.x ?? 'x₁', x2: config.nombres?.x2 ?? 'x₂', y: config.nombres?.y ?? 'y' };
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('b1', `Efecto verdadero de ${names.x1}`, 'β₁', -3, 3, 0.1, initial.b1 ?? 1.5, 1),
      num('b2', `Efecto verdadero de ${names.x2}`, 'β₂', -3, 3, 0.1, initial.b2 ?? -1, 1),
      num('ruido', 'Desviación del ruido', 'σ', 0, 6, 0.1, initial.ruido ?? 2, 1),
      num('n', 'Número de observaciones', 'n', 5, 80, 1, initial.n ?? 30, 0),
      num('rho', 'Dependencia del segundo predictor respecto al primero', 'ρ', 0, 0.95, 0.05, initial.rho ?? 0.3, 2),
    ],
    [names.x1, names.x2, initial.b1, initial.b2, initial.ruido, initial.n, initial.rho],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const b1 = Number(v.b1);
  const b2 = Number(v.b2);
  const sigma = Number(v.ruido);
  const n = Number(v.n);
  const rho = Number(v.rho);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const all = useMemo(() => twoPredictorData(seed.seed, n, b1, b2, sigma, rho), [seed.seed, n, b1, b2, sigma, rho]);
  const [count, setCount] = useResettableState(`${seed.seed}|${n}|${b1}|${b2}|${sigma}|${rho}`, () => n);
  const playback = usePlayback({
    step: () => setCount((c) => Math.min(n, c + 1)),
    reset: () => setCount(() => START_ROWS),
    rate: ROWS_PER_SECOND,
    done: count >= n,
    autoplay: false,
  });
  const rows = all.slice(0, count);
  const x = designMatrix([rows.map((r) => r.x1), rows.map((r) => r.x2)]);
  const fit = ols(x, rows.map((r) => r.y));
  const coef = fit?.coefficients ?? [NaN, NaN, NaN];
  const yValues = all.map((r) => r.y);
  const yMin = Math.floor(Math.min(...yValues, INTERCEPT + Math.min(0, b1, b2, b1 + b2) * RANGE) - 1);
  const yMax = Math.ceil(Math.max(...yValues, INTERCEPT + Math.max(0, b1, b2, b1 + b2) * RANGE) + 1);
  const axisX = useMemo<AxisDef>(() => ({ name: names.x1, min: 0, max: RANGE }), [names.x1]);
  const axisY = useMemo<AxisDef>(() => ({ name: names.x2, min: 0, max: RANGE }), [names.x2]);
  const axisZ = useMemo<AxisDef>(() => ({ name: names.y, min: yMin, max: yMax }), [names.y, yMin, yMax]);
  const points = useMemo<CloudPoint[]>(() => rows.map((r) => ({ x: r.x1, y: r.x2, z: r.y })), [rows]);
  const [c0, c1, c2] = coef;
  const surface = useMemo(
    () => (fit ? (p: number, q: number) => (c0 ?? 0) + (c1 ?? 0) * p + (c2 ?? 0) * q : null),
    [fit, c0, c1, c2],
  );
  const fitted = fit?.fitted ?? [];
  const description = fit
    ? `Plano ajustado con ${count} observaciones: ${names.y} = ${f2(c0 ?? 0)} + ${f2(c1 ?? 0)} ${names.x1} + ${f2(c2 ?? 0)} ${names.x2}. ` +
      `Efectos verdaderos ${f2(b1)} y ${f2(b2)}; R cuadrada ${f2(fit.r2)}.`
    : `Con ${count} observaciones todavía no se puede ajustar un plano: hacen falta al menos tres que no estén alineadas.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      graphic="canvas"
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Observaciones (filas de X)', value: `${count} de ${n}` },
        { label: 'Ordenada b₀', value: fit ? f2(c0 ?? 0) : 'no definida' },
        { label: `Coeficiente de ${names.x1}`, value: fit ? f2(c1 ?? 0) : 'no definido', color: DATA_COLORS.secondary },
        { label: `Coeficiente de ${names.x2}`, value: fit ? f2(c2 ?? 0) : 'no definido', color: DATA_COLORS.tertiary },
        { label: 'R cuadrada', value: fit ? f2(fit.r2) : 'no definida' },
        { label: 'Correlación entre los predictores', value: f2(sampleCorrelation(rows.map((r) => r.x1), rows.map((r) => r.x2))) },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Plano ajustado', color: DATA_COLORS.secondary },
      ]}
      description={description}
      dataTable={{
        caption: 'Matriz de diseño y respuesta',
        columns: ['1', names.x1, names.x2, names.y],
        rows: rows.map((r) => ['1', f2(r.x1), f2(r.x2), f2(r.y)]),
      }}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          fit
            ? `\\hat{\\mathbf{y}} = \\mathbf{X}\\hat{\\boldsymbol\\beta},\\quad \\hat{\\boldsymbol\\beta} = (\\mathbf{X}^\\top\\mathbf{X})^{-1}\\mathbf{X}^\\top\\mathbf{y} = (${f2(c0 ?? 0)},\\ ${f2(c1 ?? 0)},\\ ${f2(c2 ?? 0)})`
            : '\\mathbf{y} = \\mathbf{X}\\boldsymbol\\beta + \\boldsymbol\\varepsilon'
        }
      />
      <PointCloud3D
        label={description}
        points={points}
        x={axisX}
        y={axisY}
        z={axisZ}
        surface={surface}
        floorShadow
        fallback={
          <FunctionPlot
            xDomain={[yMin, yMax]}
            yDomain={[yMin, yMax]}
            aspect={0.7}
            xLabel={`${names.y} ajustada`}
            label={`Sin 3D: ${names.y} observada contra ajustada`}
            curves={[{ f: (t) => t, color: DATA_COLORS.muted, dashed: true, width: 1.2 }]}
            overlay={(scales) => <YAxisTitle box={scales.box} text={`${names.y} observada`} />}
          >
            {({ x: sx, y: sy }) => (
              <g aria-hidden="true">
                {rows.map((r, i) => (
                  <circle key={i} cx={sx(fitted[i] ?? 0)} cy={sy(r.y)} r={4} fill={DATA_COLORS.primary} />
                ))}
              </g>
            )}
          </FunctionPlot>
        }
      />
      <MatrixDisplay
        label="Primeras filas de la matriz de diseño X y de y"
        matrix={rows.slice(0, SHOWN_ROWS).map((r) => [1, r.x1, r.x2, r.y])}
        format={(value) => formatNumber(value, 1)}
      />
    </VizFrame>
  );
}
