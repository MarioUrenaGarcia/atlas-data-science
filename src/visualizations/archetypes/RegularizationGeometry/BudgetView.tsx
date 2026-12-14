import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { lambdaForBudget, penalizedQuadratic } from '../../../lib/regression/regularization.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { num } from '../MultivariateExplorer/shared.ts';
import { CoefficientPlane } from './CoefficientPlane.tsx';
import { cornerZones, gram2, isZero, lambdaPathGrid, type Point } from './geometry.ts';
import type { RegularizationConfig } from './schema.ts';

const STEPS = 40;
const STEPS_PER_SECOND = 12;
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

interface BudgetViewProps {
  config: RegularizationConfig;
  title: string;
}

function constrained(gram: number[][], target: Point, s: number, lasso: boolean): Point {
  // The disc ||b|| <= s is the ridge region (1/2)||b||^2 <= s^2 / 2.
  const alpha = lasso ? 1 : 0;
  const budget = lasso ? s : (s * s) / 2;
  const b = penalizedQuadratic(gram, target, lambdaForBudget(gram, target, budget, alpha), alpha);
  return [b[0] ?? 0, b[1] ?? 0];
}

function zerosText(point: Point): string {
  const zeros = point.filter(isZero).length;
  return zeros === 0 ? 'ninguno en cero' : zeros === 1 ? 'uno en cero' : 'los dos en cero';
}

/**
 * The constrained form of both penalties side by side with the same budget
 * s: the diamond |b1| + |b2| <= s and the disc sqrt(b1^2 + b2^2) <= s.
 * Playing shrinks s from a value where neither constraint binds down to the
 * chosen one. The ellipses grow from the least squares point until they
 * first touch each region; on the diamond the first contact is often a
 * corner, where one coefficient is exactly zero, and the shaded wedges mark
 * every least squares point for which that happens. On the disc the
 * contact point has a zero only when the least squares point is already on
 * an axis.
 */
export function BudgetView({ config, title }: BudgetViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('s', 'Presupuesto de la restricción', 's', 0.1, 3, 0.05, initial.s ?? 1, 2),
      num('b1', 'Estimación de mínimos cuadrados del primer coeficiente', 'β̂₁', -3, 3, 0.05, initial.b1 ?? 2, 2),
      num('b2', 'Estimación de mínimos cuadrados del segundo coeficiente', 'β̂₂', -3, 3, 0.05, initial.b2 ?? 0.8, 2),
      num('rho', 'Correlación entre los predictores', 'ρ', -0.9, 0.9, 0.05, initial.rho ?? 0.3, 2),
      { type: 'toggle' as const, key: 'zonas', label: 'Sombrear las zonas de esquina del rombo', default: (initial.zonas ?? 1) === 1 },
    ],
    [initial.s, initial.b1, initial.b2, initial.rho, initial.zonas],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const sEnd = Number(v.s);
  const rho = Number(v.rho);
  const t1 = Number(v.b1);
  const t2 = Number(v.b2);
  const target: Point = [t1, t2];
  const gram = useMemo(() => gram2(rho), [rho]);
  const sStart = Math.max(sEnd, Math.abs(t1) + Math.abs(t2), Math.hypot(t1, t2)) + 0.2;
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: STEPS_PER_SECOND,
    resetKey: `${sEnd}|${rho}|${t1}|${t2}`,
    autoplay: false,
    startAtEnd: true,
  });
  const s = sStart + ((sEnd - sStart) * index) / STEPS;
  const lassoPoint = constrained(gram, target, s, true);
  const ridgePoint = constrained(gram, target, s, false);
  const paths = useMemo(() => {
    const along = (alpha: number): Point[] =>
      lambdaPathGrid([t1, t2], rho, alpha).map((l) => {
        const b = penalizedQuadratic(gram, [t1, t2], l, alpha);
        return [b[0] ?? 0, b[1] ?? 0];
      });
    return { lasso: along(1), ridge: along(0) };
  }, [gram, t1, t2, rho]);
  const zones = v.zonas ? cornerZones(s) : [];
  const names = config.nombres ?? ['β₁', 'β₂'];
  const description =
    `Presupuesto s = ${f2(s)} con mínimos cuadrados en (${f2(t1)}, ${f2(t2)}) y correlación ${f2(rho)}. ` +
    `Con el rombo la estimación es (${f3(lassoPoint[0])}, ${f3(lassoPoint[1])}), ${zerosText(lassoPoint)}; ` +
    `con el disco es (${f3(ridgePoint[0])}, ${f3(ridgePoint[1])}), ${zerosText(ridgePoint)}.`;
  const onDrag = ([a, b]: Point) => {
    parameters.set('b1', a);
    parameters.set('b2', b);
  };

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Presupuesto s', value: `${f2(s)} (final ${f2(sEnd)})` },
        { label: 'Mínimos cuadrados', value: `${f2(t1)}, ${f2(t2)}`, color: DATA_COLORS.primary },
        { label: 'Con el rombo L1', value: `${f3(lassoPoint[0])}, ${f3(lassoPoint[1])}`, color: DATA_COLORS.quaternary },
        { label: 'Con el disco L2', value: `${f3(ridgePoint[0])}, ${f3(ridgePoint[1])}`, color: DATA_COLORS.tertiary },
        { label: 'Coeficientes en cero (rombo y disco)', value: `${lassoPoint.filter(isZero).length} y ${ridgePoint.filter(isZero).length}` },
      ]}
      legend={[
        { label: 'Curvas de nivel de la pérdida', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Rombo |b₁| + |b₂| ≤ s', color: DATA_COLORS.quaternary },
        { label: 'Disco b₁² + b₂² ≤ s²', color: DATA_COLORS.tertiary },
        { label: 'Zonas que caen en una esquina', color: DATA_COLORS.highlight },
        { label: 'Estimación restringida', color: DATA_COLORS.secondary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\lVert\\hat{\\boldsymbol\\beta}\\rVert_1 \\le ${f2(s)}:\\ (${f2(lassoPoint[0])},\\ ${f2(lassoPoint[1])})\\qquad \\lVert\\hat{\\boldsymbol\\beta}\\rVert_2 \\le ${f2(s)}:\\ (${f2(ridgePoint[0])},\\ ${f2(ridgePoint[1])})`}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <CoefficientPlane
          label={`Restricción L1, el rombo. ${description}`}
          target={target}
          rho={rho}
          estimate={lassoPoint}
          alpha={1}
          budget={s}
          regionColor={DATA_COLORS.quaternary}
          path={paths.lasso}
          zones={zones}
          names={names}
          onDrag={onDrag}
        />
        <CoefficientPlane
          label={`Restricción L2, el disco. ${description}`}
          target={target}
          rho={rho}
          estimate={ridgePoint}
          alpha={0}
          budget={(s * s) / 2}
          regionColor={DATA_COLORS.tertiary}
          path={paths.ridge}
          names={names}
          onDrag={onDrag}
        />
      </div>
    </VizFrame>
  );
}
