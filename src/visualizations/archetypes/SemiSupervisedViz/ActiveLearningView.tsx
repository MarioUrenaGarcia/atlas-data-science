import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import {
  accuracyOf,
  knnProbability,
  nextQuery,
  type ClassPoint,
} from '../../../lib/ml/semisupervised.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassPlane } from './ClassPlane.tsx';
import { classLegend } from './classes.ts';
import { percent, useSemiSupervisedData } from './data.ts';
import type { SemiSupervisedConfig } from './schema.ts';
import styles from './SemiSupervisedViz.module.css';

const QUERIES_PER_SECOND = 2;
/** Separates the random-query stream from the streams that build the data. */
const QUERY_STREAM = 104729;

interface ViewProps {
  title: string;
  conceptId: string;
  config: SemiSupervisedConfig;
}

interface ActiveState {
  uncertain: number[];
  random: number[];
  curveUncertain: number[];
  curveRandom: number[];
}

function accuracyWith(
  points: readonly ClassPoint[],
  labeled: readonly number[],
  k: number,
): number {
  const train = labeled.map((i) => points[i]).filter((p): p is ClassPoint => p !== undefined);
  return accuracyOf(points, (p) => knnProbability(train, p.x, p.y, k));
}

/**
 * Pool-based active learning. Two learners start from the same labeled
 * points and buy one label per step: one asks for the point whose predicted
 * probability is closest to 0.5 (uncertainty sampling), the other for a point
 * chosen at random. The plane shows the first learner and the order of its
 * queries; the curves compare the accuracy of both as labels are bought.
 */
export function ActiveLearningView({ title, conceptId, config }: ViewProps) {
  const { seed, data, key } = useSemiSupervisedData(
    { ...config, etiquetados: config.etiquetados ?? 1 },
    conceptId,
    'anillos',
  );
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'k',
        label: 'Vecinos del clasificador',
        symbol: 'k',
        min: 1,
        max: 15,
        step: 1,
        digits: 0,
        default: config.k ?? 5,
      },
    ],
    [config.k],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const k = Math.round(values.k ?? 5);
  const budget = config.presupuesto ?? 30;
  const [run, setRun] = useState(0);
  const runKey = `${key}|${k}|${budget}|${run}`;
  const random = useRandomSource(seed.seed + QUERY_STREAM, runKey);
  const start = [...data.given];
  const [state, update] = useResettableState<ActiveState>(runKey, () => {
    const initial = accuracyWith(data.points, start, k);
    return { uncertain: start, random: start, curveUncertain: [initial], curveRandom: [initial] };
  });
  const bought = state.uncertain.length - start.length;
  const playback = usePlayback({
    step: () =>
      update((previous) => {
        if (previous.uncertain.length - start.length >= budget) return previous;
        const qU = nextQuery(
          data.points,
          new Set(previous.uncertain),
          k,
          'incertidumbre',
          random(),
        );
        const qR = nextQuery(data.points, new Set(previous.random), k, 'azar', random());
        const uncertain = qU === null ? previous.uncertain : [...previous.uncertain, qU];
        const randomSet = qR === null ? previous.random : [...previous.random, qR];
        return {
          uncertain,
          random: randomSet,
          curveUncertain: [...previous.curveUncertain, accuracyWith(data.points, uncertain, k)],
          curveRandom: [...previous.curveRandom, accuracyWith(data.points, randomSet, k)],
        };
      }),
    reset: () => setRun((value) => value + 1),
    rate: QUERIES_PER_SECOND,
    done: bought >= Math.min(budget, data.points.length - start.length),
  });

  const train = state.uncertain
    .map((i) => data.points[i])
    .filter((p): p is ClassPoint => p !== undefined);
  const order = new Map(state.uncertain.map((i, position) => [i, position]));
  const lastQuery = bought > 0 ? state.uncertain[state.uncertain.length - 1] : undefined;
  const accU = state.curveUncertain[state.curveUncertain.length - 1] ?? 0;
  const accR = state.curveRandom[state.curveRandom.length - 1] ?? 0;
  const header =
    `\\mathbf{x}^{*} = \\arg\\min_{\\mathbf{x} \\in \\mathcal{U}} \\left| \\hat{p}(1 \\mid \\mathbf{x}) - 0.5 \\right|` +
    `\\qquad n = ${start.length + bought}`;
  const description =
    `Aprendizaje activo tras comprar ${bought} etiquetas además de las ${start.length} iniciales: ` +
    `exactitud ${percent(accU)} preguntando por los puntos más inciertos y ${percent(accR)} preguntando al azar.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Etiquetas compradas', value: `${bought} de ${budget}` },
        {
          label: 'Exactitud, por incertidumbre',
          value: percent(accU),
          color: DATA_COLORS.highlight,
        },
        { label: 'Exactitud, al azar', value: percent(accR), color: DATA_COLORS.muted },
      ]}
      legend={[
        ...classLegend(),
        { label: 'Etiqueta comprada por incertidumbre', color: DATA_COLORS.text, shape: 'circle' },
        {
          label: 'Curva: preguntar por el más incierto',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
        { label: 'Curva: preguntar al azar', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.stack}>
        <ClassPlane
          window={data.window}
          label={description}
          probability={(x, y) => knnProbability(train, x, y, k)}
          points={data.points.map((point, i) => {
            const position = order.get(i);
            const known = position !== undefined;
            return {
              point,
              shown: known ? point.label : null,
              role: data.given.has(i) ? 'dada' : known ? 'inferida' : 'desconocida',
              emphasized: i === lastQuery,
            };
          })}
        />
        <ChartSvg
          label={`Curvas de aprendizaje. ${description}`}
          aspect={0.4}
          minHeight={240}
          maxHeight={420}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([start.length, start.length + budget])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0.4, 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const toPoints = (curve: readonly number[]) =>
              curve.map((value, index) => ({ x: start.length + index, y: value }));
            return (
              <>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={6}
                  format={(v) => `${Math.round(v * 100)} %`}
                  label="exactitud"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={6}
                  label="etiquetas conocidas"
                />
                <CurvePath
                  points={toPoints(state.curveRandom)}
                  xScale={x}
                  yScale={y}
                  color={DATA_COLORS.muted}
                  width={2}
                  dashed
                  animate={false}
                />
                <CurvePath
                  points={toPoints(state.curveUncertain)}
                  xScale={x}
                  yScale={y}
                  color={DATA_COLORS.highlight}
                  width={2.5}
                  animate={false}
                />
              </>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
