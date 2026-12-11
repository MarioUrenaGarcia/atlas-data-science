import { useCallback, useMemo, useState } from 'react';
import { knnClassify } from '../../../lib/ml/classifiers.ts';
import type { LabeledPoint } from '../../../lib/ml/datasets.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { ClassPlane } from './ClassPlane.tsx';
import { classColor, PLANE_DOMAINS, planeData, type PlaneDataId } from './planeData.ts';
import type { ParadigmsConfig } from './schema.ts';

const MAX_ROUNDS = 100;
const ROUNDS_PER_SECOND = 2;
const INITIAL_ROUNDS = 10;
const TEST_SIZE = 300;
const TEST_SALT = 0x7a11;

interface SupervisedViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Supervised learning: examples arrive with their labels and a k nearest
 * neighbors classifier turns them into a rule for the whole plane. The
 * query point can be dragged anywhere; the lines join it to the examples
 * that decide its label. Accuracy on fresh test points measures how well
 * the rule generalizes as the examples accumulate.
 */
export function SupervisedView({ config, conceptId, title }: SupervisedViewProps) {
  const kind: PlaneDataId = config.datos ?? 'gaussianas';
  const domain = PLANE_DOMAINS[kind];
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('k', 'Vecinos que votan', 'k', 1, 25, 1, initial.k ?? 5, 0),
      num('dispersion', 'Dispersión de las clases', 's', 0.4, 2, 0.1, initial.dispersion ?? 1, 1),
    ],
    [initial.k, initial.dispersion],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const k = Number(v.k);
  const spread = Number(v.dispersion);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback((random: Random) => planeData(kind, random, kind === 'grupos' ? 3 : 2, spread), [kind, spread]);
  const { samples, playback } = useSamples(seed, `${kind}|${spread}`, draw, {
    max: MAX_ROUNDS,
    rate: ROUNDS_PER_SECOND,
    initial: INITIAL_ROUNDS,
  });
  const train = useMemo(() => samples.flat(), [samples]);
  const test = useMemo(
    () => planeData(kind, new Random((seed.seed ^ TEST_SALT) >>> 0), TEST_SIZE, spread),
    [kind, seed.seed, spread],
  );
  const [query, setQuery] = useState<{ x: number; y: number }>({ x: (domain.x[0] + domain.x[1]) / 2, y: (domain.y[0] + domain.y[1]) / 2 });
  const predict = useCallback((x: number, y: number) => knnClassify(train, k, { x, y }), [train, k]);
  const trainAccuracy = train.filter((p) => predict(p.x, p.y) === p.label).length / Math.max(1, train.length);
  const testAccuracy = test.filter((p) => predict(p.x, p.y) === p.label).length / test.length;
  const neighbors: LabeledPoint[] = [...train]
    .sort((a, b) => (a.x - query.x) ** 2 + (a.y - query.y) ** 2 - ((b.x - query.x) ** 2 + (b.y - query.y) ** 2))
    .slice(0, k);
  const queryLabel = predict(query.x, query.y);
  const votes = neighbors.filter((p) => p.label === queryLabel).length;
  const description =
    `${train.length} ejemplos etiquetados y k = ${k}. Exactitud en entrenamiento ${formatProbability(trainAccuracy)} y en ${TEST_SIZE} puntos nuevos ${formatProbability(testAccuracy)}. ` +
    `El punto de consulta en (${formatNumber(query.x, 2)}, ${formatNumber(query.y, 2)}) recibe la clase ${queryLabel} con ${votes} de ${k} votos.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Ejemplos etiquetados', value: String(train.length) },
        { label: 'Exactitud en entrenamiento', value: formatProbability(trainAccuracy), color: DATA_COLORS.primary },
        { label: 'Exactitud en datos nuevos', value: formatProbability(testAccuracy), color: DATA_COLORS.secondary },
        { label: 'Clase predicha para la consulta', value: `${queryLabel} (${votes} de ${k} votos)`, color: classColor(queryLabel) },
      ]}
      legend={[
        { label: 'Clase 0', color: classColor(0), shape: 'circle' as const },
        { label: 'Clase 1', color: classColor(1), shape: 'circle' as const },
        ...(kind === 'grupos' ? [{ label: 'Clase 2', color: classColor(2), shape: 'circle' as const }] : []),
        { label: 'Punto de consulta y sus vecinos', color: DATA_COLORS.text, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat y(\\mathbf{x}) = \\arg\\max_{c} \\sum_{i \\in N_{${k}}(\\mathbf{x})} \\mathbf{1}\\{y_i = c\\},\\quad n = ${train.length},\\quad \\text{exactitud en datos nuevos} = ${formatNumber(testAccuracy, 3)}`}
      />
      <ClassPlane
        xDomain={domain.x}
        yDomain={domain.y}
        label={description}
        points={train}
        region={predict}
        discrete
        interactive
      >
        {(scales) => (
          <>
            <g aria-hidden="true">
              {neighbors.map((p, i) => (
                <line
                  key={i}
                  x1={scales.x(query.x)}
                  y1={scales.y(query.y)}
                  x2={scales.x(p.x)}
                  y2={scales.y(p.y)}
                  stroke={DATA_COLORS.text}
                  strokeOpacity={0.5}
                />
              ))}
            </g>
            <DraggablePoint
              x={scales.x(query.x)}
              y={scales.y(query.y)}
              radius={9}
              color={classColor(queryLabel)}
              label="Punto de consulta"
              valueText={`x₁ = ${formatNumber(query.x, 2)}, x₂ = ${formatNumber(query.y, 2)}, clase ${queryLabel}`}
              onDrag={(px, py) =>
                setQuery({
                  x: Math.min(domain.x[1], Math.max(domain.x[0], scales.x.invert(px))),
                  y: Math.min(domain.y[1], Math.max(domain.y[0], scales.y.invert(py))),
                })
              }
            />
          </>
        )}
      </ClassPlane>
    </VizFrame>
  );
}
