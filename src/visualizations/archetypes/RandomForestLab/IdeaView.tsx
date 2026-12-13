import { useMemo } from 'react';
import {
  errorByTrees,
  errorRate,
  forestVoteShare,
  growForest,
  splitsOf,
  treeVote,
} from '../../../lib/ml/forest.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CurveChart } from './CurveChart.tsx';
import { ForestPlane, ProbeMark } from './ForestPlane.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';
import {
  CLASS_COLORS,
  cutSegments,
  mean,
  percent,
  planeVector,
  useForestScenario,
} from './shared.ts';

const TREES_PER_SECOND = 4;
/** Fully grown trees: deep enough that no tree in these scenarios stops by depth. */
const FULL_DEPTH = 20;

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

/**
 * Why averaging trees helps: trees grown on different bootstrap samples are
 * each noisy, and the majority vote of b of them gets steadier and more
 * accurate as b grows. The plane shades the vote of the first b trees and
 * outlines the partition of the newest one; the curve below compares the
 * forest's test error with the average error of a single tree.
 */
export function IdeaView({ title, conceptId, config }: ViewProps) {
  const { seed, scenario, key } = useForestScenario(config, conceptId);
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'arboles',
        label: 'Árboles en el bosque',
        symbol: 'B',
        min: 2,
        max: 200,
        step: 1,
        digits: 0,
        default: config.arboles ?? 60,
      },
    ],
    [config.arboles],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const total = Math.round(values.arboles ?? 60);
  const mtry = Math.min(config.mtry ?? 1, scenario.p);
  const depth = config.profundidad ?? FULL_DEPTH;
  const minLeaf = config.hojaMinima ?? 1;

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
  const curve = useMemo(
    () => errorByTrees(forest.trees, scenario.test.X, scenario.test.y),
    [forest, scenario],
  );
  const singles = useMemo(
    () =>
      forest.trees.map((tree) =>
        errorRate(scenario.test.X, scenario.test.y, (x) => treeVote(tree, x)),
      ),
    [forest, scenario],
  );
  const singleMean = mean(singles);

  const { index, playback } = useStepTimeline({
    count: total - 1,
    labels: Array.from({ length: total }, (_, k) => `${k + 1} ${k === 0 ? 'árbol' : 'árboles'}`),
    rate: TREES_PER_SECOND,
    resetKey: `${key}|${total}|${depth}|${minLeaf}|${mtry}`,
  });
  const shown = index + 1;
  const newest = forest.trees[shown - 1];
  const forestError = curve[shown - 1] ?? 0;
  const newestError = singles[shown - 1] ?? 0;

  const probe = config.sonda ?? {
    x: (scenario.window.x[0] + scenario.window.x[1]) / 2,
    y: (scenario.window.y[0] + scenario.window.y[1]) / 2,
  };
  const probeVector = planeVector(probe.x, probe.y, scenario.p);
  const probeShare = forestVoteShare(forest.trees, probeVector, shown);
  const probeOnes = Math.round(probeShare * shown);
  const segments = newest ? cutSegments(splitsOf(newest), scenario.window) : [];
  const [nameA, nameB] = scenario.classes;

  const header =
    `\\hat{f}_{${shown}}(\\mathbf{x}) = \\operatorname{moda}\\{\\hat{f}_1(\\mathbf{x}), \\dots, \\hat{f}_{${shown}}(\\mathbf{x})\\}` +
    `\\qquad \\text{error del bosque} = ${(100 * forestError).toFixed(1)}\\,\\%` +
    `\\ \\text{contra}\\ ${(100 * singleMean).toFixed(1)}\\,\\%\\ \\text{de un árbol}`;
  const description =
    `Bosque con ${shown} de ${total} árboles. Error de prueba del bosque ${percent(forestError)}; ` +
    `el árbol más reciente solo se equivoca en ${percent(newestError)} y un árbol aislado ` +
    `promedia ${percent(singleMean)}. En el punto marcado ${probeOnes} de ${shown} árboles votan por ${nameB}.`;

  const xMax = Math.max(2, total);
  const yMax = Math.max(0.05, Math.ceil(Math.max(...singles, ...curve) * 20 + 1) / 20);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Árboles en el voto', value: `${shown} de ${total}` },
        {
          label: 'Error de prueba del bosque',
          value: percent(forestError),
          color: DATA_COLORS.primary,
        },
        { label: 'Error del árbol más reciente', value: percent(newestError) },
        {
          label: 'Error promedio de un árbol',
          value: percent(singleMean),
          color: DATA_COLORS.tertiary,
        },
        { label: `Votos por ${nameB} en el punto marcado`, value: `${probeOnes} de ${shown}` },
      ]}
      legend={[
        { label: nameA, color: CLASS_COLORS[0], shape: 'circle' },
        { label: nameB, color: CLASS_COLORS[1], shape: 'circle' },
        { label: 'Cortes del árbol más reciente', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Error del bosque', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Error promedio de un árbol', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Error de prueba según el número de árboles',
        columns: ['árboles', 'error del bosque', 'error del árbol número b'],
        rows: curve
          .map((value, t) => [t + 1, percent(value), percent(singles[t] ?? 0)])
          .filter((_, t) => t < 10 || (t + 1) % 10 === 0),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.stack}>
        <ForestPlane
          scenario={scenario}
          label={description}
          share={(a, b) => forestVoteShare(forest.trees, planeVector(a, b, scenario.p), shown)}
          points={scenario.train.X.map((v, i) => ({
            x: v[0] ?? 0,
            y: v[1] ?? 0,
            label: scenario.train.y[i] ?? 0,
            scale: 0.8,
          }))}
          overlay={(x, y) => (
            <g aria-hidden="true">
              {segments.map((s) => (
                <line
                  key={s.id}
                  x1={x(s.x1)}
                  x2={x(s.x2)}
                  y1={y(s.y1)}
                  y2={y(s.y2)}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={1.3}
                  strokeOpacity={0.85}
                />
              ))}
            </g>
          )}
          top={(x, y) => (
            <ProbeMark cx={x(probe.x)} cy={y(probe.y)} text={`${probeOnes} de ${shown}`} />
          )}
        />
        <p className={styles.caption}>
          Fondo: clase que gana la votación de los primeros {shown} árboles; más intenso cuanto más
          unánime es el voto.
        </p>
        <CurveChart
          label={`Error de prueba contra número de árboles: ${percent(forestError)} con ${shown}`}
          series={[
            {
              key: 'arbol',
              points: [
                { x: 1, y: singleMean },
                { x: xMax, y: singleMean },
              ],
              color: DATA_COLORS.tertiary,
              dashed: true,
            },
            {
              key: 'bosque',
              points: curve.slice(0, shown).map((value, t) => ({ x: t + 1, y: value })),
              color: DATA_COLORS.primary,
            },
          ]}
          xDomain={[1, xMax]}
          yDomain={[0, yMax]}
          xLabel="número de árboles en el voto"
          yLabel="error de prueba"
          yFormat={(v) => `${Math.round(100 * v)} %`}
          marker={shown}
        />
      </div>
    </VizFrame>
  );
}
