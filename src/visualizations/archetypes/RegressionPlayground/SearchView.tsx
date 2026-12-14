import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { allSubsets, bestBySize, bestModel, maskMembers, score, stepwisePath, type Criterion, type Direction, type SubsetModel } from '../../../lib/regression/selection.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { ModelCloud } from './ModelCloud.tsx';
import type { RegressionConfig } from './schema.ts';
import { SELECTION_P as P, SELECTION_TRUE_MASK, selectionSample } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

export type SearchMode = 'seleccion-por-pasos' | 'mejor-subconjunto';

const STEPS_PER_SECOND = 1;
const BAR_WIDTH = 0.6;
const f1 = (x: number) => formatNumber(x, 1);
const f2 = (x: number) => formatNumber(x, 2);

const DIRECTIONS: Record<Direction, string> = { adelante: 'hacia adelante', atras: 'hacia atrás', pasos: 'por pasos' };
const CRITERIA: Record<'aic' | 'bic' | 'cp' | 'r2-ajustada', string> = { aic: 'AIC', bic: 'BIC', cp: 'Cp de Mallows', 'r2-ajustada': 'R² ajustada' };
type FinalCriterion = keyof typeof CRITERIA;

/** Names x₁ to x₆ of the predictors in a model. */
function memberNames(mask: number): string {
  const members = maskMembers(mask, P);
  return members.length === 0 ? 'solo intercepto' : members.map((j) => `x${'₁₂₃₄₅₆'[j] ?? j + 1}`).join(', ');
}

interface SearchViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: SearchMode;
}

/**
 * Searches over the 64 subsets of six candidate predictors (three with real
 * effects, one noise predictor correlated with the first). In the stepwise
 * mode the reproduction walks the greedy path; the right panel shows the
 * score of every available move from the current model, and the search stops
 * when no move improves it. In the best subset mode the reproduction reveals
 * the best model of each size, and the right panel shows which predictors
 * each one contains.
 */
export function SearchView({ config, conceptId, title, mode }: SearchViewProps) {
  const initial = config.valores ?? {};
  const stepwise = mode === 'seleccion-por-pasos';
  const definitions = useMemo<ParameterDefinition[]>(() => {
    const list: ParameterDefinition[] = [];
    if (stepwise) {
      list.push({
        type: 'select' as const,
        key: 'direccion',
        label: 'Dirección',
        options: (Object.keys(DIRECTIONS) as Direction[]).map((value) => ({ value, label: DIRECTIONS[value] })),
        default: (['adelante', 'atras', 'pasos'] as const)[initial.direccion ?? 0] ?? 'adelante',
      });
    }
    list.push({
      type: 'select' as const,
      key: 'criterio',
      label: 'Criterio',
      options: (stepwise ? (['aic', 'bic'] as const) : (Object.keys(CRITERIA) as FinalCriterion[])).map((value) => ({ value, label: CRITERIA[value] })),
      default: (['aic', 'bic', 'cp', 'r2-ajustada'] as const)[initial.criterio ?? 1] ?? 'bic',
    });
    list.push(num('n', 'Observaciones', 'n', 15, 300, 1, initial.n ?? 60, 0));
    list.push(num('efecto', 'Escala de los efectos reales', 'c', 0.1, 2, 0.05, initial.efecto ?? 0.6, 2));
    list.push(num('rho', 'Correlación de x₄ (ruido) con x₁', 'ρ', 0, 0.95, 0.05, initial.rho ?? 0.7, 2));
    return list;
  }, [stepwise, initial.direccion, initial.criterio, initial.n, initial.efecto, initial.rho]);
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const direction = (v.direccion as Direction | undefined) ?? 'adelante';
  const criterion = (v.criterio as Criterion | undefined) ?? 'bic';
  const n = Number(v.n);
  const effect = Number(v.efecto);
  const rho = Number(v.rho);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const models = useMemo(() => {
    const sample = selectionSample(new Random(seed.seed), n, effect, rho);
    return allSubsets(sample.columns, sample.y);
  }, [seed.seed, n, effect, rho]);
  const best = useMemo(() => bestBySize(models), [models]);
  const path = useMemo(() => (stepwise ? stepwisePath(models, P, direction, criterion) : []), [stepwise, models, direction, criterion]);
  const { index, playback } = useStepTimeline({
    count: stepwise ? Math.max(0, path.length - 1) : P,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${mode}|${direction}|${criterion}|${n}|${effect}|${rho}`,
    autoplay: false,
    startAtEnd: true,
  });
  const byMask = new Map(models.map((m) => [m.mask, m]));
  const value = (m: SubsetModel) => (stepwise ? score(m, criterion) : m.rss);
  const winner = bestModel(models, criterion);
  const currentMask = stepwise ? (path[index]?.mask ?? 0) : (best[index]?.mask ?? 0);
  const current = byMask.get(currentMask);
  const currentScore = current ? score(current, criterion) : NaN;
  const moves = Array.from({ length: P }, (_, j) => {
    const inModel = (currentMask >> j) & 1;
    if (inModel && direction === 'adelante') return NaN;
    if (!inModel && direction === 'atras') return NaN;
    const target = byMask.get(currentMask ^ (1 << j));
    return target ? score(target, criterion) : NaN;
  });
  const finished = stepwise && index === path.length - 1;
  const stopNote = finished ? ' Ningún movimiento mejora el criterio y la búsqueda se detiene.' : '';
  const last = path[path.length - 1];
  const description = stepwise
    ? `Selección ${DIRECTIONS[direction]} con ${CRITERIA[criterion as FinalCriterion]}, paso ${index} de ${path.length - 1}: modelo con ${memberNames(currentMask)}, ${CRITERIA[criterion as FinalCriterion]} ${f1(currentScore)}. ` +
      `La búsqueda termina en ${memberNames(last?.mask ?? 0)}; el mejor de los 64 modelos es ${memberNames(winner?.mask ?? 0)}.${stopNote}`
    : `Mejor subconjunto: con ${index} predictores, ${memberNames(currentMask)} y suma de cuadrados residual ${f1(current?.rss ?? NaN)}. ` +
      `Con ${CRITERIA[criterion as FinalCriterion]} se elige ${memberNames(winner?.mask ?? 0)} (${f2(winner ? score(winner, criterion) * (criterion === 'r2-ajustada' ? -1 : 1) : NaN)}). El modelo verdadero contiene x₁, x₂ y x₃.`;
  const moveValues = moves.filter(Number.isFinite);
  const barLow = Math.min(currentScore, ...moveValues);
  const barHigh = Math.max(currentScore, ...moveValues);
  const barPad = (barHigh - barLow) * 0.15 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: stepwise ? `Paso ${index}` : `Mejor con ${index} predictores`, value: memberNames(currentMask), color: DATA_COLORS.secondary },
        { label: stepwise ? CRITERIA[criterion as FinalCriterion] : 'Suma de cuadrados residual', value: f1(stepwise ? currentScore : (current?.rss ?? NaN)) },
        ...(stepwise ? [{ label: 'Final de la búsqueda', value: memberNames(last?.mask ?? 0) }] : []),
        { label: `Mejor de los 64 por ${CRITERIA[criterion as FinalCriterion]}`, value: memberNames(winner?.mask ?? 0), color: DATA_COLORS.text },
        { label: 'Modelo verdadero', value: memberNames(SELECTION_TRUE_MASK), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Los 64 modelos', color: DATA_COLORS.muted, shape: 'circle' as const },
        stepwise
          ? { label: 'Camino de la búsqueda', color: DATA_COLORS.secondary, shape: 'line' as const }
          : { label: 'Mejor modelo de cada tamaño', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Modelo verdadero', color: DATA_COLORS.tertiary, shape: 'ring' as const },
        { label: 'Mejor según el criterio', color: DATA_COLORS.text, shape: 'ring' as const },
        ...(stepwise
          ? [
              { label: 'Agregar mejora el criterio', color: DATA_COLORS.primary, shape: 'square' as const },
              { label: 'Quitar mejora el criterio', color: DATA_COLORS.tertiary, shape: 'square' as const },
              { label: 'No mejora', color: DATA_COLORS.muted, shape: 'square' as const },
            ]
          : [
              { label: 'Predictor real incluido', color: DATA_COLORS.primary, shape: 'square' as const },
              { label: 'Predictor de ruido incluido', color: DATA_COLORS.negative, shape: 'square' as const },
            ]),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <ModelCloud
          models={models}
          p={P}
          value={value}
          yLabel={stepwise ? CRITERIA[criterion as FinalCriterion] : 'suma de cuadrados residual'}
          label={`Los 64 modelos según su número de predictores. ${description}`}
          best={stepwise ? undefined : best}
          revealed={index}
          path={stepwise ? path.slice(0, index + 1).map((s) => s.mask) : undefined}
          selected={winner?.mask}
          trueMask={SELECTION_TRUE_MASK}
        />
        {stepwise ? (
          <FunctionPlot
            xDomain={[0.4, P + 0.6]}
            yDomain={[barLow - barPad, barHigh + barPad]}
            aspect={0.8}
            xLabel="predictor j que se agrega o se quita"
            label={`${CRITERIA[criterion as FinalCriterion]} de cada movimiento posible desde el modelo actual; la línea es el valor actual`}
            curves={[{ f: () => currentScore, color: DATA_COLORS.secondary, width: 1.5, dashed: true }]}
            overlay={(scales) => <YAxisTitle box={scales.box} text={`${CRITERIA[criterion as FinalCriterion]} tras el movimiento`} />}
          >
            {(scales) => {
              const bestMove = moves.reduce((b, m, j) => (Number.isFinite(m) && (b < 0 || m < (moves[b] ?? Infinity)) ? j : b), -1);
              return (
                <g aria-hidden="true">
                  {moves.map((m, j) => {
                    if (!Number.isFinite(m)) return null;
                    const removing = (currentMask >> j) & 1;
                    const improves = m < currentScore;
                    const top = scales.y(Math.max(m, currentScore));
                    const height = Math.abs(scales.y(m) - scales.y(currentScore));
                    return (
                      <rect
                        key={j}
                        x={scales.x(j + 1 - BAR_WIDTH / 2)}
                        y={top}
                        width={scales.x(j + 1 + BAR_WIDTH / 2) - scales.x(j + 1 - BAR_WIDTH / 2)}
                        height={Math.max(1, height)}
                        fill={improves ? (removing ? DATA_COLORS.tertiary : DATA_COLORS.primary) : DATA_COLORS.muted}
                        fillOpacity={j === bestMove && improves && !finished ? 1 : 0.55}
                      />
                    );
                  })}
                </g>
              );
            }}
          </FunctionPlot>
        ) : (
          <FunctionPlot
            xDomain={[0.4, P + 0.6]}
            yDomain={[-0.6, P + 0.6]}
            aspect={0.8}
            xLabel="predictor j"
            label="Predictores que contiene el mejor modelo de cada tamaño"
            curves={[]}
            overlay={(scales) => <YAxisTitle box={scales.box} text="número de predictores" />}
          >
            {(scales) => (
              <g aria-hidden="true">
                {best.map((m) =>
                  Array.from({ length: P }, (_, j) => {
                    const member = (m.mask >> j) & 1;
                    const shown = m.size <= index;
                    const w = scales.x(j + 1.35) - scales.x(j + 0.65);
                    const h = scales.y(m.size - 0.35) - scales.y(m.size + 0.35);
                    return (
                      <rect
                        key={`${m.size}-${j}`}
                        x={scales.x(j + 0.65)}
                        y={scales.y(m.size + 0.35)}
                        width={w}
                        height={h}
                        fill={member && shown ? ((SELECTION_TRUE_MASK >> j) & 1 ? DATA_COLORS.primary : DATA_COLORS.negative) : 'none'}
                        stroke={DATA_COLORS.muted}
                        strokeWidth={m.mask === winner?.mask && shown ? 2.5 : 1}
                      />
                    );
                  }),
                )}
              </g>
            )}
          </FunctionPlot>
        )}
      </div>
    </VizFrame>
  );
}
