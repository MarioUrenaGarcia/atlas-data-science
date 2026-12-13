import { line } from 'd3-shape';
import { useMemo, useState } from 'react';
import { leastSquares } from '../../../lib/dataprep/lifecycle.ts';
import { normalDensityRatio } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ScatterFrame } from '../../shared/ScatterCharts.tsx';

const N = 150;
const POINTS_PER_SECOND = 40;
/** Weights above this value are drawn at the same size so that one point does not cover the chart. */
const MAX_DRAWN_WEIGHT = 16;

/** Electricity demand against temperature: the true relation curves upward on hot days. */
function demand(x: number): number {
  return 20 + 1.5 * x + 0.8 * x * x;
}

function rmse(points: readonly [number, number][], predict: (x: number) => number): number {
  return Math.sqrt(
    points.reduce((a, [x, y]) => a + (y - predict(x)) ** 2, 0) / Math.max(1, points.length),
  );
}

/**
 * A linear model trained on mild days is used on hot days. The relation
 * between temperature and demand has not changed, only where the inputs
 * fall; the straight line, adequate where it was trained, misses the curve
 * in the new region. Weighting training points by p_new(x) / p_old(x)
 * moves the fit toward the region where it will be used.
 */
export function CovariateShiftView({
  title,
  shift,
  correct,
  seed: seed0,
}: {
  title: string;
  shift: number;
  correct: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'shift',
      label: 'Desplazamiento de la temperatura en producción',
      min: 0,
      max: 3,
      step: 0.1,
      default: shift,
      digits: 1,
    },
    {
      type: 'toggle',
      key: 'corregir',
      label: 'Ponderar el entrenamiento por importancia',
      default: correct,
    },
  ];
  const parameters = useParameters(definitions);
  const delta = Number(parameters.values.shift);
  const weighted = Boolean(parameters.values.corregir);
  const seed = useSeed(seed0);
  const { train, prod } = useMemo(() => {
    const random = new Random(seed.seed);
    const draw = (mu: number) =>
      Array.from({ length: N }, () => {
        const x = random.normal(mu, 1);
        return [x, demand(x) + random.normal(0, 1.5)] as [number, number];
      });
    return { train: draw(0), prod: draw(delta) };
  }, [delta, seed.seed]);
  const fitWith = (w?: readonly number[]) => {
    const design = train.map(([x]) => [1, x]);
    const scale = w ? w.map(Math.sqrt) : train.map(() => 1);
    const fit = leastSquares(
      design.map((r, i) => r.map((v) => v * (scale[i] ?? 1))),
      train.map(([, y], i) => y * (scale[i] ?? 1)),
    );
    const c = fit?.coefficients ?? [0, 0];
    return (x: number) => (c[0] ?? 0) + (c[1] ?? 0) * x;
  };
  const plain = fitWith();
  const importance = train.map(([x]) => normalDensityRatio(x, 0, 1, delta, 1));
  const reweighted = fitWith(importance);
  const weightSum = importance.reduce((a, b) => a + b, 0);
  // Kish effective sample size: how many equally weighted days the weighted sample is worth.
  const effectiveSize =
    weightSum ** 2 /
    Math.max(
      1e-12,
      importance.reduce((a, b) => a + b * b, 0),
    );
  const model = weighted ? reweighted : plain;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${delta}|${run}`, () =>
    reducedMotion ? N : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(N, v + 1)),
    stepMany: (count) => update((v) => Math.min(N, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: POINTS_PER_SECOND,
    done: shown >= N,
  });
  const prodShown = prod.slice(0, shown);
  const g = (v: number) => formatNumber(v, 2);
  const header = `p_{\\text{prod}}(x) \\ne p_{\\text{ent}}(x),\\ p(y \\mid x) \\text{ igual};\\quad w(x) = \\frac{p_{\\text{prod}}(x)}{p_{\\text{ent}}(x)}${weighted ? '\\ \\text{(aplicada)}' : ''}`;
  const description =
    `Temperatura de producción desplazada ${g(delta)} desviaciones. Error del modelo sin ponderar: ${g(rmse(train, plain))} en entrenamiento y ${g(rmse(prod, plain))} en producción; ` +
    `con ponderación por importancia: ${g(rmse(prod, reweighted))} en producción, con tamaño efectivo ${formatNumber(effectiveSize, 1)} de ${N} días.`;
  const xs = [...train, ...prod].map(([x]) => x);
  const ys = [...train, ...prod].map(([, y]) => y);
  const xDomain: [number, number] = [Math.min(...xs) - 0.2, Math.max(...xs) + 0.2];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Error en entrenamiento (RECM)', value: g(rmse(train, model)) },
        {
          label: 'Error en producción sin ponderar',
          value: g(rmse(prodShown.length > 0 ? prodShown : prod, plain)),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Error en producción con ponderación',
          value: g(rmse(prodShown.length > 0 ? prodShown : prod, reweighted)),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Tamaño efectivo con ponderación',
          value: `${formatNumber(effectiveSize, 1)} de ${N}`,
        },
      ]}
      legend={[
        { label: 'Días de entrenamiento', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Días en producción', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Relación verdadera', color: DATA_COLORS.muted, shape: 'dashed' },
        {
          label: weighted ? 'Recta ponderada' : 'Recta sin ponderar',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ScatterFrame
        xDomain={xDomain}
        yDomain={[Math.min(...ys) - 3, Math.max(...ys) + 3]}
        xLabel="Temperatura (estandarizada)"
        yLabel="Demanda eléctrica (MW)"
        label={description}
      >
        {({ x, y }) => {
          const grid = Array.from(
            { length: 60 },
            (_, i) => xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / 59,
          );
          const truth =
            line<number>()
              .x((v) => x(v))
              .y((v) => y(demand(v)))(grid) ?? '';
          return (
            <g aria-hidden="true">
              {train.map(([a, b], i) => (
                <circle
                  key={`t${i}`}
                  cx={x(a)}
                  cy={y(b)}
                  r={
                    weighted
                      ? 1.5 + 1.5 * Math.sqrt(Math.min(MAX_DRAWN_WEIGHT, importance[i] ?? 1))
                      : 3
                  }
                  fill={DATA_COLORS.primary}
                  fillOpacity={0.5}
                />
              ))}
              {prodShown.map(([a, b], i) => (
                <circle
                  key={`p${i}`}
                  cx={x(a)}
                  cy={y(b)}
                  r={3}
                  fill={DATA_COLORS.secondary}
                  fillOpacity={0.6}
                />
              ))}
              <path
                d={truth}
                fill="none"
                stroke={DATA_COLORS.muted}
                strokeWidth={2}
                strokeDasharray="6 4"
              />
              <line
                x1={x(xDomain[0])}
                y1={y(model(xDomain[0]))}
                x2={x(xDomain[1])}
                y2={y(model(xDomain[1]))}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2.5}
              />
            </g>
          );
        }}
      </ScatterFrame>
    </VizFrame>
  );
}
