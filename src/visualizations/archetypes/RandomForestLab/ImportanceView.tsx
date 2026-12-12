import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  forestPredict,
  growForest,
  impurityImportance,
  permutationImportance,
} from '../../../lib/ml/forest.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ForestPlane } from './ForestPlane.tsx';
import { HBarChart } from './HBarChart.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';
import { CLASS_COLORS, percent, useForestScenario } from './shared.ts';

const STEPS_PER_SECOND = 0.6;
const FULL_DEPTH = 20;
/** Shuffles averaged for each variable. */
const REPEATS = 5;
/** Test points drawn on the plane; enough to see the damage without hiding the regions. */
const SHOWN_TEST = 200;
/** Offset of the shuffles used for the drawing, apart from those of the measurement. */
const DRAW_STREAM = 4243;

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

/**
 * Two ways to rank variables. Impurity importance adds up how much the
 * splits on each variable reduced the Gini impurity, and is ready as soon as
 * the forest is grown. Permutation importance shuffles one column of the test
 * set at a time and measures how much the forest's error grows; each step of
 * the animation shuffles one more variable, and the plane shows the test
 * points with that column shuffled and crosses on the misclassified ones.
 */
export function ImportanceView({ title, conceptId, config }: ViewProps) {
  const { seed, scenario, key } = useForestScenario(config, conceptId);
  const { p, names } = scenario;
  const trees = config.arboles ?? 100;
  const mtry = Math.min(config.mtry ?? Math.max(1, Math.floor(Math.sqrt(p))), p);
  const depth = config.profundidad ?? FULL_DEPTH;
  const minLeaf = config.hojaMinima ?? 1;
  const forest = useMemo(
    () =>
      growForest(
        scenario.train.X,
        scenario.train.y,
        { trees, maxDepth: depth, minLeaf, mtry },
        seed.seed,
      ),
    [scenario, trees, depth, minLeaf, mtry, seed.seed],
  );
  const mdi = useMemo(() => impurityImportance(forest.trees, p), [forest, p]);
  const permutation = useMemo(
    () => permutationImportance(forest.trees, scenario.test.X, scenario.test.y, REPEATS, seed.seed),
    [forest, scenario, seed.seed],
  );

  const { index, playback } = useStepTimeline({
    count: p,
    labels: ['Bosque entrenado', ...names.map((name) => `Se baraja ${name}`)],
    rate: STEPS_PER_SECOND,
    resetKey: `${key}|${trees}|${mtry}|${depth}|${minLeaf}`,
  });
  const current = index - 1;
  const testX = useMemo(() => scenario.test.X.slice(0, SHOWN_TEST), [scenario]);
  const testY = useMemo(() => scenario.test.y.slice(0, SHOWN_TEST), [scenario]);
  const shownX = useMemo(() => {
    if (current < 0) return testX;
    const column = new Random(seed.seed + DRAW_STREAM + current).shuffle(
      testX.map((x) => x[current] ?? 0),
    );
    return testX.map((x, i) => x.map((v, k) => (k === current ? (column[i] ?? 0) : v)));
  }, [testX, current, seed.seed]);
  const shownErrors = shownX.filter((x, i) => forestPredict(forest.trees, x) !== testY[i]).length;
  const currentName = current >= 0 ? (names[current] ?? '') : '';
  const currentIncrease = current >= 0 ? (permutation.increase[current] ?? 0) : 0;
  const [nameA, nameB] = scenario.classes;
  const maxIncrease = Math.max(0.02, ...permutation.increase);

  const header =
    current < 0
      ? `\\text{MDI}(x_j) = \\frac{1}{B}\\sum_{b=1}^{B} \\sum_{\\text{cortes en } x_j} \\frac{\\Delta G}{n}\\qquad \\text{error de prueba} = ${(100 * permutation.base).toFixed(1)}\\,\\%`
      : `\\text{PI}(\\text{${currentName}}) = \\text{Err}_{\\text{barajada}} - \\text{Err} = ${(100 * (permutation.base + currentIncrease)).toFixed(1)}\\,\\% - ${(100 * permutation.base).toFixed(1)}\\,\\% = ${(100 * currentIncrease).toFixed(1)}\\ \\text{puntos}`;
  const description =
    current < 0
      ? `Bosque de ${trees} árboles con error de prueba ${percent(permutation.base)}. La importancia por impureza ya está calculada; ` +
        `la de permutación se mide barajando una variable por paso.`
      : `Se baraja ${currentName} en el conjunto de prueba: el error del bosque sube de ${percent(permutation.base)} a ` +
        `${percent(permutation.base + currentIncrease)} (promedio de ${REPEATS} barajadas). Importancia por impureza de ${currentName}: ` +
        `${formatNumber(mdi[current] ?? 0, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Error de prueba sin barajar', value: percent(permutation.base) },
        {
          label: current < 0 ? 'Variable barajada' : `Error con ${currentName} barajada`,
          value: current < 0 ? 'ninguna' : percent(permutation.base + currentIncrease),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Errores en los puntos dibujados',
          value: `${shownErrors} de ${testY.length}`,
        },
        ...names.map((name, j) => ({
          label: `${name}: impureza / permutación`,
          value: `${formatNumber(mdi[j] ?? 0, 3)} / ${j <= current ? `${formatNumber(100 * (permutation.increase[j] ?? 0), 1)} pts` : 'por medir'}`,
        })),
      ]}
      legend={[
        { label: nameA, color: CLASS_COLORS[0], shape: 'circle' },
        { label: nameB, color: CLASS_COLORS[1], shape: 'circle' },
        { label: 'Punto mal clasificado (cruz)', color: DATA_COLORS.text, shape: 'square' },
        { label: 'Importancia por impureza', color: DATA_COLORS.tertiary, shape: 'square' },
        { label: 'Importancia por permutación', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Importancia de cada variable',
        columns: [
          'variable',
          'importancia por impureza',
          'aumento del error al barajar (puntos porcentuales)',
        ],
        rows: names.map((name, j) => [
          name,
          formatNumber(mdi[j] ?? 0, 3),
          formatNumber(100 * (permutation.increase[j] ?? 0), 1),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <div>
          <p className={styles.panelTitle}>
            {current < 0 ? 'Puntos de prueba' : `Puntos de prueba con ${currentName} barajada`}
          </p>
          <ForestPlane
            scenario={scenario}
            label={description}
            points={shownX.map((x, i) => ({
              x: x[0] ?? 0,
              y: x[1] ?? 0,
              label: testY[i] ?? 0,
              scale: 0.75,
              wrong: forestPredict(forest.trees, x) !== testY[i],
            }))}
          />
        </div>
        <div className={styles.stack}>
          <div>
            <p className={styles.panelTitle}>Importancia por impureza (suma 1)</p>
            <HBarChart
              label="Importancia por impureza de cada variable"
              bars={names.map((name, j) => ({
                name,
                value: mdi[j] ?? 0,
                highlighted: j === current,
              }))}
              max={Math.max(...mdi, 0.05)}
              color={DATA_COLORS.tertiary}
              format={(v) => formatNumber(v, 3)}
            />
          </div>
          <div>
            <p className={styles.panelTitle}>Aumento del error al barajar (puntos)</p>
            <HBarChart
              label="Importancia por permutación de cada variable"
              bars={names.map((name, j) => ({
                name,
                value: j <= current ? (permutation.increase[j] ?? 0) : null,
                highlighted: j === current,
              }))}
              max={maxIncrease}
              color={DATA_COLORS.secondary}
              format={(v) => formatNumber(100 * v, 1)}
            />
          </div>
        </div>
      </div>
    </VizFrame>
  );
}
