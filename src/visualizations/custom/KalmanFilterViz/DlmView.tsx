import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './KalmanFilterViz.module.css';

const LENGTH = 120;
const CHUNKS = 12;
const INTERCEPT = 10;
const V = 4;
const BREAK = 60;

interface DlmStep {
  predVar: number;
  s: number;
  gain: number;
  innovation: number;
  beta: number;
  variance: number;
}

/**
 * Dynamic linear model y_t = 10 + beta_t x_t + v_t with a sensitivity that
 * follows a random walk with evolution variance W. Daily sales depend on the
 * temperature and the true sensitivity jumps halfway; the Kalman filter
 * tracks beta_t with its band, against the fixed slope of ordinary least squares.
 */
export function DlmView({
  title,
  evolution: evolution0,
  beta0,
  variance0,
  first,
  seed: seed0,
}: {
  title: string;
  evolution: number;
  beta0: number;
  variance0: number;
  first?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'w',
      label: 'Varianza de evolución del coeficiente',
      min: 0,
      max: 0.05,
      step: 0.001,
      default: evolution0,
      symbol: 'W',
      digits: 3,
    },
  ];
  const parameters = useParameters(definitions);
  const w = Number(parameters.values.w);
  const seed = useSeed(seed0);
  const firstKey = first ? first.join(',') : '';
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    const xs: number[] = [];
    const ys: number[] = [];
    const truth: number[] = [];
    for (let t = 0; t < LENGTH; t += 1) {
      const b = t < BREAK ? 2 : 2.6;
      const x = 30 + 4 * random.normal();
      xs.push(x);
      truth.push(b);
      ys.push(INTERCEPT + b * x + Math.sqrt(V) * random.normal());
    }
    if (firstKey) {
      const [fx = 30, fy = 76] = firstKey.split(',').map(Number);
      xs[0] = fx;
      ys[0] = fy;
    }
    let beta = beta0;
    let variance = variance0;
    const steps: DlmStep[] = xs.map((x, t) => {
      const predVar = variance + w;
      const innovation = (ys[t] ?? 0) - INTERCEPT - beta * x;
      const s = x * x * predVar + V;
      const gain = (predVar * x) / s;
      beta += gain * innovation;
      variance = predVar * (1 - gain * x);
      return { predVar, s, gain, innovation, beta, variance };
    });
    const ols =
      xs.reduce((a, x, t) => a + x * ((ys[t] ?? 0) - INTERCEPT), 0) /
      xs.reduce((a, x) => a + x * x, 0);
    return { xs, ys, truth, steps, ols };
  }, [seed.seed, w, beta0, variance0, firstKey]);
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from({ length: CHUNKS + 1 }, (_, k) =>
      k === 0 ? 'Primer día' : `Días hasta ${(k * LENGTH) / CHUNKS}`,
    ),
    rate: 2,
    resetKey: `${seed.seed}|${w}|${firstKey}`,
  });
  const upTo = Math.max(1, (index * LENGTH) / CHUNKS);
  // With a given first observation the header and readouts stay on that first update.
  const shownStep = firstKey ? 1 : upTo;
  const cur = sim.steps[shownStep - 1];
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex = cur
    ? `t = ${shownStep}:\\ P_{t|t-1} = ${g(cur.predVar, 4)},\\ S = ${g(cur.s, 2)},\\ K = ${g(cur.gain, 4)},\\ \\nu = ${g(cur.innovation, 2)},\\ \\beta_{t|t} = ${g(cur.beta)}`
    : '';
  const before = sim.steps[BREAK - 1]?.beta ?? 0;
  const after = sim.steps[LENGTH - 1]?.beta ?? 0;
  const description =
    `Regresión dinámica con W = ${g(w)}: la sensibilidad verdadera pasa de 2 a 2.6 en el día ${BREAK}. ` +
    `El filtro la estima en ${g(before)} justo antes del cambio y en ${g(after)} al final; la regresión común da una sola pendiente, ${g(sim.ols)}.`;
  const est = sim.steps.map((s) => s.beta);
  const sd = sim.steps.map((s) => Math.sqrt(s.variance));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Coeficiente filtrado actual',
          value: cur ? g(cur.beta) : '',
          color: DATA_COLORS.primary,
        },
        { label: 'Ganancia actual', value: cur ? g(cur.gain, 4) : '' },
        {
          label: 'Pendiente de la regresión común',
          value: g(sim.ols),
          color: DATA_COLORS.negative,
        },
        { label: `Estimación en el día ${BREAK} y al final`, value: `${g(before)} y ${g(after)}` },
      ]}
      legend={[
        { label: 'Coeficiente verdadero', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Coeficiente filtrado y banda del 95 %',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Regresión común', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Primeros pasos del filtro',
        columns: ['día', 'x', 'y', 'ganancia', 'β filtrado'],
        rows: sim.steps
          .slice(0, 15)
          .map((s, t) => [
            t + 1,
            g(sim.xs[t] ?? 0, 1),
            g(sim.ys[t] ?? 0, 1),
            g(s.gain, 4),
            g(s.beta),
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: sim.truth.map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.4,
          },
          {
            points: [
              { x: 1, y: sim.ols },
              { x: LENGTH, y: sim.ols },
            ],
            color: DATA_COLORS.negative,
            width: 1.5,
            dashed: true,
          },
          {
            points: est.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 2.2,
          },
          {
            points: est.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v + 1.96 * (sd[t] ?? 0) })),
            color: DATA_COLORS.primary,
            width: 1,
            dashed: true,
          },
          {
            points: est.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v - 1.96 * (sd[t] ?? 0) })),
            color: DATA_COLORS.primary,
            width: 1,
            dashed: true,
          },
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[1.4, 3.2]}
        xLabel="día t"
        yLabel="sensibilidad βₜ (miles por °C)"
        aspect={0.4}
      />
      <p className={styles.caption}>
        Las ventas se miden en miles de pesos y la temperatura en grados Celsius.
      </p>
    </VizFrame>
  );
}
