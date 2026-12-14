import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { bayesianOnlineChangePoint, cusum, pelt } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './KalmanFilterViz.module.css';

const LENGTH = 200;
const CHANGES = [80, 140];
const CHUNKS = 10;
const HAZARD = 100;

export type ChangeMethod = 'cusum' | 'pelt' | 'bayes';

/**
 * Change point detection on a series whose mean rises at t = 80 and falls
 * back at t = 140 (or on given data). CUSUM accumulates excesses over the
 * reference and alarms above h; PELT finds the optimal segmentation with a
 * penalty beta per change; the online Bayesian method tracks the most likely
 * run length, which drops to zero after each change.
 */
export function ChangePointView({
  title,
  method: method0,
  shift: shift0,
  threshold: threshold0,
  penalty: penalty0,
  data,
  reference,
  slack,
  seed: seed0,
}: {
  title: string;
  method: ChangeMethod;
  shift: number;
  threshold: number;
  penalty: number;
  data?: readonly number[];
  reference?: number;
  slack?: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'metodo',
      label: 'Método',
      options: [
        { value: 'cusum', label: 'CUSUM' },
        { value: 'pelt', label: 'PELT' },
        { value: 'bayes', label: 'Bayesiano en línea' },
      ],
      default: method0,
    },
    {
      type: 'number',
      key: 'delta',
      label: 'Tamaño del cambio de media',
      min: 0.25,
      max: 3,
      step: 0.25,
      default: shift0,
      symbol: 'δ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'h',
      label: 'Umbral de CUSUM',
      min: 1,
      max: 15,
      step: 0.5,
      default: threshold0,
      symbol: 'h',
      digits: 1,
    },
    {
      type: 'number',
      key: 'beta',
      label: 'Penalización de PELT',
      min: 1,
      max: 40,
      step: 1,
      default: penalty0,
      symbol: 'β',
    },
  ];
  const parameters = useParameters(definitions);
  const method = parameters.values.metodo as ChangeMethod;
  const delta = Number(parameters.values.delta);
  const h = Number(parameters.values.h);
  const beta = Number(parameters.values.beta);
  const seed = useSeed(seed0);
  const dataKey = data ? data.join(',') : '';
  const y = useMemo(() => {
    if (dataKey) return dataKey.split(',').map(Number);
    const random = new Random(seed.seed);
    return Array.from(
      { length: LENGTH },
      (_, t) => (t >= (CHANGES[0] ?? 0) && t < (CHANGES[1] ?? 0) ? delta : 0) + random.normal(),
    );
  }, [dataKey, seed.seed, delta]);
  const n = y.length;
  const mu0 = reference ?? 0;
  const k = slack ?? delta / 2;
  const cs = cusum(y, mu0, k, h);
  const segments = useMemo(() => pelt(y, beta), [y, beta]);
  const bayes = useMemo(() => bayesianOnlineChangePoint(y, HAZARD, mu0, 3, 1), [y, mu0]);
  const steps = dataKey ? n : CHUNKS;
  const { index, playback } = useStepTimeline({
    count: steps,
    labels: Array.from(
      { length: steps + 1 },
      (_, i) => `Datos hasta t = ${dataKey ? i : (i * n) / CHUNKS}`,
    ),
    rate: dataKey ? 1 : 2,
    resetKey: `${seed.seed}|${delta}|${h}|${beta}|${method}|${dataKey}`,
  });
  const upTo = dataKey ? index : (index * n) / CHUNKS;
  const g = (v: number, d = 2) => formatNumber(v, d);
  const alarm = cs.detectedAt >= 0 && cs.detectedAt < upTo ? cs.detectedAt + 1 : null;
  const last = Math.max(0, upTo - 1);
  const tex =
    method === 'cusum'
      ? `S_{${upTo}} = \\max(0,\\ S_{${upTo - 1}} + x_{${upTo}} - ${g(mu0)} - ${g(k)}) = ${g(cs.statistic[last] ?? 0)}${alarm ? `,\\ \\text{alarma en } t = ${alarm}` : ''}`
      : method === 'pelt'
        ? `\\text{cambios: } ${segments.length ? segments.map((s) => s + 1).join(',\\ ') : '\\text{ninguno}'},\\quad \\beta = ${beta}`
        : `\\hat{r}_{${upTo}} = ${bayes.mapRun[last] ?? 0},\\quad P(r_t \\le 5) = ${g(bayes.recentChange[last] ?? 0, 3)}`;
  const description =
    method === 'cusum'
      ? `CUSUM con referencia ${g(mu0)}, holgura ${g(k)} y umbral ${g(h, 1)}: ${cs.detectedAt >= 0 ? `alarma en t = ${cs.detectedAt + 1}` : 'sin alarma'}.`
      : method === 'pelt'
        ? `PELT con penalización ${beta}: cambios en ${segments.length ? segments.map((s) => s + 1).join(', ') : 'ningún punto'}.`
        : `Método bayesiano en línea: la longitud de racha más probable cae a cero tras cada cambio; al final vale ${bayes.mapRun[n - 1] ?? 0}.`;
  const lo = Math.min(...y) - 0.5;
  const hi = Math.max(...y) + 0.5;
  const segMeans = [0, ...segments, n].slice(0, -1).map((start, i) => {
    const end = [...segments, n][i] ?? n;
    const part = y.slice(start, end);
    return { start, end, mean: part.reduce((a, b) => a + b, 0) / Math.max(1, part.length) };
  });

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={dataKey ? undefined : seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Método',
          value: method === 'cusum' ? 'CUSUM' : method === 'pelt' ? 'PELT' : 'bayesiano en línea',
        },
        ...(dataKey
          ? []
          : [{ label: 'Cambios verdaderos', value: CHANGES.map((c) => c + 1).join(' y ') }]),
        {
          label: 'Alarma de CUSUM',
          value: cs.detectedAt >= 0 ? `t = ${cs.detectedAt + 1}` : 'ninguna',
          color: DATA_COLORS.negative,
        },
        {
          label: 'Cambios de PELT',
          value: segments.length ? segments.map((s) => s + 1).join(', ') : 'ninguno',
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.text, shape: 'line' },
        {
          label:
            method === 'cusum'
              ? 'Suma acumulada y umbral'
              : method === 'pelt'
                ? 'Medias por segmento'
                : 'Longitud de racha más probable',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Estadísticos por tiempo',
        columns: ['t', 'x', 'CUSUM', 'racha más probable'],
        rows: y
          .slice(0, Math.min(n, 30))
          .map((v, t) => [t + 1, g(v), g(cs.statistic[t] ?? 0), bayes.mapRun[t] ?? 0]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie con los cambios encontrados"
        series={[
          {
            points: y.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.1,
          },
          ...(method === 'pelt' && upTo >= n
            ? segMeans.map((s) => ({
                points: [
                  { x: s.start + 1, y: s.mean },
                  { x: s.end, y: s.mean },
                ],
                color: DATA_COLORS.primary,
                width: 3,
              }))
            : []),
        ]}
        xDomain={[1, n]}
        yDomain={[lo, hi]}
        xLabel="tiempo t"
        yLabel="medición"
        aspect={0.3}
      >
        {({ x, y: ys }) => (
          <g>
            {alarm && method === 'cusum' && (
              <line
                x1={x(alarm)}
                x2={x(alarm)}
                y1={ys(lo)}
                y2={ys(hi)}
                stroke={DATA_COLORS.negative}
                strokeWidth={2}
                strokeDasharray="5 3"
              />
            )}
          </g>
        )}
      </SeriesChart>
      {method !== 'pelt' && (
        <>
          <p className={styles.panelTitle}>
            {method === 'cusum' ? 'Suma acumulada Sₜ y umbral h' : 'Longitud de racha más probable'}
          </p>
          <SeriesChart
            label={method === 'cusum' ? 'Suma acumulada' : 'Longitud de racha'}
            series={[
              method === 'cusum'
                ? {
                    points: cs.statistic.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
                    color: DATA_COLORS.primary,
                    width: 2,
                  }
                : {
                    points: bayes.mapRun.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
                    color: DATA_COLORS.primary,
                    width: 2,
                  },
              ...(method === 'cusum'
                ? [
                    {
                      points: [
                        { x: 1, y: h },
                        { x: n, y: h },
                      ],
                      color: DATA_COLORS.negative,
                      width: 1.5,
                      dashed: true,
                    },
                  ]
                : []),
            ]}
            xDomain={[1, n]}
            yDomain={[
              0,
              method === 'cusum'
                ? Math.max(h * 1.3, ...cs.statistic)
                : Math.max(10, ...bayes.mapRun) * 1.05,
            ]}
            xLabel="tiempo t"
            yLabel={method === 'cusum' ? 'Sₜ' : 'racha r̂ₜ'}
            aspect={0.24}
            minHeight={140}
          />
        </>
      )}
    </VizFrame>
  );
}
