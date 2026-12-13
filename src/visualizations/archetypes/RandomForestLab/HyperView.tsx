import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  errorRate,
  forestPredict,
  forestVoteShare,
  growForest,
  leavesOf,
  outOfBag,
  treeDepth,
} from '../../../lib/ml/forest.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ForestPlane } from './ForestPlane.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';
import { CLASS_COLORS, mean, percent, planeVector, useForestScenario } from './shared.ts';

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

/**
 * The three main hyperparameters acting live on the decision regions: the
 * number of trees B, the maximum depth of each tree and the number m of
 * variables drawn at each split, plus the minimum leaf size. The readouts
 * compare training, out-of-bag and test error.
 */
export function HyperView({ title, conceptId, config }: ViewProps) {
  const { seed, scenario } = useForestScenario(config, conceptId);
  const { p } = scenario;
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'arboles',
        label: 'Número de árboles',
        symbol: 'B',
        min: 1,
        max: 200,
        step: 1,
        digits: 0,
        default: config.arboles ?? 50,
      },
      {
        type: 'number' as const,
        key: 'profundidad',
        label: 'Profundidad máxima',
        symbol: 'd',
        min: 1,
        max: 15,
        step: 1,
        digits: 0,
        default: config.profundidad ?? 15,
      },
      {
        type: 'number' as const,
        key: 'mtry',
        label: 'Variables sorteadas por corte',
        symbol: 'm',
        min: 1,
        max: p,
        step: 1,
        digits: 0,
        default: Math.min(config.mtry ?? 1, p),
      },
      {
        type: 'number' as const,
        key: 'hojaMinima',
        label: 'Puntos mínimos por hoja',
        symbol: 'n mín',
        min: 1,
        max: 30,
        step: 1,
        digits: 0,
        default: config.hojaMinima ?? 1,
      },
    ],
    [config.arboles, config.profundidad, config.mtry, config.hojaMinima, p],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const trees = Math.round(values.arboles ?? 50);
  const depth = Math.round(values.profundidad ?? 15);
  const mtry = Math.min(p, Math.round(values.mtry ?? 1));
  const minLeaf = Math.round(values.hojaMinima ?? 1);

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
  const summary = useMemo(() => {
    const train = errorRate(scenario.train.X, scenario.train.y, (x) =>
      forestPredict(forest.trees, x),
    );
    const test = errorRate(scenario.test.X, scenario.test.y, (x) => forestPredict(forest.trees, x));
    const oob = outOfBag(forest, scenario.train.X, scenario.train.y);
    return {
      train,
      test,
      oob: oob.errors[oob.errors.length - 1] ?? 0,
      leaves: mean(forest.trees.map((t) => leavesOf(t).length)),
      depthReached: mean(forest.trees.map((t) => treeDepth(t))),
    };
  }, [forest, scenario]);
  const [nameA, nameB] = scenario.classes;

  const header =
    `B = ${trees},\\quad d_{\\max} = ${depth},\\quad m = ${mtry}\\ \\text{de}\\ p = ${p},\\quad n_{\\min} = ${minLeaf}` +
    `\\qquad \\text{error de prueba} = ${(100 * summary.test).toFixed(1)}\\,\\%`;
  const description =
    `Bosque de ${trees} árboles con profundidad máxima ${depth}, ${mtry} de ${p} variables por corte y al menos ` +
    `${minLeaf} puntos por hoja. Error de entrenamiento ${percent(summary.train)}, fuera de bolsa ` +
    `${percent(summary.oob)} y de prueba ${percent(summary.test)}. Cada árbol tiene en promedio ` +
    `${formatNumber(summary.leaves, 1)} hojas.`;

  return (
    <VizFrame
      title={title}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Error de entrenamiento', value: percent(summary.train) },
        { label: 'Error fuera de bolsa', value: percent(summary.oob), color: DATA_COLORS.tertiary },
        { label: 'Error de prueba', value: percent(summary.test), color: DATA_COLORS.primary },
        { label: 'Hojas por árbol (promedio)', value: formatNumber(summary.leaves, 1) },
        { label: 'Profundidad alcanzada (promedio)', value: formatNumber(summary.depthReached, 1) },
      ]}
      legend={[
        { label: nameA, color: CLASS_COLORS[0], shape: 'circle' },
        { label: nameB, color: CLASS_COLORS[1], shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ForestPlane
        scenario={scenario}
        label={description}
        share={(a, b) => forestVoteShare(forest.trees, planeVector(a, b, p))}
        points={scenario.train.X.map((v, i) => ({
          x: v[0] ?? 0,
          y: v[1] ?? 0,
          label: scenario.train.y[i] ?? 0,
          scale: 0.8,
        }))}
      />
      <p className={styles.caption}>
        Fondo: clase que gana la votación; más intenso cuanto más unánime es el voto.
        {p > 2 && ' Las variables que no se dibujan se fijan en 0.'}
      </p>
    </VizFrame>
  );
}
