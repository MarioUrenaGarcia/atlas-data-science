import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { elasticPenalty, penalizedQuadratic } from '../../../lib/regression/regularization.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { num } from '../MultivariateExplorer/shared.ts';
import { CoefficientPlane } from './CoefficientPlane.tsx';
import { gram2, isZero, lambdaPathGrid, type Point } from './geometry.ts';
import type { RegularizationConfig } from './schema.ts';

export type PlaneMode = 'ridge' | 'lasso' | 'elastic-net';

const STEPS = 40;
const STEPS_PER_SECOND = 12;
const LAMBDA_SLIDER_MAX = 3;
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

const MODE_NAMES: Record<PlaneMode, string> = { ridge: 'ridge', lasso: 'lasso', 'elastic-net': 'elastic net' };
const REGION_COLORS: Record<PlaneMode, string> = {
  ridge: DATA_COLORS.tertiary,
  lasso: DATA_COLORS.quaternary,
  'elastic-net': DATA_COLORS.olive,
};

interface PenaltyPlaneViewProps {
  config: RegularizationConfig;
  title: string;
  mode: PlaneMode;
}

/**
 * One penalty on the plane of two standardized coefficients. The loss of
 * least squares is a family of ellipses around the unpenalized estimate,
 * tilted by the correlation of the predictors; the penalty is a disc
 * (ridge), a diamond (lasso) or a rounded diamond (elastic net) around the
 * origin. Playing grows lambda from zero to the chosen value: the region
 * shrinks and the estimate slides along its path toward the origin. The
 * right panel draws both coefficients as functions of lambda.
 */
export function PenaltyPlaneView({ config, title, mode }: PenaltyPlaneViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('lambda', 'Intensidad de la penalización', 'λ', 0, LAMBDA_SLIDER_MAX, 0.05, initial.lambda ?? 0.8, 2),
      ...(mode === 'elastic-net' ? [num('alpha', 'Mezcla entre lasso (1) y ridge (0)', 'α', 0, 1, 0.05, initial.alpha ?? 0.5, 2)] : []),
      num('b1', 'Estimación de mínimos cuadrados del primer coeficiente', 'β̂₁', -3, 3, 0.05, initial.b1 ?? 2, 2),
      num('b2', 'Estimación de mínimos cuadrados del segundo coeficiente', 'β̂₂', -3, 3, 0.05, initial.b2 ?? 0.6, 2),
      num('rho', 'Correlación entre los predictores', 'ρ', -0.9, 0.9, 0.05, initial.rho ?? 0.4, 2),
    ],
    [mode, initial.lambda, initial.alpha, initial.b1, initial.b2, initial.rho],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const alpha = mode === 'ridge' ? 0 : mode === 'lasso' ? 1 : Number(v.alpha);
  const lambdaEnd = Number(v.lambda);
  const rho = Number(v.rho);
  const t1 = Number(v.b1);
  const t2 = Number(v.b2);
  const target: Point = [t1, t2];
  const gram = useMemo(() => gram2(rho), [rho]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: STEPS_PER_SECOND,
    resetKey: `${mode}|${lambdaEnd}|${alpha}|${rho}|${target[0]}|${target[1]}`,
    autoplay: false,
    startAtEnd: true,
  });
  const lambda = (lambdaEnd * index) / STEPS;
  const estimateVector = penalizedQuadratic(gram, target, lambda, alpha);
  const estimate: Point = [estimateVector[0] ?? 0, estimateVector[1] ?? 0];
  const budget = elasticPenalty(estimate, alpha);
  const path = useMemo<Point[]>(
    () =>
      lambdaPathGrid([t1, t2], rho, alpha).map((l) => {
        const b = penalizedQuadratic(gram, [t1, t2], l, alpha);
        return [b[0] ?? 0, b[1] ?? 0];
      }),
    [gram, t1, t2, rho, alpha],
  );
  const coefficientAt = (j: number) => (l: number) => penalizedQuadratic(gram, target, Math.max(0, l), alpha)[j] ?? 0;
  const zeros = estimate.filter(isZero).length;
  const shrink = Math.hypot(...estimate) / Math.max(1e-12, Math.hypot(...target));
  const names = config.nombres ?? ['β₁', 'β₂'];
  const yLow = Math.min(0, target[0], target[1]) - 0.3;
  const yHigh = Math.max(0, target[0], target[1]) + 0.3;
  const regionColor = REGION_COLORS[mode];
  const penaltyTex =
    mode === 'ridge'
      ? `\\tfrac{${f2(lambda)}}{2}\\lVert\\mathbf{b}\\rVert_2^2`
      : mode === 'lasso'
        ? `${f2(lambda)}\\lVert\\mathbf{b}\\rVert_1`
        : `${f2(lambda)}\\big(${f2(alpha)}\\lVert\\mathbf{b}\\rVert_1 + \\tfrac{${f2(1 - alpha)}}{2}\\lVert\\mathbf{b}\\rVert_2^2\\big)`;
  const formula = `\\hat{\\boldsymbol\\beta}_\\lambda = \\arg\\min_{\\mathbf{b}}\\ \\tfrac12(\\mathbf{b}-\\hat{\\boldsymbol\\beta})^\\top\\mathbf{C}(\\mathbf{b}-\\hat{\\boldsymbol\\beta}) + ${penaltyTex} = (${f2(estimate[0])},\\ ${f2(estimate[1])})`;
  const description =
    `${MODE_NAMES[mode]} con λ = ${f2(lambda)}${mode === 'elastic-net' ? ` y α = ${f2(alpha)}` : ''}, predictores con correlación ${f2(rho)}. ` +
    `Mínimos cuadrados (${f2(target[0])}, ${f2(target[1])}); estimación penalizada (${f3(estimate[0])}, ${f3(estimate[1])}), ` +
    `${zeros === 0 ? 'ningún coeficiente es exactamente cero' : zeros === 1 ? 'un coeficiente es exactamente cero' : 'los dos coeficientes son exactamente cero'}. ` +
    `La norma del vector quedó en ${f2(100 * shrink)} % de la de mínimos cuadrados.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'λ actual', value: `${f2(lambda)} de ${f2(lambdaEnd)}` },
        { label: 'Mínimos cuadrados', value: `${f2(target[0])}, ${f2(target[1])}`, color: DATA_COLORS.primary },
        { label: `Estimación ${MODE_NAMES[mode]}`, value: `${f3(estimate[0])}, ${f3(estimate[1])}`, color: DATA_COLORS.secondary },
        { label: 'Coeficientes exactamente en cero', value: String(zeros) },
        { label: 'Penalización gastada', value: f3(budget), color: regionColor },
        { label: 'Norma relativa a mínimos cuadrados', value: `${f2(100 * shrink)} %` },
      ]}
      legend={[
        { label: 'Curvas de nivel de la pérdida', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Región permitida por la penalización', color: regionColor },
        { label: 'Estimación penalizada', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Camino al crecer λ', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <FormulaLine tex={formula} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <CoefficientPlane
          label={`Plano de los coeficientes. ${description}`}
          target={target}
          rho={rho}
          estimate={estimate}
          alpha={alpha}
          budget={budget}
          regionColor={regionColor}
          path={path}
          names={names}
          onDrag={([a, b]) => {
            parameters.set('b1', a);
            parameters.set('b2', b);
          }}
        />
        <FunctionPlot
          xDomain={[0, LAMBDA_SLIDER_MAX]}
          yDomain={[yLow, yHigh]}
          aspect={0.82}
          xLabel="λ"
          label={`Coeficientes ${MODE_NAMES[mode]} como funciones de λ; la línea vertical marca λ = ${f2(lambda)}`}
          curves={[
            { f: coefficientAt(0), color: DATA_COLORS.secondary, width: 2.5 },
            { f: coefficientAt(1), color: DATA_COLORS.highlight, width: 2.5 },
            { f: () => 0, color: DATA_COLORS.muted, width: 1 },
          ]}
          overlay={(scales) => (
            <g>
              <text x={scales.x(LAMBDA_SLIDER_MAX) - 4} y={scales.y(coefficientAt(0)(LAMBDA_SLIDER_MAX)) - 6} textAnchor="end" fontSize={12} fill={DATA_COLORS.secondary}>
                {names[0]}
              </text>
              <text x={scales.x(LAMBDA_SLIDER_MAX) - 4} y={scales.y(coefficientAt(1)(LAMBDA_SLIDER_MAX)) + 14} textAnchor="end" fontSize={12} fill={DATA_COLORS.highlight}>
                {names[1]}
              </text>
            </g>
          )}
        >
          {(scales) => (
            <g aria-hidden="true">
              <line x1={scales.x(lambda)} x2={scales.x(lambda)} y1={scales.y(yLow)} y2={scales.y(yHigh)} stroke={DATA_COLORS.muted} strokeDasharray="4 3" />
              <circle cx={scales.x(lambda)} cy={scales.y(estimate[0])} r={5} fill={DATA_COLORS.secondary} />
              <circle cx={scales.x(lambda)} cy={scales.y(estimate[1])} r={5} fill={DATA_COLORS.highlight} />
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
