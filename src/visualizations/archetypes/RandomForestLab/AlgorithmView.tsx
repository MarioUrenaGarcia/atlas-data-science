import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  forestVoteShare,
  growForest,
  splitsOf,
  treeVote,
  type SplitNode,
} from '../../../lib/ml/forest.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ForestPlane, ProbeMark } from './ForestPlane.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';
import { CLASS_COLORS, cutSegments, planeVector, regionBox, useForestScenario } from './shared.ts';
import { TreeDiagram } from './TreeDiagram.tsx';

const STEPS_PER_SECOND = 0.8;
/** Radius added per extra copy of a point in the bootstrap sample. */
const COPY_GROWTH = 0.4;

type Step =
  | { kind: 'datos' }
  | { kind: 'bootstrap'; tree: number }
  | { kind: 'corte'; tree: number; split: SplitNode; order: number }
  | { kind: 'voto' };

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

/**
 * The algorithm one step at a time: for each tree, a bootstrap sample (point
 * size = copies drawn, rings = left out), then every split with the variables
 * drawn for it and the cut chosen among them, while the tree grows beside the
 * partition of the plane; at the end, the trees vote on a new point.
 */
export function AlgorithmView({ title, conceptId, config }: ViewProps) {
  const { seed, scenario, key } = useForestScenario(config, conceptId, { puntos: 60, ruido: 0.25 });
  const total = config.arboles ?? 3;
  const depth = config.profundidad ?? 3;
  const mtry = Math.min(config.mtry ?? 1, scenario.p);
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
  const { names, classes, p } = scenario;
  const n = scenario.train.y.length;

  const steps = useMemo<Step[]>(() => {
    const list: Step[] = [{ kind: 'datos' }];
    forest.trees.forEach((tree, t) => {
      list.push({ kind: 'bootstrap', tree: t });
      splitsOf(tree).forEach((split, order) => list.push({ kind: 'corte', tree: t, split, order }));
    });
    list.push({ kind: 'voto' });
    return list;
  }, [forest]);
  const labels = steps.map((step) => {
    if (step.kind === 'datos') return 'Datos de entrenamiento';
    if (step.kind === 'bootstrap') return `Árbol ${step.tree + 1}: muestra bootstrap`;
    if (step.kind === 'corte') return `Árbol ${step.tree + 1}: corte ${step.order + 1}`;
    return 'Votación';
  });
  const { index, playback } = useStepTimeline({
    count: steps.length - 1,
    labels,
    rate: STEPS_PER_SECOND,
    resetKey: `${key}|${total}|${depth}|${minLeaf}|${mtry}`,
  });
  const step = steps[index] ?? { kind: 'datos' };
  const treeIndex = step.kind === 'bootstrap' || step.kind === 'corte' ? step.tree : null;
  const tree = treeIndex === null ? null : forest.trees[treeIndex];
  const counts = treeIndex === null ? null : (forest.inBag[treeIndex] ?? null);
  const shownSplits =
    tree && step.kind === 'corte' ? splitsOf(tree).filter((s) => s.id <= step.split.id) : [];
  const segments = cutSegments(shownSplits, scenario.window);
  const distinct = counts ? counts.filter((c) => c > 0).length : n;

  const probe = config.sonda ?? {
    x: (scenario.window.x[0] + scenario.window.x[1]) / 2,
    y: (scenario.window.y[0] + scenario.window.y[1]) / 2,
  };
  const probeVector = planeVector(probe.x, probe.y, p);
  const votes = forest.trees.map((t) => treeVote(t, probeVector));
  const ones = votes.filter((v) => v === 1).length;
  const winner = ones * 2 >= votes.length ? classes[1] : classes[0];

  let header: string;
  let description: string;
  const readouts: { label: string; value: string; color?: string }[] = [];
  if (step.kind === 'datos') {
    header = `\\{(\\mathbf{x}_i, y_i)\\}_{i=1}^{${n}},\\quad B = ${total}\\ \\text{árboles},\\quad m = ${mtry}\\ \\text{de}\\ p = ${p}\\ \\text{variables por corte}`;
    description = `${n} puntos de entrenamiento de dos clases. Se construirán ${total} árboles de profundidad máxima ${depth}, y en cada corte se sortearán ${mtry} de las ${p} variables.`;
    readouts.push(
      { label: 'Puntos de entrenamiento', value: String(n) },
      { label: 'Árboles', value: String(total) },
      { label: 'Variables sorteadas por corte', value: `${mtry} de ${p}` },
    );
  } else if (step.kind === 'bootstrap') {
    header = `\\text{árbol } ${step.tree + 1}: ${n}\\ \\text{extracciones con reemplazo} \\Rightarrow ${distinct}\\ \\text{puntos distintos},\\ ${n - distinct}\\ \\text{fuera de bolsa}`;
    description = `Árbol ${step.tree + 1}: la muestra bootstrap toma ${n} puntos con reemplazo. Quedan ${distinct} puntos distintos (los grandes salieron varias veces) y ${n - distinct} fuera de bolsa (anillos).`;
    readouts.push(
      { label: 'Árbol', value: `${step.tree + 1} de ${total}` },
      { label: 'Puntos distintos en la muestra', value: `${distinct} de ${n}` },
      {
        label: 'Fuera de bolsa',
        value: `${n - distinct} (${formatNumber((100 * (n - distinct)) / n, 1)} %)`,
      },
    );
  } else if (step.kind === 'corte') {
    const { split } = step;
    const left = split.left;
    const right = split.right;
    const drawn = split.candidates.map((j) => names[j] ?? '').join(', ');
    const chosen = `${names[split.feature] ?? ''} ≤ ${formatNumber(split.threshold, 2)}`;
    header =
      `\\Delta G = ${formatNumber(split.weight, 0)} \\times ${formatNumber(split.impurity, 3)} - ` +
      `${formatNumber(left.weight, 0)} \\times ${formatNumber(left.impurity, 3)} - ` +
      `${formatNumber(right.weight, 0)} \\times ${formatNumber(right.impurity, 3)} = ${formatNumber(split.decrease, 2)}`;
    description = `Árbol ${step.tree + 1}, corte ${step.order + 1}: se sortearon ${drawn} y el mejor corte entre ellas es ${chosen}, que reduce la impureza de Gini ponderada en ${formatNumber(split.decrease, 2)}.`;
    readouts.push(
      { label: 'Árbol', value: `${step.tree + 1} de ${total}` },
      { label: 'Variables sorteadas', value: drawn },
      { label: 'Corte elegido', value: chosen, color: DATA_COLORS.highlight },
      { label: 'Puntos en el nodo (con repeticiones)', value: formatNumber(split.weight, 0) },
      { label: 'Gini del nodo', value: formatNumber(split.impurity, 3) },
      { label: 'Reducción de Gini ponderada', value: formatNumber(split.decrease, 2) },
    );
  } else {
    header = `\\hat{y} = \\operatorname{moda}\\{${votes.map((v) => `\\text{${classes[v] ?? ''}}`).join(', ')}\\} = \\text{${winner}}`;
    description = `Votación en el punto marcado: ${ones} de ${total} árboles votan por ${classes[1]} y ${total - ones} por ${classes[0]}; gana ${winner}.`;
    votes.forEach((v, t) =>
      readouts.push({ label: `Árbol ${t + 1}`, value: classes[v] ?? '', color: CLASS_COLORS[v] }),
    );
    readouts.push({ label: 'Predicción del bosque', value: winner ?? '' });
  }

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={readouts}
      legend={[
        { label: classes[0], color: CLASS_COLORS[0], shape: 'circle' },
        { label: classes[1], color: CLASS_COLORS[1], shape: 'circle' },
        { label: 'Fuera de bolsa (anillo)', color: DATA_COLORS.text, shape: 'ring' },
        { label: 'Corte actual y nodo que divide', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Cortes de cada árbol en el orden en que se eligieron',
        columns: ['árbol', 'corte', 'variables sorteadas', 'corte elegido', 'reducción de Gini'],
        rows: steps
          .filter((s): s is Extract<Step, { kind: 'corte' }> => s.kind === 'corte')
          .map((s) => [
            s.tree + 1,
            s.order + 1,
            s.split.candidates.map((j) => names[j] ?? '').join(', '),
            `${names[s.split.feature] ?? ''} ≤ ${formatNumber(s.split.threshold, 2)}`,
            formatNumber(s.split.decrease, 2),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <ForestPlane
          scenario={scenario}
          label={description}
          share={
            step.kind === 'voto'
              ? (a, b) => forestVoteShare(forest.trees, planeVector(a, b, p))
              : null
          }
          points={scenario.train.X.map((v, i) => {
            const c = counts?.[i] ?? 1;
            return {
              x: v[0] ?? 0,
              y: v[1] ?? 0,
              label: scenario.train.y[i] ?? 0,
              hollow: counts !== null && c === 0,
              scale: c === 0 ? 1 : 1 + COPY_GROWTH * (c - 1),
            };
          })}
          overlay={(x, y) => {
            if (step.kind !== 'corte') return null;
            const box = regionBox(step.split.region, scenario.window);
            return (
              <g aria-hidden="true">
                <rect
                  x={x(box.x0)}
                  y={y(box.y1)}
                  width={Math.max(0, x(box.x1) - x(box.x0))}
                  height={Math.max(0, y(box.y0) - y(box.y1))}
                  fill={DATA_COLORS.highlight}
                  fillOpacity={0.12}
                />
                {segments.map((s) => (
                  <line
                    key={s.id}
                    x1={x(s.x1)}
                    x2={x(s.x2)}
                    y1={y(s.y1)}
                    y2={y(s.y2)}
                    stroke={s.id === step.split.id ? DATA_COLORS.highlight : DATA_COLORS.text}
                    strokeWidth={s.id === step.split.id ? 3.5 : 1.5}
                  />
                ))}
              </g>
            );
          }}
          top={(x, y) =>
            step.kind === 'voto' ? (
              <ProbeMark
                cx={x(probe.x)}
                cy={y(probe.y)}
                text={`${ones} de ${total} por ${classes[1]}`}
              />
            ) : null
          }
        />
        {tree && (
          <div>
            <p className={styles.panelTitle}>Árbol {(treeIndex ?? 0) + 1}</p>
            <TreeDiagram
              tree={tree}
              names={names}
              expanded={(id) => step.kind === 'corte' && id <= step.split.id}
              current={step.kind === 'corte' ? step.split.id : 0}
              label={`Árbol ${(treeIndex ?? 0) + 1} con ${shownSplits.length} cortes`}
            />
            <p className={styles.caption}>
              Bajo cada hoja: puntos de la muestra que llegan a ella, contando repeticiones.
            </p>
          </div>
        )}
      </div>
    </VizFrame>
  );
}
