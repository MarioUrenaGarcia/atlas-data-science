import { useMemo } from 'react';
import { kmeansStep, type Point } from '../../../lib/ml/classifiers.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { ClassPlane } from './ClassPlane.tsx';
import { classColor, PLANE_DOMAINS, planeData } from './planeData.ts';
import type { ParadigmsConfig } from './schema.ts';

const STEPS_PER_SECOND = 1.2;
const MAX_ITERATIONS = 20;
const CENTER_SALT = 0x6b3e;

interface KmeansState {
  centers: Point[];
  assignment: number[] | null;
  phase: 'asignar' | 'actualizar';
  iteration: number;
  inertia: number | null;
  changed: number;
}

interface UnsupervisedViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Unsupervised learning: the same kind of points arrive without labels,
 * and k-means looks for structure by itself. Each step alternates two
 * moves: assign every point to the nearest center, then move each center
 * to the mean of its points. The groups it finds can be compared with the
 * groups that generated the data, which the algorithm never saw.
 */
export function UnsupervisedView({ config, conceptId, title }: UnsupervisedViewProps) {
  const domain = PLANE_DOMAINS.grupos;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('k', 'Número de grupos buscados', 'k', 2, 6, 1, initial.k ?? 3, 0),
      num('n', 'Número de puntos', 'n', 30, 300, 15, initial.n ?? 150, 0),
      num('dispersion', 'Dispersión de los grupos', 's', 0.4, 2.5, 0.1, initial.dispersion ?? 1, 1),
      { type: 'toggle' as const, key: 'verdad', label: 'Mostrar los grupos que generaron los datos', default: (initial.verdad ?? 0) === 1 },
    ],
    [initial.k, initial.n, initial.dispersion, initial.verdad],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const k = Number(v.k);
  const n = Number(v.n);
  const spread = Number(v.dispersion);
  const truth = Boolean(v.verdad);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const points = useMemo(() => planeData('grupos', new Random(seed.seed), n, spread), [seed.seed, n, spread]);
  const start = useMemo((): KmeansState => {
    const random = new Random((seed.seed ^ CENTER_SALT) >>> 0);
    const centers = Array.from({ length: k }, () => {
      const p = points[random.int(0, points.length - 1)] ?? { x: 0, y: 0 };
      return { x: p.x, y: p.y };
    });
    return { centers, assignment: null, phase: 'asignar', iteration: 0, inertia: null, changed: points.length };
  }, [seed.seed, k, points]);
  const [state, update] = useResettableState(`${seed.seed}|${k}|${n}|${spread}`, () => start);
  const converged = state.phase === 'asignar' && state.iteration > 0 && state.changed === 0;
  const step = () =>
    update((previous) => {
      const result = kmeansStep(points, previous.centers);
      if (previous.phase === 'asignar') {
        const changed = previous.assignment
          ? result.assignment.filter((a, i) => a !== previous.assignment?.[i]).length
          : points.length;
        const inertia = points.reduce((s, p, i) => {
          const c = previous.centers[result.assignment[i] ?? 0] ?? { x: 0, y: 0 };
          return s + (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        }, 0);
        return { ...previous, assignment: result.assignment, phase: 'actualizar', inertia, changed };
      }
      return { ...previous, centers: result.centers, phase: 'asignar', iteration: previous.iteration + 1, inertia: result.inertia };
    });
  const playback = usePlayback({
    step,
    reset: () => update(() => start),
    rate: STEPS_PER_SECOND,
    done: converged || state.iteration >= MAX_ITERATIONS,
    autoplay: false,
  });
  const shown = points.map((p, i) => ({
    ...p,
    label: truth ? p.label : (state.assignment?.[i] ?? -1),
  }));
  const formula = !state.assignment
    ? `\\text{inicio: } ${k} \\text{ centros } \\boldsymbol{\\mu}_1, \\dots, \\boldsymbol{\\mu}_{${k}} \\text{ tomados al azar entre los } ${n} \\text{ puntos}`
    : state.phase === 'actualizar'
      ? `\\text{asignar: } c_i = \\arg\\min_{j} \\lVert \\mathbf{x}_i - \\boldsymbol{\\mu}_j \\rVert^2,\\quad \\text{cambian } ${state.changed} \\text{ puntos},\\quad J = ${formatNumber(state.inertia ?? 0, 1)}`
      : `\\text{actualizar: } \\boldsymbol{\\mu}_j = \\frac{1}{|C_j|}\\sum_{i \\in C_j} \\mathbf{x}_i,\\quad \\text{iteración } ${state.iteration},\\quad J = ${state.inertia === null ? '\\text{sin calcular}' : formatNumber(state.inertia, 1)}`;
  const description =
    `${n} puntos sin etiqueta y k = ${k} centros. Iteración ${state.iteration}, ${state.phase === 'actualizar' ? 'puntos recién asignados' : 'centros recién movidos'}; ` +
    `${state.inertia === null ? 'aún sin asignar' : `suma de distancias al cuadrado ${formatNumber(state.inertia, 1)}`}${converged ? '; las asignaciones ya no cambian' : ''}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Iteración', value: String(state.iteration) },
        { label: 'Siguiente paso', value: state.phase === 'asignar' ? 'asignar puntos' : 'mover centros' },
        { label: 'Suma de distancias² J', value: state.inertia === null ? 'sin calcular' : formatNumber(state.inertia, 1) },
        { label: 'Puntos que cambiaron de grupo', value: state.assignment ? String(state.changed) : 'ninguno asignado' },
        { label: 'Estado', value: converged ? 'convergió' : 'iterando' },
      ]}
      legend={[
        { label: 'Punto sin asignar', color: DATA_COLORS.neutral, shape: 'circle' as const },
        { label: 'Centro de un grupo', color: DATA_COLORS.text, shape: 'square' as const },
        { label: truth ? 'Color: grupo que generó el punto' : 'Color: grupo asignado', color: classColor(0) },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={formula} />
      <ClassPlane
        xDomain={domain.x}
        yDomain={domain.y}
        label={description}
        points={shown.filter((p) => p.label >= 0)}
      >
        {(scales) => (
          <g aria-hidden="true">
            {shown
              .filter((p) => p.label < 0)
              .map((p, i) => (
                <circle key={i} cx={scales.x(p.x)} cy={scales.y(p.y)} r={3.5} fill={DATA_COLORS.neutral} />
              ))}
            {state.centers.map((c, j) => (
              <rect
                key={j}
                x={scales.x(c.x) - 8}
                y={scales.y(c.y) - 8}
                width={16}
                height={16}
                fill={classColor(j)}
                stroke={DATA_COLORS.text}
                strokeWidth={2.5}
                transform={`rotate(45 ${scales.x(c.x)} ${scales.y(c.y)})`}
              />
            ))}
          </g>
        )}
      </ClassPlane>
    </VizFrame>
  );
}
