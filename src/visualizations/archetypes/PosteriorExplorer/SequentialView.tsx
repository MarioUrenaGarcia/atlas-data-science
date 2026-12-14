import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityChart } from './DensityChart.tsx';
import styles from './PosteriorExplorer.module.css';
import type { PosteriorExplorerConfig } from './schema.ts';
import {
  betaMean,
  betaTex,
  betaText,
  centralInterval,
  densityLimit,
  densityPoints,
  f3,
  type BetaState,
} from './shared.ts';

interface SequentialViewProps {
  title: string;
  config: PosteriorExplorerConfig;
}

const SHAPE_MAX = 200;
const DAYS_PER_SECOND = 1;

interface Step {
  state: BetaState;
  /** Probability the previous state gave to the observation that arrived (1 for the prior). */
  predicted: number;
  mean: number;
  interval: [number, number];
}

/**
 * Sequential beta-Bernoulli updating: each observation turns the current
 * posterior into the prior of the next step. The lower panel tracks the
 * posterior mean and its 95 % credible interval along the sequence.
 */
export function SequentialView({ title, config }: SequentialViewProps) {
  const sequence = useMemo(() => config.secuencia ?? [], [config.secuencia]);
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'a',
        label: 'Parámetro a del prior',
        symbol: 'a',
        min: 0.5,
        max: SHAPE_MAX,
        step: 0.5,
        digits: 1,
        default: config.a,
      },
      {
        type: 'number',
        key: 'b',
        label: 'Parámetro b del prior',
        symbol: 'b',
        min: 0.5,
        max: SHAPE_MAX,
        step: 0.5,
        digits: 1,
        default: config.b,
      },
    ],
    [config.a, config.b],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const a0 = values.a ?? config.a;
  const b0 = values.b ?? config.b;

  const steps = useMemo(() => {
    const result: Step[] = [];
    let state: BetaState = { a: a0, b: b0 };
    result.push({ state, predicted: 1, mean: betaMean(state), interval: centralInterval(state) });
    for (const value of sequence) {
      const success = betaMean(state);
      const predicted = value === 1 ? success : 1 - success;
      state = { a: state.a + value, b: state.b + 1 - value };
      result.push({ state, predicted, mean: betaMean(state), interval: centralInterval(state) });
    }
    return result;
  }, [a0, b0, sequence]);

  const { index: t, playback } = useStepTimeline({
    count: sequence.length,
    labels: ['prior', ...sequence.map((value, i) => `dato ${i + 1}: ${value}`)],
    rate: DAYS_PER_SECOND,
    resetKey: `${a0}|${b0}|${sequence.join('')}`,
  });
  const step = steps[t] ?? steps[0];
  const previous = steps[Math.max(0, t - 1)] ?? step;
  const current = step?.state ?? { a: a0, b: b0 };
  const before = previous?.state ?? current;
  const [lo, hi] = step?.interval ?? [0, 1];
  const product = steps.slice(1, t + 1).reduce((acc, s) => acc * s.predicted, 1);
  const successes = sequence.reduce<number>((sum, value) => sum + value, 0);
  const batch: BetaState = { a: a0 + successes, b: b0 + sequence.length - successes };

  // Keyed on the shape parameters so the density is recomputed only when the state changes.
  const currentPoints = useMemo(
    () => densityPoints({ a: current.a, b: current.b }),
    [current.a, current.b],
  );
  const beforePoints = useMemo(
    () => densityPoints({ a: before.a, b: before.b }),
    [before.a, before.b],
  );
  const yMax = densityLimit([currentPoints, beforePoints]);
  const observed = sequence[t - 1];

  const header =
    t === 0
      ? `p \\sim ${betaTex(current)},\\quad \\mathbb{E}[p] = ${f3(betaMean(current))}`
      : `${betaTex(before)} \\xrightarrow{\\ x_{${t}} = ${observed ?? 0}\\ } ${betaTex(current)},\\quad P(x_{${t}} = ${observed ?? 0} \\mid x_{1:${t - 1}}) = ${f3(step?.predicted ?? 1)}`;
  const description =
    `Paso ${t} de ${sequence.length}. Posterior ${betaText(current)} con media ${f3(betaMean(current))} ` +
    `e intervalo creíble al 95 % de ${f3(lo)} a ${f3(hi)}. Con todos los datos juntos: ${betaText(batch)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Paso', value: `${t} de ${sequence.length}` },
        { label: 'Dato', value: t === 0 ? 'ninguno' : String(observed) },
        {
          label: 'Predicción del dato',
          value: t === 0 ? 'sin dato' : f3(step?.predicted ?? 1),
        },
        { label: 'Posterior', value: betaText(current), color: DATA_COLORS.secondary },
        { label: 'Intervalo creíble 95 %', value: `[${f3(lo)}, ${f3(hi)}]` },
        { label: 'Producto de predicciones', value: formatNumber(product, 6) },
        { label: 'Todos los datos juntos', value: betaText(batch) },
      ]}
      legend={[
        { label: 'Posterior anterior', color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Posterior actual', color: DATA_COLORS.secondary },
        { label: 'Media posterior', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Intervalo creíble al 95 %', color: DATA_COLORS.primary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Posterior tras cada dato',
        columns: ['paso', 'dato', 'predicción', 'posterior', 'media', 'intervalo 95 %'],
        rows: steps.map((s, i) => [
          i,
          i === 0 ? '' : String(sequence[i - 1]),
          i === 0 ? '' : f3(s.predicted),
          betaText(s.state),
          f3(s.mean),
          `[${f3(s.interval[0])}, ${f3(s.interval[1])}]`,
        ]),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <p className={styles.caption}>
        Secuencia: {sequence.map((value, i) => (i < t ? String(value) : '_')).join(' ')}
      </p>
      <div className={styles.panels}>
        <DensityChart
          label={description}
          curves={[
            { key: 'anterior', points: beforePoints, color: DATA_COLORS.neutral, dashed: true },
            { key: 'actual', points: currentPoints, color: DATA_COLORS.secondary, fill: true },
          ]}
          yMax={yMax}
        />
        <ChartSvg label={description} aspect={0.75} minHeight={220} maxHeight={320}>
          {(box) => {
            const xs = scaleLinear()
              .domain([0, Math.max(1, sequence.length)])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const ys = scaleLinear()
              .domain([0, 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const shown = steps.slice(0, t + 1);
            return (
              <>
                <Axis
                  scale={ys}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="p"
                />
                <Axis
                  scale={xs}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={Math.min(8, sequence.length)}
                  label="datos procesados"
                  format={(value) => formatNumber(value, 0)}
                />
                <CurvePath
                  points={shown.map((s, i) => ({ x: i, y: s.interval[1] }))}
                  xScale={xs}
                  yScale={ys}
                  color={DATA_COLORS.primary}
                  dashed
                  animate={false}
                />
                <CurvePath
                  points={shown.map((s, i) => ({ x: i, y: s.interval[0] }))}
                  xScale={xs}
                  yScale={ys}
                  color={DATA_COLORS.primary}
                  dashed
                  animate={false}
                />
                <CurvePath
                  points={shown.map((s, i) => ({ x: i, y: s.mean }))}
                  xScale={xs}
                  yScale={ys}
                  color={DATA_COLORS.primary}
                  width={2.5}
                  animate={false}
                />
                <g aria-hidden="true">
                  {shown.map((s, i) => (
                    <circle
                      key={i}
                      cx={xs(i)}
                      cy={ys(s.mean)}
                      r={3.5}
                      fill={
                        i === 0
                          ? DATA_COLORS.neutral
                          : sequence[i - 1] === 1
                            ? DATA_COLORS.positive
                            : DATA_COLORS.negative
                      }
                    />
                  ))}
                </g>
              </>
            );
          }}
        </ChartSvg>
      </div>
      <p className={styles.caption}>
        Cada dato convierte la posterior actual en el prior del siguiente paso. Al final, la
        posterior coincide con la que se obtiene procesando todos los datos juntos.
      </p>
    </VizFrame>
  );
}
