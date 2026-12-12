import { useMemo } from 'react';
import {
  allLabelings,
  intervalRealizes,
  separatingLine,
  thresholdRealizes,
  type SeparatingLine,
} from '../../../lib/ml/theory.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import styles from './LearningTheoryViz.module.css';
import type { HypothesisClass, LearningTheoryConfig } from './schema.ts';

const LABELINGS_PER_SECOND = 1;
const SHADE_CELLS = 24;
const THUMB = 52;
const UNIT: [number, number] = [0, 1];
const LINE_Y = 0.5;
const DEFAULT_PLANE: [number, number][] = [
  [0.25, 0.3],
  [0.75, 0.35],
  [0.45, 0.8],
];
const DEFAULT_LINE: [number, number][] = [
  [0.3, LINE_Y],
  [0.7, LINE_Y],
];

const CLASS_INFO: Record<HypothesisClass, { label: string; vc: string; tex: string }> = {
  semiplanos: { label: 'semiplanos del plano', vc: '3', tex: 'h(\\mathbf{x}) = \\mathbf{1}\\{\\mathbf{w}^\\top \\mathbf{x} > b\\}' },
  intervalos: { label: 'intervalos de la recta', vc: '2', tex: 'h(x) = \\mathbf{1}\\{a \\le x \\le b\\}' },
  umbrales: { label: 'umbrales de la recta', vc: '1', tex: 'h(x) = \\mathbf{1}\\{x \\ge t\\}' },
  todas: { label: 'todas las funciones', vc: '\\infty', tex: 'h \\in \\{0, 1\\}^{\\mathcal{X}}' },
};

function labelColor(label: number): string {
  return label === 1 ? DATA_COLORS.secondary : DATA_COLORS.primary;
}

interface Verdict {
  realized: boolean;
  line: SeparatingLine | null;
}

function judge(kind: HypothesisClass, points: readonly [number, number][], labels: readonly number[]): Verdict {
  const xs = points.map((p) => p[0]);
  switch (kind) {
    case 'semiplanos': {
      const line = separatingLine(points.map(([x, y]) => ({ x, y })), labels);
      return { realized: line !== null, line };
    }
    case 'intervalos':
      return { realized: intervalRealizes(xs, labels), line: null };
    case 'umbrales':
      return { realized: thresholdRealizes(xs, labels), line: null };
    case 'todas':
      return { realized: true, line: null };
  }
}

/** Positive region on the line for a realizable interval or threshold labeling. */
function positiveSpan(
  kind: HypothesisClass,
  xs: readonly number[],
  labels: readonly number[],
): [number, number] | null {
  const order = xs.map((x, i) => ({ x, label: labels[i] ?? 0 })).sort((a, b) => a.x - b.x);
  const positives = order.filter((item) => item.label === 1).map((item) => item.x);
  if (positives.length === 0) return null;
  const first = Math.min(...positives);
  const last = Math.max(...positives);
  const before = order.filter((item) => item.x < first).map((item) => item.x);
  const after = order.filter((item) => item.x > last).map((item) => item.x);
  const left = before.length > 0 ? (Math.max(...before) + first) / 2 : 0;
  const right = kind === 'umbrales' || after.length === 0 ? 1 : (last + Math.min(...after)) / 2;
  return [left, right];
}

interface ShatterViewProps {
  config: LearningTheoryConfig;
  title: string;
}

/**
 * Shattering: a class shatters a set of points when it produces every one
 * of the 2^n labelings of them. Playback walks through the labelings and,
 * for each one, shows a hypothesis of the class that produces it or marks
 * it as impossible. The points can be dragged: three points in general
 * position are shattered by half planes, three collinear points are not,
 * and no four points ever are, which is why the VC dimension is 3.
 */
export function ShatterView({ config, title }: ShatterViewProps) {
  const kind: HypothesisClass = config.clase ?? 'semiplanos';
  const onLine = kind === 'intervalos' || kind === 'umbrales';
  const startPoints = useMemo<[number, number][]>(
    () =>
      (config.puntos ?? (onLine ? DEFAULT_LINE : DEFAULT_PLANE)).map(([x, y]) => [x, onLine ? LINE_Y : y]),
    [config.puntos, onLine],
  );
  const [points, setPoints] = useResettableState(JSON.stringify(startPoints), () => startPoints);
  const n = points.length;
  const total = 2 ** n;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [num('etiquetado', 'Etiquetado mostrado', 'k', 0, total - 1, 1, Math.min(total - 1, initial.etiquetado ?? 0), 0)],
    [total, initial.etiquetado],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const index = Math.min(total - 1, Number(v.etiquetado));
  const labelings = useMemo(() => allLabelings(n), [n]);
  const verdicts = useMemo(() => labelings.map((labels) => judge(kind, points, labels)), [labelings, kind, points]);
  const labels = labelings[index] ?? [];
  const verdict = verdicts[index] ?? { realized: false, line: null };
  const realizedCount = verdicts.filter((item) => item.realized).length;
  const shattered = realizedCount === total;
  const playback = usePlayback({
    step: () => parameters.set('etiquetado', Math.min(total - 1, index + 1)),
    reset: () => parameters.set('etiquetado', 0),
    rate: LABELINGS_PER_SECOND,
    done: index >= total - 1,
    autoplay: false,
  });
  const labelText = labels.join('');
  const description =
    `${n} puntos y la clase de ${CLASS_INFO[kind].label}. Etiquetado ${index + 1} de ${total} (${labelText}): ` +
    `${verdict.realized ? 'alguna hipótesis lo produce' : 'ninguna hipótesis lo produce'}. ` +
    `La clase produce ${realizedCount} de los ${total} etiquetados: ${shattered ? 'fragmenta a estos puntos' : 'no los fragmenta'}.`;
  const moveTo = (i: number, px: number, py: number, scales: { x: { invert: (v: number) => number }; y: { invert: (v: number) => number } }) => {
    const clamp = (value: number) => Math.min(0.97, Math.max(0.03, value));
    setPoints((previous) =>
      previous.map((p, j) => (j === i ? [clamp(scales.x.invert(px)), onLine ? LINE_Y : clamp(scales.y.invert(py))] : p)),
    );
  };

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Puntos n', value: String(n) },
        { label: 'Etiquetados posibles 2ⁿ', value: String(total) },
        { label: 'Etiquetados que produce la clase', value: String(realizedCount), color: DATA_COLORS.positive },
        { label: '¿Fragmenta a los puntos?', value: shattered ? 'sí' : `no, faltan ${total - realizedCount}` },
        { label: 'Etiquetado actual', value: `${labelText}: ${verdict.realized ? 'posible' : 'imposible'}` },
        { label: 'Dimensión VC de la clase', value: CLASS_INFO[kind].vc.replace('\\infty', 'infinita') },
      ]}
      legend={[
        { label: 'Etiqueta 1', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Etiqueta 0', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Región que la hipótesis marca con 1', color: DATA_COLORS.secondary },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`${CLASS_INFO[kind].tex},\\quad (y_1, \\dots, y_{${n}}) = (${labels.join(', ')}),\\quad \\Pi_{\\mathcal{H}}(${n}) \\ge ${realizedCount}\\ \\text{de}\\ 2^{${n}} = ${total}`}
      />
      <FunctionPlot
        xDomain={UNIT}
        yDomain={UNIT}
        aspect={onLine ? 0.45 : 0.75}
        interactive
        xLabel={onLine ? 'x' : 'x₁'}
        label={description}
        curves={[]}
        background={({ x, y, box }) => {
          if (!verdict.realized) return null;
          if (kind === 'semiplanos' && verdict.line) {
            const line = verdict.line;
            const cells = [];
            for (let i = 0; i < SHADE_CELLS; i += 1) {
              for (let j = 0; j < SHADE_CELLS; j += 1) {
                const cx = (i + 0.5) / SHADE_CELLS;
                const cy = (j + 0.5) / SHADE_CELLS;
                if (line.normal[0] * cx + line.normal[1] * cy > line.offset) {
                  cells.push(
                    <rect
                      key={`${i}-${j}`}
                      x={x(i / SHADE_CELLS)}
                      y={y((j + 1) / SHADE_CELLS)}
                      width={x(1 / SHADE_CELLS) - x(0) + 0.5}
                      height={y(0) - y(1 / SHADE_CELLS) + 0.5}
                      fill={DATA_COLORS.secondary}
                      fillOpacity={0.14}
                    />,
                  );
                }
              }
            }
            const [nx, ny] = line.normal;
            const base = [nx * line.offset, ny * line.offset];
            const a = [(base[0] ?? 0) - 3 * ny, (base[1] ?? 0) + 3 * nx];
            const b = [(base[0] ?? 0) + 3 * ny, (base[1] ?? 0) - 3 * nx];
            return (
              <g aria-hidden="true">
                {cells}
                <line x1={x(a[0] ?? 0)} y1={y(a[1] ?? 0)} x2={x(b[0] ?? 0)} y2={y(b[1] ?? 0)} stroke={DATA_COLORS.text} strokeWidth={2} />
              </g>
            );
          }
          if (kind === 'todas') return null;
          const span = positiveSpan(kind, points.map((p) => p[0]), labels);
          if (!span) return null;
          return (
            <rect
              aria-hidden="true"
              x={x(span[0])}
              y={box.inner.top}
              width={x(span[1]) - x(span[0])}
              height={box.inner.height}
              fill={DATA_COLORS.secondary}
              fillOpacity={0.14}
            />
          );
        }}
      >
        {(scales) => (
          <>
            {onLine && (
              <line
                aria-hidden="true"
                x1={scales.x(0)}
                x2={scales.x(1)}
                y1={scales.y(LINE_Y)}
                y2={scales.y(LINE_Y)}
                stroke={DATA_COLORS.muted}
                strokeWidth={2}
              />
            )}
            {!verdict.realized && (
              <text
                x={scales.box.inner.left + scales.box.inner.width / 2}
                y={scales.box.inner.top + 18}
                textAnchor="middle"
                fontSize={13}
                fill="var(--color-danger)"
              >
                <tspan x={scales.box.inner.left + scales.box.inner.width / 2}>Ninguna hipótesis de la clase</tspan>
                <tspan x={scales.box.inner.left + scales.box.inner.width / 2} dy={16}>
                  produce este etiquetado
                </tspan>
              </text>
            )}
            {points.map(([px, py], i) => (
              <DraggablePoint
                key={i}
                x={scales.x(px)}
                y={scales.y(py)}
                radius={9}
                color={labelColor(labels[i] ?? 0)}
                label={`Punto ${i + 1}, etiqueta ${labels[i] ?? 0}`}
                valueText={`x = ${formatNumber(px, 2)}${onLine ? '' : `, y = ${formatNumber(py, 2)}`}`}
                axis={onLine ? 'x' : 'both'}
                onDrag={(dx, dy) => moveTo(i, dx, dy, scales)}
              />
            ))}
          </>
        )}
      </FunctionPlot>
      <div className={styles.thumbs} role="group" aria-label="Todos los etiquetados">
        {labelings.map((labeling, k) => (
          <button
            key={k}
            type="button"
            className={`${styles.thumb} ${verdicts[k]?.realized ? styles.realized : styles.missing} ${k === index ? styles.active : ''}`}
            aria-label={`Etiquetado ${labeling.join('')}: ${verdicts[k]?.realized ? 'posible' : 'imposible'}`}
            aria-pressed={k === index}
            onClick={() => parameters.set('etiquetado', k)}
          >
            <svg width={THUMB} height={onLine ? THUMB / 2 : THUMB} aria-hidden="true">
              {points.map(([px, py], i) => (
                <circle
                  key={i}
                  cx={4 + px * (THUMB - 8)}
                  cy={onLine ? THUMB / 4 : 4 + (1 - py) * (THUMB - 8)}
                  r={5}
                  fill={labelColor(labeling[i] ?? 0)}
                />
              ))}
            </svg>
          </button>
        ))}
      </div>
      <p className={styles.note}>
        Borde continuo: la clase produce el etiquetado. Borde punteado: ninguna hipótesis lo produce. Los puntos se pueden arrastrar.
      </p>
    </VizFrame>
  );
}
