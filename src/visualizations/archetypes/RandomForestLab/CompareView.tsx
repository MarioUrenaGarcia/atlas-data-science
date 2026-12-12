import { useMemo } from 'react';
import {
  adaBoost,
  boostingScore,
  errorRate,
  forestDataset,
  forestVoteShare,
  growForest,
  growTree,
  leafOf,
  type ExtraKind,
  type ForestData,
} from '../../../lib/ml/forest.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ForestPlane } from './ForestPlane.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';
import { CLASS_COLORS, percent, planeVector, useForestScenario } from './shared.ts';

const FULL_DEPTH = 20;
/** Seed offset of the second training sample used to measure stability. */
const SECOND_SAMPLE = 7_777_777;

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

interface Model {
  name: string;
  /** Share of class 1 at a feature vector, in [0, 1]. */
  share: (x: readonly number[]) => number;
}

function fitModels(
  data: ForestData,
  p: number,
  trees: number,
  mtry: number,
  boostDepth: number,
  seed: number,
): Model[] {
  const tree = growTree(
    data.X,
    data.y,
    data.y.map(() => 1),
    { maxDepth: FULL_DEPTH, minLeaf: 1, mtry: p },
    new Random(seed),
  );
  const forest = growForest(
    data.X,
    data.y,
    { trees, maxDepth: FULL_DEPTH, minLeaf: 1, mtry },
    seed,
  );
  const boost = adaBoost(data.X, data.y, trees, boostDepth);
  return [
    { name: 'Un árbol', share: (x) => leafOf(tree, x).p1 },
    { name: 'Bosque aleatorio', share: (x) => forestVoteShare(forest.trees, x) },
    { name: 'AdaBoost', share: (x) => (boostingScore(boost, x) + 1) / 2 },
  ];
}

const predictWith = (model: Model) => (x: readonly number[]) => (model.share(x) >= 0.5 ? 1 : 0);

/**
 * A single deep tree, a random forest and AdaBoost with shallow trees on the
 * same data. Besides training and test error, each model is refit on a
 * second training sample from the same population, and the readouts give the
 * fraction of test points whose predicted class changes: the instability that
 * the forest is designed to remove.
 */
export function CompareView({ title, conceptId, config }: ViewProps) {
  const { seed, scenario } = useForestScenario(config, conceptId);
  const { p } = scenario;
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'arboles',
        label: 'Árboles del bosque y rondas de AdaBoost',
        symbol: 'B',
        min: 1,
        max: 200,
        step: 1,
        digits: 0,
        default: config.arboles ?? 100,
      },
    ],
    [config.arboles],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const trees = Math.round(values.arboles ?? 100);
  const mtry = Math.min(config.mtry ?? 1, p);
  const boostDepth = config.profundidad ?? 2;
  const dataset = config.conjunto ?? 'lunas';
  const n = config.puntos ?? 200;
  const noise = config.ruido ?? 0.3;
  const extrasKey = (config.extras ?? []).join(',');

  const results = useMemo(() => {
    const extras = extrasKey ? (extrasKey.split(',') as ExtraKind[]) : [];
    const second = forestDataset(dataset, n, noise, extras, new Random(seed.seed + SECOND_SAMPLE));
    const first = fitModels(scenario.train, p, trees, mtry, boostDepth, seed.seed);
    const other = fitModels(second, p, trees, mtry, boostDepth, seed.seed + SECOND_SAMPLE);
    return first.map((model, k) => {
      const twin = other[k] as Model;
      const changed = errorRate(
        scenario.test.X,
        scenario.test.X.map((x) => predictWith(twin)(x)),
        predictWith(model),
      );
      return {
        model,
        train: errorRate(scenario.train.X, scenario.train.y, predictWith(model)),
        test: errorRate(scenario.test.X, scenario.test.y, predictWith(model)),
        changed,
      };
    });
  }, [scenario, p, trees, mtry, boostDepth, dataset, n, noise, extrasKey, seed.seed]);
  const [nameA, nameB] = scenario.classes;

  const header = results
    .map((r) => `\\text{${r.model.name}}: ${(100 * r.test).toFixed(1)}\\,\\%`)
    .join('\\qquad ');
  const description =
    results
      .map(
        (r) =>
          `${r.model.name}: error de entrenamiento ${percent(r.train)}, de prueba ${percent(r.test)}; ` +
          `con otra muestra de entrenamiento cambia la predicción en ${percent(r.changed)} de los puntos de prueba.`,
      )
      .join(' ') + ` Bosque y AdaBoost usan ${trees} árboles.`;

  return (
    <VizFrame
      title={title}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={results.flatMap((r) => [
        {
          label: `${r.model.name}: error de prueba`,
          value: percent(r.test),
          color: DATA_COLORS.primary,
        },
        { label: `${r.model.name}: error de entrenamiento`, value: percent(r.train) },
        {
          label: `${r.model.name}: predicciones que cambian con otra muestra`,
          value: percent(r.changed),
          color: DATA_COLORS.secondary,
        },
      ])}
      legend={[
        { label: nameA, color: CLASS_COLORS[0], shape: 'circle' },
        { label: nameB, color: CLASS_COLORS[1], shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Comparación de los tres modelos',
        columns: [
          'modelo',
          'error de entrenamiento',
          'error de prueba',
          'predicciones que cambian con otra muestra',
        ],
        rows: results.map((r) => [
          r.model.name,
          percent(r.train),
          percent(r.test),
          percent(r.changed),
        ]),
      }}
    >
      <FormulaLine tex={`\\text{error de prueba}\\quad ${header}`} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        {results.map((r) => (
          <div key={r.model.name}>
            <p className={styles.panelTitle}>
              {r.model.name}: prueba {percent(r.test)}, cambia {percent(r.changed)}
            </p>
            <ForestPlane
              scenario={scenario}
              label={`${r.model.name}: regiones de decisión, error de prueba ${percent(r.test)}`}
              share={(a, b) => r.model.share(planeVector(a, b, p))}
              points={scenario.train.X.map((v, i) => ({
                x: v[0] ?? 0,
                y: v[1] ?? 0,
                label: scenario.train.y[i] ?? 0,
                scale: 0.65,
              }))}
              aspect={0.85}
              minHeight={220}
            />
          </div>
        ))}
      </div>
      <p className={styles.caption}>
        Fondo: clase predicha por cada modelo; más intenso cuanto más seguro. Los puntos son los
        mismos datos de entrenamiento en los tres paneles.
      </p>
    </VizFrame>
  );
}
