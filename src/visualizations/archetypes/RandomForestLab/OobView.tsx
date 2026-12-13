import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { errorByTrees, growForest, outOfBag, treeVote } from '../../../lib/ml/forest.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CurveChart } from './CurveChart.tsx';
import { ForestPlane } from './ForestPlane.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';
import { CLASS_COLORS, percent, useForestScenario } from './shared.ts';

const TREES_PER_SECOND = 6;
const FULL_DEPTH = 20;
/** Limit of the out-of-bag fraction, (1 - 1/n)^n tends to 1/e. */
const OOB_LIMIT = Math.exp(-1);

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

/**
 * Out-of-bag error: every tree leaves out about 36.8 % of the training
 * points, which act as a free validation set for that tree. The plane rings
 * the points left out by the newest tree and crosses the ones whose
 * out-of-bag vote is wrong; the curve compares the out-of-bag error with the
 * error on a separate test set as trees are added.
 */
export function OobView({ title, conceptId, config }: ViewProps) {
  const { seed, scenario, key } = useForestScenario(config, conceptId);
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'arboles',
        label: 'Árboles en el bosque',
        symbol: 'B',
        min: 5,
        max: 300,
        step: 1,
        digits: 0,
        default: config.arboles ?? 100,
      },
    ],
    [config.arboles],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const total = Math.round(values.arboles ?? 100);
  const mtry = Math.min(config.mtry ?? 1, scenario.p);
  const depth = config.profundidad ?? FULL_DEPTH;
  const minLeaf = config.hojaMinima ?? 1;
  const n = scenario.train.y.length;

  const forest = useMemo(
    () =>
      growForest(
        scenario.train.X,
        scenario.train.y,
        { trees: total, maxDepth: depth, minLeaf, mtry },
        seed.seed,
      ),
    [scenario, total, depth, minLeaf, mtry, seed.seed],
  );
  const testCurve = useMemo(
    () => errorByTrees(forest.trees, scenario.test.X, scenario.test.y),
    [forest, scenario],
  );

  const { index, playback } = useStepTimeline({
    count: total - 1,
    labels: Array.from({ length: total }, (_, k) => `${k + 1} ${k === 0 ? 'árbol' : 'árboles'}`),
    rate: TREES_PER_SECOND,
    resetKey: `${key}|${total}|${depth}|${minLeaf}|${mtry}`,
  });
  const shown = index + 1;
  // Out-of-bag votes of the first `shown` trees only.
  const partial = useMemo(
    () =>
      outOfBag(
        { trees: forest.trees.slice(0, shown), inBag: forest.inBag.slice(0, shown) },
        scenario.train.X,
        scenario.train.y,
      ),
    [forest, shown, scenario],
  );
  const fullOob = useMemo(
    () => outOfBag(forest, scenario.train.X, scenario.train.y),
    [forest, scenario],
  );
  const newestCounts = forest.inBag[shown - 1] ?? [];
  const leftOut = newestCounts.filter((c) => c === 0).length;
  const oobError = partial.errors[shown - 1] ?? 0;
  const testError = testCurve[shown - 1] ?? 0;
  const covered = partial.covered[shown - 1] ?? 0;
  const newest = forest.trees[shown - 1];
  const newestOobErrors = newest
    ? scenario.train.X.filter(
        (x, i) => newestCounts[i] === 0 && treeVote(newest, x) !== scenario.train.y[i],
      ).length
    : 0;
  const [nameA, nameB] = scenario.classes;

  const header =
    `\\widehat{\\text{Err}}_{\\text{OOB}} = \\frac{1}{${covered}} \\sum_{i} \\mathbf{1}\\{\\hat{y}_i^{\\text{OOB}} \\ne y_i\\} = ${(100 * oobError).toFixed(1)}\\,\\%` +
    `\\qquad \\text{prueba: } ${(100 * testError).toFixed(1)}\\,\\%`;
  const description =
    `Con ${shown} árboles: el árbol ${shown} dejó fuera de su muestra ${leftOut} de ${n} puntos ` +
    `(${formatNumber((100 * leftOut) / n, 1)} %, cerca del 36.8 % teórico) y se equivoca en ${newestOobErrors} de ellos. ` +
    `${covered} puntos ya tienen voto fuera de bolsa; el error fuera de bolsa es ${percent(oobError)} ` +
    `y el de prueba ${percent(testError)}.`;

  const yMax = Math.max(0.05, Math.ceil(Math.max(...fullOob.errors, ...testCurve) * 20 + 1) / 20);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Árboles', value: `${shown} de ${total}` },
        {
          label: `Fuera de bolsa del árbol ${shown}`,
          value: `${leftOut} de ${n} (${formatNumber((100 * leftOut) / n, 1)} %)`,
        },
        {
          label: 'Fracción teórica (1 - 1/n)^n',
          value: `${formatNumber(100 * (1 - 1 / n) ** n, 1)} % (límite ${formatNumber(100 * OOB_LIMIT, 1)} %)`,
        },
        { label: 'Puntos con voto fuera de bolsa', value: `${covered} de ${n}` },
        { label: 'Error fuera de bolsa', value: percent(oobError), color: DATA_COLORS.tertiary },
        {
          label: 'Error en el conjunto de prueba',
          value: percent(testError),
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: nameA, color: CLASS_COLORS[0], shape: 'circle' },
        { label: nameB, color: CLASS_COLORS[1], shape: 'circle' },
        {
          label: `Fuera de la muestra del árbol ${shown} (anillo)`,
          color: DATA_COLORS.text,
          shape: 'ring',
        },
        {
          label: 'Voto fuera de bolsa equivocado (cruz)',
          color: DATA_COLORS.text,
          shape: 'square',
        },
        { label: 'Error fuera de bolsa', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Error de prueba', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Error fuera de bolsa y de prueba según el número de árboles',
        columns: ['árboles', 'error fuera de bolsa', 'error de prueba'],
        rows: fullOob.errors
          .map((value, t) => [t + 1, percent(value), percent(testCurve[t] ?? 0)])
          .filter((_, t) => t < 10 || (t + 1) % 10 === 0),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.stack}>
        <ForestPlane
          scenario={scenario}
          label={description}
          points={scenario.train.X.map((v, i) => {
            const votes = partial.votes[i] ?? 0;
            const ones = partial.ones[i] ?? 0;
            const prediction = votes > 0 ? (ones / votes >= 0.5 ? 1 : 0) : null;
            return {
              x: v[0] ?? 0,
              y: v[1] ?? 0,
              label: scenario.train.y[i] ?? 0,
              hollow: newestCounts[i] === 0,
              scale: newestCounts[i] === 0 ? 1.25 : 0.8,
              wrong: prediction !== null && prediction !== scenario.train.y[i],
            };
          })}
        />
        <CurveChart
          label={`Error fuera de bolsa ${percent(oobError)} y de prueba ${percent(testError)} con ${shown} árboles`}
          series={[
            {
              key: 'prueba',
              points: testCurve.slice(0, shown).map((value, t) => ({ x: t + 1, y: value })),
              color: DATA_COLORS.primary,
            },
            {
              key: 'oob',
              points: fullOob.errors.slice(0, shown).map((value, t) => ({ x: t + 1, y: value })),
              color: DATA_COLORS.tertiary,
            },
          ]}
          xDomain={[1, Math.max(2, total)]}
          yDomain={[0, yMax]}
          xLabel="número de árboles"
          yLabel="error"
          yFormat={(v) => `${Math.round(100 * v)} %`}
          marker={shown}
        />
      </div>
    </VizFrame>
  );
}
