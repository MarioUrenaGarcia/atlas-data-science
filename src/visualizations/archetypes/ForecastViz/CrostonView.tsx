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
import styles from './ForecastViz.module.css';

const WEEKS = 80;
const CHUNKS = 10;

interface CrostonPath {
  size: number[];
  interval: number[];
  forecast: number[];
  ses: number[];
}

/**
 * Croston's method step by step: the size estimate z and the interval
 * estimate p change only in weeks with demand (with smoothing alpha), and the
 * forecast per week is z / p; simple exponential smoothing of the raw series
 * is run alongside. The optional SBA correction multiplies by 1 - alpha / 2.
 */
function crostonPath(y: readonly number[], alpha: number, z0: number, p0: number): CrostonPath {
  let z = z0;
  let p = p0;
  let gap = 1;
  let s = z0 / p0;
  const out: CrostonPath = { size: [], interval: [], forecast: [], ses: [] };
  for (const v of y) {
    if (v > 0) {
      z += alpha * (v - z);
      p += alpha * (gap - p);
      gap = 1;
    } else gap += 1;
    s += alpha * (v - s);
    out.size.push(z);
    out.interval.push(p);
    out.forecast.push(z / p);
    out.ses.push(s);
  }
  return out;
}

/**
 * Intermittent demand: a weekly series with many zeros, the forecast of simple
 * exponential smoothing and that of Croston's method, and below the size and
 * interval estimates, which only move in weeks with a sale.
 */
export function CrostonView({
  title,
  probability: probability0,
  alpha: alpha0,
  sba: sba0,
  data,
  initial,
  seed: seed0,
}: {
  title: string;
  probability: number;
  alpha: number;
  sba: boolean;
  data?: readonly number[];
  initial?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'p',
      label: 'Probabilidad de demanda por semana',
      min: 0.05,
      max: 0.8,
      step: 0.05,
      default: probability0,
      symbol: 'π',
      digits: 2,
    },
    {
      type: 'number',
      key: 'alpha',
      label: 'Constante de suavizamiento',
      min: 0.05,
      max: 0.5,
      step: 0.05,
      default: alpha0,
      symbol: 'α',
      digits: 2,
    },
    { type: 'toggle', key: 'sba', label: 'Corrección de Syntetos y Boylan (SBA)', default: sba0 },
  ];
  const parameters = useParameters(definitions);
  const prob = Number(parameters.values.p);
  const alpha = Number(parameters.values.alpha);
  const sba = Boolean(parameters.values.sba);
  const seed = useSeed(seed0);
  const dataKey = data ? data.join(',') : '';
  const y = useMemo(() => {
    if (dataKey) return dataKey.split(',').map(Number);
    const random = new Random(seed.seed);
    return Array.from({ length: WEEKS }, () =>
      random.uniform() < prob ? 1 + Math.floor(random.uniform() * 5) : 0,
    );
  }, [dataKey, prob, seed.seed]);
  const first = y.findIndex((v) => v > 0);
  const z0 = initial?.[0] ?? y[first] ?? 1;
  const p0 = initial?.[1] ?? 1 / Math.max(0.05, prob);
  const path = crostonPath(y, alpha, z0, p0);
  const factor = sba ? 1 - alpha / 2 : 1;
  const n = y.length;
  const steps = dataKey ? n : CHUNKS;
  const { index, playback } = useStepTimeline({
    count: steps,
    labels: Array.from(
      { length: steps + 1 },
      (_, k) => `Semanas hasta ${dataKey ? k : (k * n) / CHUNKS}`,
    ),
    rate: dataKey ? 1 : 2,
    resetKey: `${prob}|${alpha}|${sba}|${seed.seed}|${dataKey}`,
  });
  const upTo = dataKey ? index : (index * n) / CHUNKS;
  const last = Math.max(0, upTo - 1);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const z = upTo ? (path.size[last] ?? z0) : z0;
  const p = upTo ? (path.interval[last] ?? p0) : p0;
  const tex = `\\hat{z} = ${g(z)},\\quad \\hat{p} = ${g(p)},\\quad \\hat{y} = \\frac{${g(z)}}{${g(p)}}${sba ? ` \\times ${g(factor)}` : ''} = ${g((z / p) * factor, 3)}`;
  const meanDemand = y.reduce((a, b) => a + b, 0) / n;
  const description =
    `Demanda intermitente de ${n} semanas con media ${g(meanDemand, 3)} por semana. Croston estima tamaño ${g(z)} e intervalo ${g(p)}: pronóstico ${g((z / p) * factor, 3)} por semana${sba ? ' con la corrección SBA' : ''}; ` +
    `el suavizamiento simple termina en ${g(path.ses[last] ?? 0, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={dataKey ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Tamaño estimado ẑ', value: g(z), color: DATA_COLORS.secondary },
        { label: 'Intervalo estimado p̂', value: g(p), color: DATA_COLORS.tertiary },
        {
          label: `Pronóstico de Croston${sba ? ' con SBA' : ''}`,
          value: g((z / p) * factor, 3),
          color: DATA_COLORS.primary,
        },
        { label: 'Suavizamiento simple', value: g(path.ses[last] ?? 0, 3) },
      ]}
      legend={[
        { label: 'Demanda semanal', color: DATA_COLORS.muted, shape: 'square' },
        { label: 'Croston', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Suavizamiento simple', color: DATA_COLORS.negative, shape: 'dashed' },
        { label: 'Tamaño ẑ', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Intervalo p̂', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Estimaciones por semana',
        columns: ['semana', 'demanda', 'ẑ', 'p̂', 'Croston', 'suavizamiento'],
        rows: y
          .slice(0, 30)
          .map((v, t) => [
            t + 1,
            v,
            g(path.size[t] ?? 0),
            g(path.interval[t] ?? 0),
            g((path.forecast[t] ?? 0) * factor, 3),
            g(path.ses[t] ?? 0, 3),
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: path.forecast.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v * factor })),
            color: DATA_COLORS.primary,
            width: 2.4,
          },
          {
            points: path.ses.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.negative,
            width: 1.6,
            dashed: true,
          },
        ]}
        xDomain={[0.5, n + 0.5]}
        yDomain={[0, Math.max(1, ...y) + 0.5]}
        xLabel="semana"
        yLabel="unidades"
        aspect={0.35}
      >
        {({ x, y: ys }) => (
          <g>
            {y
              .slice(0, upTo)
              .map((v, t) =>
                v > 0 ? (
                  <rect
                    key={t}
                    x={x(t + 1) - 2.5}
                    width={5}
                    y={ys(v)}
                    height={ys(0) - ys(v)}
                    fill={DATA_COLORS.muted}
                    opacity={0.6}
                  />
                ) : null,
              )}
          </g>
        )}
      </SeriesChart>
      <p className={styles.panelTitle}>Tamaño e intervalo estimados</p>
      <SeriesChart
        label="Tamaño e intervalo estimados"
        series={[
          {
            points: path.size.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 2,
          },
          {
            points: path.interval.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.tertiary,
            width: 2,
          },
        ]}
        xDomain={[0.5, n + 0.5]}
        yDomain={[0, Math.max(...path.size, ...path.interval) * 1.15]}
        xLabel="semana"
        yLabel="valor estimado"
        aspect={0.24}
        minHeight={140}
      />
    </VizFrame>
  );
}
