import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './KalmanFilterViz.module.css';

const STEPS = 20;
const STAGES = ['Estimación previa', 'Predicción', 'Medición', 'Corrección'];

const bell = (m: number, v: number) => (x: number) =>
  Math.exp((-0.5 * (x - m) ** 2) / v) / Math.sqrt(2 * Math.PI * v);

/**
 * One Kalman update for a scalar level and the gain over time. Top: the
 * predicted density, the measurement density and the corrected density
 * between them, revealed in four steps. Bottom: the gain K_t from a chosen
 * initial variance, which settles at the steady value fixed by Q / R.
 */
export function GainView({
  title,
  q: q0,
  r: r0,
  p0: p00,
  previous,
  measurement,
}: {
  title: string;
  q: number;
  r: number;
  p0: number;
  previous: number;
  measurement: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'q',
      label: 'Varianza del proceso',
      min: 0.05,
      max: 10,
      step: 0.05,
      default: q0,
      symbol: 'Q',
      digits: 2,
    },
    {
      type: 'number',
      key: 'r',
      label: 'Varianza de la medición',
      min: 0.1,
      max: 20,
      step: 0.1,
      default: r0,
      symbol: 'R',
      digits: 1,
    },
    {
      type: 'number',
      key: 'p0',
      label: 'Varianza de la estimación previa',
      min: 0.1,
      max: 100,
      step: 0.1,
      default: p00,
      symbol: 'P',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const q = Number(parameters.values.q);
  const r = Number(parameters.values.r);
  const p0 = Number(parameters.values.p0);
  const pPred = p0 + q;
  const k = pPred / (pPred + r);
  const nu = measurement - previous;
  const xNew = previous + k * nu;
  const pNew = (1 - k) * pPred;
  const pInf = (q + Math.sqrt(q * q + 4 * q * r)) / 2;
  const kInf = pInf / (pInf + r);
  const gains: number[] = [];
  let p = p0;
  for (let t = 0; t < STEPS; t += 1) {
    const pp = p + q;
    const kk = pp / (pp + r);
    gains.push(kk);
    p = (1 - kk) * pp;
  }
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${q}|${r}|${p0}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex =
    [
      `\\hat{x}_{t-1|t-1} = ${g(previous, 2)},\\quad P_{t-1|t-1} = ${g(p0, 2)}`,
      `\\hat{x}_{t|t-1} = ${g(previous, 2)},\\quad P_{t|t-1} = ${g(p0, 2)} + ${g(q, 2)} = ${g(pPred, 2)}`,
      `y_t = ${g(measurement, 2)},\\quad \\nu_t = ${g(nu, 2)},\\quad S_t = ${g(pPred, 2)} + ${g(r, 2)} = ${g(pPred + r, 2)}`,
      `K_t = \\frac{${g(pPred, 2)}}{${g(pPred + r, 2)}} = ${g(k)},\\quad \\hat{x}_{t|t} = ${g(xNew, 2)},\\quad P_{t|t} = ${g(pNew, 2)}`,
    ][index] ?? '';
  const description =
    `Predicción N(${g(previous, 2)}, ${g(pPred, 2)}) y medición ${g(measurement, 2)} con varianza ${g(r, 2)}: ganancia ${g(k)}, estimación corregida ${g(xNew, 2)} con varianza ${g(pNew, 2)}. ` +
    `Ganancia estacionaria ${g(kInf)}, con P∞ = ${g(pInf)}.`;
  const sd = Math.sqrt(Math.max(pPred, r));
  const lo = Math.min(previous, measurement) - 3.5 * sd;
  const hi = Math.max(previous, measurement) + 3.5 * sd;
  const xs = Array.from({ length: 161 }, (_, i) => lo + ((hi - lo) * i) / 160);
  const curve = (f: (x: number) => number) => xs.map((x) => ({ x, y: f(x) }));
  const peak = 1 / Math.sqrt(2 * Math.PI * Math.min(pNew, pPred, r));

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Varianza predicha', value: g(pPred, 2), color: DATA_COLORS.highlight },
        { label: 'Ganancia', value: index >= 3 ? g(k) : 'al corregir', color: DATA_COLORS.primary },
        {
          label: 'Estimación corregida',
          value: index >= 3 ? `${g(xNew, 2)} (varianza ${g(pNew, 2)})` : 'al corregir',
        },
        { label: 'Ganancia estacionaria', value: g(kInf), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Predicción', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Medición', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Corrección', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Ganancia estacionaria', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Ganancia por paso desde la varianza inicial',
        columns: ['paso', 'ganancia'],
        rows: gains.map((v, i) => [i + 1, g(v)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          ...(index >= 1
            ? [{ points: curve(bell(previous, pPred)), color: DATA_COLORS.highlight, width: 2 }]
            : [{ points: curve(bell(previous, p0)), color: DATA_COLORS.muted, width: 2 }]),
          ...(index >= 2
            ? [{ points: curve(bell(measurement, r)), color: DATA_COLORS.secondary, width: 2 }]
            : []),
          ...(index >= 3
            ? [{ points: curve(bell(xNew, pNew)), color: DATA_COLORS.primary, width: 2.8 }]
            : []),
        ]}
        xDomain={[lo, hi]}
        yDomain={[0, peak * 1.1]}
        xLabel="nivel x"
        yLabel="densidad"
        aspect={0.4}
      />
      <p className={styles.panelTitle}>Ganancia a lo largo del tiempo desde P₀ = {g(p0, 1)}</p>
      <SeriesChart
        label="Ganancia por paso"
        series={[
          {
            points: gains.map((v, i) => ({ x: i + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 2.2,
          },
          {
            points: [
              { x: 1, y: kInf },
              { x: STEPS, y: kInf },
            ],
            color: DATA_COLORS.tertiary,
            width: 1.5,
            dashed: true,
          },
        ]}
        xDomain={[1, STEPS]}
        yDomain={[0, 1]}
        xLabel="paso t"
        yLabel="ganancia Kₜ"
        aspect={0.26}
        minHeight={140}
      />
    </VizFrame>
  );
}
