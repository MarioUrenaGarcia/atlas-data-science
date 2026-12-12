import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { SurfacePlot3D, type AxisDef } from '../../core/three/index.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { alignedRange, leastSquares, sumOfSquares, toPairs, type LineFit } from './common.ts';
import type { RegressionConfig } from './schema.ts';

const STEPS = 150;
const STEPS_PER_SECOND = 30;
const LEVEL_COUNT = 6;
const f2 = (x: number) => formatNumber(x, 2);

interface SseSurfaceViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * The sum of squared residuals as a surface over the plane of the two
 * coefficients. It is a bowl with a single lowest point; at that point both
 * partial derivatives vanish, which is exactly the system of normal
 * equations. The reproduction descends the bowl by gradient steps from the
 * starting coefficients, and the readouts show the two derivatives
 * shrinking to zero.
 */
export function SseSurfaceView({ config, title }: SseSurfaceViewProps) {
  const pairs = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const best = useMemo<LineFit>(() => leastSquares(pairs) ?? { intercept: 0, slope: 0 }, [pairs]);
  const n = pairs.length;
  const sxxRaw = pairs.reduce((s, p) => s + p.x * p.x, 0);
  const span0 = Math.max(4, Math.abs(best.intercept) * 1.5);
  const span1 = Math.max(1, Math.abs(best.slope) * 1.5);
  const range0 = alignedRange(best.intercept - span0, best.intercept + span0, 1);
  const range1 = alignedRange(best.slope - span1, best.slope + span1, 0.5);
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('ordenada', 'Ordenada de partida', 'b₀', range0[0], range0[1], 0.5, initial.ordenada ?? range0[0] + 1, 1),
      num('pendiente', 'Pendiente de partida', 'b₁', range1[0], range1[1], 0.05, initial.pendiente ?? range1[1] - 0.5, 2),
    ],
    [range0, range1, initial.ordenada, initial.pendiente],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const start: LineFit = { intercept: Number(v.ordenada), slope: Number(v.pendiente) };
  // The Hessian of S is 2 X^T X; for a quadratic the fastest fixed step is
  // 2 / (largest + smallest eigenvalue of the Hessian), and for the 2 by 2
  // matrix X^T X the sum of its eigenvalues is its trace, n + sum of x squared.
  const rate = 1 / (n + sxxRaw);
  const path = useMemo(() => {
    const list: [number, number][] = [[start.intercept, start.slope]];
    let b0 = start.intercept;
    let b1 = start.slope;
    for (let k = 0; k < STEPS; k += 1) {
      let g0 = 0;
      let g1 = 0;
      for (const p of pairs) {
        const r = p.y - b0 - b1 * p.x;
        g0 += -2 * r;
        g1 += -2 * r * p.x;
      }
      b0 -= rate * g0;
      b1 -= rate * g1;
      list.push([b0, b1]);
    }
    return list;
  }, [pairs, start.intercept, start.slope, rate]);
  const [step, setStep] = useResettableState(`${start.intercept}|${start.slope}`, () => 0);
  const playback = usePlayback({
    step: () => setStep((s) => Math.min(STEPS, s + 1)),
    reset: () => setStep(() => 0),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
    autoplay: false,
  });
  const [b0, b1] = path[step] ?? [start.intercept, start.slope];
  const current: LineFit = { intercept: b0, slope: b1 };
  const sse = sumOfSquares(pairs, current);
  const minimum = sumOfSquares(pairs, best);
  const g0 = pairs.reduce((s, p) => s - 2 * (p.y - b0 - b1 * p.x), 0);
  const g1 = pairs.reduce((s, p) => s - 2 * p.x * (p.y - b0 - b1 * p.x), 0);
  const corners = [
    sumOfSquares(pairs, { intercept: range0[0], slope: range1[0] }),
    sumOfSquares(pairs, { intercept: range0[0], slope: range1[1] }),
    sumOfSquares(pairs, { intercept: range0[1], slope: range1[0] }),
    sumOfSquares(pairs, { intercept: range0[1], slope: range1[1] }),
  ];
  const zMax = Math.max(...corners);
  const axisX = useMemo<AxisDef>(() => ({ name: 'ordenada b₀', min: range0[0], max: range0[1] }), [range0]);
  const axisY = useMemo<AxisDef>(() => ({ name: 'pendiente b₁', min: range1[0], max: range1[1] }), [range1]);
  const axisZ = useMemo<AxisDef>(() => ({ name: 'suma de cuadrados S', min: 0, max: zMax }), [zMax]);
  const f = useMemo(() => (p: number, q: number) => sumOfSquares(pairs, { intercept: p, slope: q }), [pairs]);
  const levels = useMemo(() => Array.from({ length: LEVEL_COUNT }, (_, k) => minimum + ((zMax - minimum) * (k + 1) ** 2) / (LEVEL_COUNT + 1) ** 2), [minimum, zMax]);
  const visiblePath = useMemo(() => path.slice(0, step + 1), [path, step]);
  const point = useMemo(() => ({ x: b0, y: b1, label: `S = ${f2(sse)}` }), [b0, b1, sse]);
  const description =
    `Paso ${step} del descenso: b₀ = ${f2(b0)}, b₁ = ${f2(b1)} y suma de cuadrados ${f2(sse)}. ` +
    `Derivadas parciales ${f2(g0)} y ${f2(g1)}; en el mínimo, b₀ = ${f2(best.intercept)} y b₁ = ${f2(best.slope)}, las dos valen cero y la suma es ${f2(minimum)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      graphic="canvas"
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Paso del descenso', value: `${step} de ${STEPS}` },
        { label: 'Coeficientes actuales', value: `${f2(b0)}, ${f2(b1)}` },
        { label: 'Suma de cuadrados S', value: f2(sse), color: DATA_COLORS.secondary },
        { label: '∂S/∂b₀', value: f2(g0) },
        { label: '∂S/∂b₁', value: f2(g1) },
        { label: 'Mínimo: solución de las ecuaciones normales', value: `${f2(best.intercept)}, ${f2(best.slope)}`, color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Superficie de la suma de cuadrados', color: DATA_COLORS.primary },
        { label: 'Camino del descenso', color: DATA_COLORS.highlight, shape: 'line' as const },
        { label: 'Coeficientes actuales', color: DATA_COLORS.secondary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\frac{\\partial S}{\\partial b_0} = -2\\sum e_i = ${f2(g0)},\\quad \\frac{\\partial S}{\\partial b_1} = -2\\sum x_i e_i = ${f2(g1)},\\quad S = ${f2(sse)}`}
      />
      <SurfacePlot3D
        label={description}
        f={f}
        x={axisX}
        y={axisY}
        z={axisZ}
        levels={levels}
        point={point}
        path={visiblePath}
      />
    </VizFrame>
  );
}

