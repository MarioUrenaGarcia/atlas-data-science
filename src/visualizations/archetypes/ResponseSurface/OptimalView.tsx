import { useCallback, useMemo, useState } from 'react';
import {
  coordinateExchange,
  dCriterion,
  predictionVarianceFunction,
  type ModelKind,
  type Point2,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ContourMap } from '../../core/plane/ContourMap.tsx';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ResponseSurface.module.css';
import type { OptimalConfig } from './schema.ts';

const STEPS_PER_SECOND = 2;
// Caps the variance of singular designs so the log scale of the map stays finite.
const MAX_VARIANCE = 1e6;
const DEFAULT_LEVELS = [-1, -0.5, 0, 0.5, 1];
const DOMAIN: [[number, number], [number, number]] = [
  [-1.15, 1.15],
  [-1.15, 1.15],
];
const MODEL_LABELS: Record<ModelKind, string> = {
  lineal: 'Primer orden: 1, x₁, x₂',
  interaccion: 'Con interacción: 1, x₁, x₂, x₁x₂',
  cuadratico: 'Cuadrático completo',
};
const PARAMETERS: Record<ModelKind, number> = { lineal: 3, interaccion: 4, cuadratico: 6 };

interface State {
  points: Point2[];
  history: Point2[][];
  step: number;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** Draggable design points with the D criterion and a coordinate-exchange search for a D-optimal design. */
export function OptimalView({ config, title }: { config: OptimalConfig; title: string }) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'modelo',
        label: 'Modelo',
        options: (['lineal', 'interaccion', 'cuadratico'] as const).map((m) => ({
          value: m,
          label: MODEL_LABELS[m],
        })),
        default: config.modelo,
      },
    ],
    [config.modelo],
  );
  const parameters = useParameters(definitions);
  const model = String(parameters.values.modelo) as ModelKind;
  const levels = config.niveles ?? DEFAULT_LEVELS;
  const start = useMemo(() => config.puntos.map(([x1, x2]) => ({ x1, x2 })), [config.puntos]);
  const [run, setRun] = useState(0);
  const [state, update] = useResettableState<State>(`${model}|${run}`, () => ({
    points: start,
    history: coordinateExchange(model, start, levels, 6),
    step: 0,
  }));
  const playback = usePlayback({
    step: () =>
      update((s) => {
        const step = Math.min(s.history.length - 1, s.step + 1);
        return { ...s, step, points: s.history[step] ?? s.points };
      }),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: state.step >= state.history.length - 1,
  });
  const points = state.points;
  const varianceAt = useMemo(() => predictionVarianceFunction(model, points), [model, points]);
  const logVariance = useCallback(
    (x1: number, x2: number) => Math.log(Math.min(MAX_VARIANCE, varianceAt({ x1, x2 }))),
    [varianceAt],
  );
  const p = PARAMETERS[model];
  const det = dCriterion(model, points);
  const efficiency = det > 0 ? det ** (1 / p) / points.length : 0;
  const comparePoints = config.comparar?.map(([x1, x2]) => ({ x1, x2 }));
  const compareDet = comparePoints ? dCriterion(model, comparePoints) : null;
  const maxVariance = Math.max(
    ...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => varianceAt({ x1: a, x2: b }))),
  );
  const header = `|\\mathbf{X}^\\top\\mathbf{X}| = ${formatNumber(det, 3)},\\quad \\frac{|\\mathbf{X}^\\top\\mathbf{X}|^{1/p}}{n} = ${formatNumber(efficiency, 3)}\\quad (p = ${p},\\ n = ${points.length})`;
  const [n1, n2] = config.factores ?? ['x₁', 'x₂'];
  const description =
    `${points.length} corridas para el modelo ${MODEL_LABELS[model].toLowerCase()}. Determinante de la matriz de información ${formatNumber(det, 3)}; ` +
    `mayor varianza de predicción escalada en la rejilla ${formatNumber(maxVariance, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Determinante de XᵀX', value: formatNumber(det, 3), color: DATA_COLORS.highlight },
        { label: 'Eficiencia por corrida', value: formatNumber(efficiency, 3) },
        ...(compareDet !== null
          ? [{ label: 'Determinante del diseño de referencia', value: formatNumber(compareDet, 3) }]
          : []),
        { label: 'Mayor varianza de predicción escalada', value: formatNumber(maxVariance, 2) },
        { label: 'Pasos de intercambio', value: `${state.step} de ${state.history.length - 1}` },
      ]}
      legend={[
        {
          label: 'Corrida del diseño (se puede arrastrar)',
          color: DATA_COLORS.highlight,
          shape: 'circle',
        },
        ...(comparePoints
          ? [{ label: 'Diseño de referencia', color: DATA_COLORS.muted, shape: 'circle' as const }]
          : []),
        { label: 'Varianza de predicción (más oscuro, mayor)', color: DATA_COLORS.primary },
      ]}
      description={description}
      dataTable={{
        caption: 'Corridas del diseño',
        columns: ['Corrida', n1, n2],
        rows: points.map((q, i) => [String(i + 1), formatNumber(q.x1, 2), formatNumber(q.x2, 2)]),
      }}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        {state.step < state.history.length - 1
          ? 'Intercambio de coordenadas: cada corrida se mueve al nivel que más aumenta el determinante'
          : 'Arrastra las corridas para ver cómo cambia el determinante'}
      </p>
      <ContourMap
        f={logVariance}
        domain={DOMAIN}
        xLabel={n1}
        yLabel={n2}
        label={description}
        interactive
      >
        {({ x, y }) => (
          <g>
            <rect
              x={x(-1)}
              y={y(1)}
              width={x(1) - x(-1)}
              height={y(-1) - y(1)}
              fill="none"
              stroke={DATA_COLORS.text}
              strokeWidth={1.5}
            />
            {comparePoints?.map((q, i) => (
              <circle
                key={`c${i}`}
                cx={x(q.x1)}
                cy={y(q.x2)}
                r={9}
                fill="none"
                stroke={DATA_COLORS.muted}
                strokeWidth={2}
                strokeDasharray="3 2"
              />
            ))}
            {points.map((q, i) => (
              <DraggablePoint
                key={i}
                x={x(q.x1)}
                y={y(q.x2)}
                radius={7}
                color={DATA_COLORS.highlight}
                label={`Corrida ${i + 1}`}
                valueText={`${formatNumber(q.x1, 2)}, ${formatNumber(q.x2, 2)}`}
                onDrag={(px, py) => {
                  playback.pause();
                  update((s) => {
                    const moved = s.points.map((r, j) =>
                      j === i
                        ? {
                            x1: clamp(Math.round(x.invert(px) * 20) / 20),
                            x2: clamp(Math.round(y.invert(py) * 20) / 20),
                          }
                        : r,
                    );
                    // The search restarts from the dragged design, so playing again improves it.
                    return {
                      points: moved,
                      history: coordinateExchange(model, moved, levels, 6),
                      step: 0,
                    };
                  });
                }}
              />
            ))}
          </g>
        )}
      </ContourMap>
    </VizFrame>
  );
}
