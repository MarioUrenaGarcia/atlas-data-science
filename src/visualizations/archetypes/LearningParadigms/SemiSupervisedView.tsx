import { useMemo } from 'react';
import { knnClassify, propagateLabels } from '../../../lib/ml/classifiers.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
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
import { classColor, PLANE_DOMAINS, planeData, type PlaneDataId } from './planeData.ts';
import type { ParadigmsConfig } from './schema.ts';

const SWEEPS_PER_SECOND = 3;
const MAX_SWEEPS = 60;
const REGION_NEIGHBORS = 5;

interface SemiSupervisedViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Semi-supervised learning: only a handful of points carry labels and the
 * rest are unlabeled. Label propagation spreads the known labels along a
 * similarity graph, so the unlabeled points, which reveal the shape of the
 * classes, end up doing much of the work. The readouts compare it with a
 * classifier trained on the labeled points alone.
 */
export function SemiSupervisedView({ config, conceptId, title }: SemiSupervisedViewProps) {
  const kind: PlaneDataId = config.datos ?? 'lunas';
  const domain = PLANE_DOMAINS[kind];
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('etiquetados', 'Puntos etiquetados por clase', 'm', 1, 20, 1, initial.etiquetados ?? 2, 0),
      num('n', 'Puntos en total', 'n', 60, 300, 20, initial.n ?? 200, 0),
      num('ancho', 'Ancho de la similitud', 'h', 0.05, 0.6, 0.01, initial.ancho ?? 0.15, 2),
    ],
    [initial.etiquetados, initial.n, initial.ancho],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const perClass = Number(v.etiquetados);
  const n = Number(v.n);
  const bandwidth = Number(v.ancho);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const points = useMemo(() => planeData(kind, new Random(seed.seed), n), [kind, seed.seed, n]);
  // The first points of each class are the labeled ones; the generator already shuffles positions.
  const fixed = useMemo(() => {
    const seen = [0, 0];
    return points.map((p) => {
      const count = seen[p.label] ?? 0;
      seen[p.label] = count + 1;
      return count < perClass;
    });
  }, [points, perClass]);
  // An optional number of passes is run before showing the result, so a figure can open part way.
  const startSweeps = Math.min(MAX_SWEEPS, initial.pasadas ?? 0);
  const start = useMemo(() => {
    let scores = points.map((p, i) => (fixed[i] ? p.label : 0.5));
    for (let k = 0; k < startSweeps; k += 1) scores = propagateLabels(points, scores, fixed, bandwidth);
    return { scores, sweeps: startSweeps };
  }, [points, fixed, bandwidth, startSweeps]);
  const [state, update] = useResettableState(`${seed.seed}|${n}|${perClass}|${bandwidth}|${kind}`, () => start);
  const playback = usePlayback({
    step: () => update((previous) => ({ scores: propagateLabels(points, previous.scores, fixed, bandwidth), sweeps: previous.sweeps + 1 })),
    reset: () => update(() => start),
    rate: SWEEPS_PER_SECOND,
    done: state.sweeps >= MAX_SWEEPS,
    autoplay: false,
  });
  const labeled = points.filter((_, i) => fixed[i]);
  const unlabeledIdx = points.map((_, i) => i).filter((i) => !fixed[i]);
  const decided = unlabeledIdx.filter((i) => Math.abs((state.scores[i] ?? 0.5) - 0.5) > 0.01).length;
  const propagationAccuracy =
    unlabeledIdx.filter((i) => ((state.scores[i] ?? 0.5) >= 0.5 ? 1 : 0) === points[i]?.label).length / Math.max(1, unlabeledIdx.length);
  const supervisedAccuracy =
    unlabeledIdx.filter((i) => {
      const p = points[i];
      return p !== undefined && knnClassify(labeled, 1, p) === p.label;
    }).length / Math.max(1, unlabeledIdx.length);
  const region = (x: number, y: number) => {
    const nearest = points
      .map((p, i) => ({ d: (p.x - x) ** 2 + (p.y - y) ** 2, s: state.scores[i] ?? 0.5 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, REGION_NEIGHBORS);
    return nearest.reduce((s, item) => s + item.s, 0) / nearest.length;
  };
  const shown = points.map((p, i) => ({ ...p, label: (state.scores[i] ?? 0.5) >= 0.5 ? 1 : 0 }));
  const description =
    `${labeled.length} puntos etiquetados de ${n}. Tras ${state.sweeps} pasadas de propagación, ${decided} de ${unlabeledIdx.length} puntos sin etiqueta ya tienen una clase; ` +
    `exactitud ${formatProbability(propagationAccuracy)} contra ${formatProbability(supervisedAccuracy)} usando solo los puntos etiquetados.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Etiquetados / total', value: `${labeled.length} / ${n}` },
        { label: 'Pasadas de propagación', value: String(state.sweeps) },
        { label: 'Puntos sin etiqueta ya decididos', value: `${decided} de ${unlabeledIdx.length}` },
        { label: 'Exactitud con propagación', value: formatProbability(propagationAccuracy), color: DATA_COLORS.secondary },
        { label: 'Exactitud solo con etiquetados (1 vecino)', value: formatProbability(supervisedAccuracy), color: DATA_COLORS.primary },
      ]}
      legend={[
        { label: 'Clase 0', color: classColor(0), shape: 'circle' as const },
        { label: 'Clase 1', color: classColor(1), shape: 'circle' as const },
        { label: 'Punto etiquetado', color: DATA_COLORS.text, shape: 'square' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`s_i \\leftarrow \\frac{\\sum_{j \\ne i} w_{ij} s_j}{\\sum_{j \\ne i} w_{ij}},\\quad w_{ij} = e^{-\\lVert \\mathbf{x}_i - \\mathbf{x}_j \\rVert^2 / (2 \\cdot ${formatNumber(bandwidth, 2)}^2)},\\quad \\text{pasada } ${state.sweeps}`}
      />
      <ClassPlane xDomain={domain.x} yDomain={domain.y} label={description} points={[]} region={region}>
        {(scales) => (
          <g aria-hidden="true">
            {shown.map((p, i) => {
              const score = state.scores[i] ?? 0.5;
              const undecided = !fixed[i] && Math.abs(score - 0.5) <= 0.01;
              return (
                <circle
                  key={i}
                  cx={scales.x(p.x)}
                  cy={scales.y(p.y)}
                  r={3.5}
                  fill={undecided ? DATA_COLORS.neutral : classColor(p.label)}
                  fillOpacity={undecided ? 0.6 : 0.35 + 0.65 * Math.abs(score - 0.5) * 2}
                />
              );
            })}
            {labeled.map((p, i) => (
              <rect
                key={`l${i}`}
                x={scales.x(p.x) - 7}
                y={scales.y(p.y) - 7}
                width={14}
                height={14}
                fill={classColor(p.label)}
                stroke={DATA_COLORS.text}
                strokeWidth={2.5}
              />
            ))}
          </g>
        )}
      </ClassPlane>
    </VizFrame>
  );
}
