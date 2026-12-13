import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  etsName,
  fitEts,
  simulateEtsPaths,
  type EtsError,
  type EtsSpec,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ForecastViz.module.css';
import { FanChart } from './FanChart.tsx';

const PERIOD = 12;
const HORIZON = 24;
const PATHS = 300;
const SHAPE = [-0.6, -0.55, -0.35, -0.1, 0.2, 0.55, 1, 0.9, 0.3, -0.25, -0.5, -0.6];

export type EtsSeries = 'nivel' | 'tendencia' | 'estacional';

const SERIES_NAMES: Record<EtsSeries, string> = {
  nivel: 'Demanda alrededor de un nivel alto',
  tendencia: 'Usuarios con crecimiento que se frena',
  estacional: 'Pasajeros con estacionalidad creciente',
};

function makeSeries(kind: EtsSeries, seed: number): number[] {
  const random = new Random(seed);
  if (kind === 'nivel') {
    let level = 1000;
    return Array.from({ length: 72 }, () => (level += random.normal(0, 15)) + random.normal(0, 30));
  }
  if (kind === 'tendencia')
    return Array.from(
      { length: 72 },
      (_, t) => 200 + 60 * (1 - Math.exp(-t / 30)) * 5 + random.normal(0, 6),
    );
  return Array.from({ length: 96 }, (_, t) => {
    const level = 200 * Math.exp(0.01 * t);
    return level * (1 + 0.3 * (SHAPE[t % PERIOD] ?? 0)) * Math.exp(random.normal(0, 0.03));
  });
}

function candidates(kind: EtsSeries, error: EtsError): EtsSpec[] {
  if (kind === 'estacional')
    return [
      { error, trend: 'A', season: 'N' },
      { error, trend: 'A', season: 'A' },
      { error, trend: 'A', season: 'M' },
    ];
  return [
    { error, trend: 'N', season: 'N' },
    { error, trend: 'A', season: 'N' },
    { error, trend: 'Ad', season: 'N' },
  ];
}

function quantile(sorted: readonly number[], p: number): number {
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))));
  return sorted[i] ?? Number.NaN;
}

/**
 * Several ETS models fitted to the same series, one per step, with their
 * AICc in a table. The model with the lowest AICc is forecast, with 80 % and
 * 95 % intervals from simulated future paths.
 */
export function EtsView({
  title,
  series: series0,
  error: error0,
  seed: seed0,
}: {
  title: string;
  series: EtsSeries;
  error: EtsError;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'serie',
      label: 'Serie',
      options: (Object.keys(SERIES_NAMES) as EtsSeries[]).map((v) => ({
        value: v,
        label: SERIES_NAMES[v],
      })),
      default: series0,
    },
    {
      type: 'select',
      key: 'error',
      label: 'Tipo de error',
      options: [
        { value: 'A', label: 'Aditivo (A)' },
        { value: 'M', label: 'Multiplicativo (M)' },
      ],
      default: error0,
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.serie as EtsSeries;
  const error = parameters.values.error as EtsError;
  const seed = useSeed(seed0);
  const series = useMemo(() => makeSeries(kind, seed.seed), [kind, seed.seed]);
  const fits = useMemo(
    () => candidates(kind, error).map((spec) => fitEts(series, spec, PERIOD, HORIZON)),
    [series, kind, error],
  );
  const { index, playback } = useStepTimeline({
    count: fits.length,
    labels: ['Serie', ...fits.map((f) => `Ajuste de ${etsName(f.spec)}`)],
    rate: 0.8,
    resetKey: `${seed.seed}|${kind}|${error}`,
  });
  const evaluated = fits.slice(0, index);
  const best = evaluated.reduce<(typeof fits)[number] | null>(
    (a, f) => (!a || f.aicc < a.aicc ? f : a),
    null,
  );
  const done = index >= fits.length;
  const overall = useMemo(
    () =>
      fits.reduce<(typeof fits)[number] | null>((a, f) => (!a || f.aicc < a.aicc ? f : a), null),
    [fits],
  );
  const simulated = useMemo(() => {
    if (!overall) return null;
    const paths = simulateEtsPaths(
      series,
      overall,
      PERIOD,
      HORIZON,
      PATHS,
      new Random(seed.seed + 17),
    );
    const q = (p: number) =>
      Array.from({ length: HORIZON }, (_, h) =>
        quantile(
          paths.map((path) => path[h] ?? 0).sort((a, b) => a - b),
          p,
        ),
      );
    return { l95: q(0.025), u95: q(0.975), l80: q(0.1), u80: q(0.9) };
  }, [overall, series, seed.seed]);
  const bands = done ? simulated : null;
  const n = series.length;
  const g = (v: number, d = 1) => formatNumber(v, d);
  const current = evaluated[evaluated.length - 1];
  const tex = current
    ? `\\text{${etsName(current.spec)}}:\\ \\ell = ${g(current.logLikelihood)},\\ k = ${current.k},\\ \\text{AICc} = -2\\ell + 2k + \\frac{2k(k+1)}{n - k - 1} = ${g(current.aicc)}`
    : '\\text{AICc} = -2\\ell + 2k + \\frac{2k(k+1)}{n - k - 1}';
  const all = [...series, ...(bands ? [...bands.l95, ...bands.u95] : [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.06;
  const description =
    `${SERIES_NAMES[kind]} con error ${error === 'A' ? 'aditivo' : 'multiplicativo'}. ` +
    evaluated.map((f) => `${etsName(f.spec)}: AICc ${g(f.aicc)}`).join('; ') +
    (best && done ? `. Menor AICc: ${etsName(best.spec)}.` : '.');
  const last95 = bands
    ? `${g(bands.l95[HORIZON - 1] ?? 0)} a ${g(bands.u95[HORIZON - 1] ?? 0)}`
    : 'al terminar';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Modelos ajustados', value: `${index} de ${fits.length}` },
        {
          label: 'Modelo con menor AICc',
          value: best ? etsName(best.spec) : 'sin ajustar',
          color: DATA_COLORS.highlight,
        },
        {
          label: `Intervalo del 95 % a ${HORIZON} pasos`,
          value: last95,
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Pronóstico del mejor modelo', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Intervalos del 80 % y 95 %', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Modelos comparados',
        columns: ['modelo', 'α', 'β', 'γ', 'φ', 'k', 'log-verosimilitud', 'AICc'],
        rows: fits.map((f) => [
          etsName(f.spec),
          g(f.parameters.alpha, 2),
          f.spec.trend === 'N' ? 'no aplica' : g(f.parameters.beta, 2),
          f.spec.season === 'N' ? 'no aplica' : g(f.parameters.gamma, 2),
          f.spec.trend === 'Ad' ? g(f.parameters.phi, 2) : 'no aplica',
          f.k,
          g(f.logLikelihood),
          g(f.aicc),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <FanChart
        label={description}
        series={[
          {
            points: series.map((y, i) => ({ x: i + 1, y })),
            color: DATA_COLORS.primary,
            width: 1.3,
          },
          ...(done && best
            ? [
                {
                  points: best.forecast.map((y, h) => ({ x: n + h + 1, y })),
                  color: DATA_COLORS.highlight,
                  width: 2.4,
                },
              ]
            : []),
        ]}
        bands={
          bands
            ? [
                { start: n + 1, lower: bands.l95, upper: bands.u95, opacity: 0.15 },
                { start: n + 1, lower: bands.l80, upper: bands.u80, opacity: 0.25 },
              ]
            : []
        }
        xDomain={[1, n + HORIZON]}
        yDomain={[lo - pad, hi + pad]}
        xLabel="mes t"
        yLabel="valor de la serie"
      />
      <table className={styles.matrix}>
        <caption className={styles.caption}>AICc de cada modelo (menor es mejor)</caption>
        <thead>
          <tr>
            <th scope="col">Modelo</th>
            <th scope="col">k</th>
            <th scope="col">AICc</th>
          </tr>
        </thead>
        <tbody>
          {fits.map((f, i) => (
            <tr key={etsName(f.spec)}>
              <th scope="row">{etsName(f.spec)}</th>
              <td>{f.k}</td>
              <td className={done && best === f ? styles.matrixActive : undefined}>
                {i < index ? g(f.aicc) : 'sin ajustar'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </VizFrame>
  );
}
