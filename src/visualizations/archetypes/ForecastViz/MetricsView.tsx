import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { forecastMetrics } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const TEST = 12;
const NAMES = ['MAE', 'RMSE', 'MAPE (%)', 'sMAPE (%)', 'MASE'];

/**
 * Two forecasts of the same test period scored with MAE, RMSE, MAPE, sMAPE
 * and MASE. One control turns one test value into an outlier and another
 * pushes a value toward zero, to see which metrics react. With given actual
 * values, forecast and scale, the metrics of that single forecast are shown.
 */
export function MetricsView({
  title,
  outlier: outlier0,
  nearZero: nearZero0,
  actual,
  forecast,
  scale,
  seed: seed0,
}: {
  title: string;
  outlier: number;
  nearZero: boolean;
  actual?: readonly number[];
  forecast?: readonly number[];
  scale?: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'atipico',
      label: 'Tamaño de un valor atípico en la prueba',
      min: 0,
      max: 80,
      step: 5,
      default: outlier0,
      symbol: 'δ',
    },
    { type: 'toggle', key: 'cero', label: 'Un valor real cercano a cero', default: nearZero0 },
  ];
  const parameters = useParameters(definitions);
  const outlier = Number(parameters.values.atipico);
  const nearZero = Boolean(parameters.values.cero);
  const seed = useSeed(seed0);
  const given = Boolean(actual && forecast);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    const base = Array.from(
      { length: TEST },
      (_, t) => 50 + 10 * Math.sin((2 * Math.PI * t) / 6) + 3 * random.normal(),
    );
    const a = base.map((v, t) => (t === 7 ? v + outlier : nearZero && t === 3 ? 1 : v));
    const f1 = base.map((v) => v + 3 * random.normal());
    const f2 = base.map((v) => v + 4 + random.normal());
    return { a, f1, f2 };
  }, [seed.seed, outlier, nearZero]);
  const a = given ? [...(actual ?? [])] : sim.a;
  const forecasts = given ? [[...(forecast ?? [])]] : [sim.f1, sim.f2];
  const q = given ? (scale ?? 1) : 4;
  const scores = forecasts.map((f) => {
    const m = forecastMetrics(a, f);
    return [m.mae, m.rmse, m.mape, m.smape, m.mae / q];
  });
  const { index, playback } = useStepTimeline({
    count: NAMES.length,
    labels: ['Valores reales y pronósticos', ...NAMES.map((n) => `Métrica ${n}`)],
    rate: 0.8,
    resetKey: `${outlier}|${nearZero}|${seed.seed}|${given}`,
  });
  const g = (v: number, d = 2) => formatNumber(v, d);
  const errors = a.map((v, t) => v - (forecasts[0]?.[t] ?? 0));
  const n = a.length;
  const texes = [
    `e_t = y_t - \\hat{y}_t = (${errors
      .slice(0, 6)
      .map((e) => g(e, 1))
      .join(',\\ ')}${n > 6 ? ',\\dots' : ''})`,
    `\\text{MAE} = \\tfrac{1}{${n}}\\sum|e_t| = ${g(scores[0]?.[0] ?? 0)}`,
    `\\text{RMSE} = \\sqrt{\\tfrac{1}{${n}}\\sum e_t^2} = ${g(scores[0]?.[1] ?? 0)}`,
    `\\text{MAPE} = \\tfrac{100}{${n}}\\sum\\left|\\tfrac{e_t}{y_t}\\right| = ${g(scores[0]?.[2] ?? 0)}\\,\\%`,
    `\\text{sMAPE} = ${g(scores[0]?.[3] ?? 0)}\\,\\%`,
    `\\text{MASE} = \\frac{${g(scores[0]?.[0] ?? 0)}}{${g(q)}} = ${g(scores[0]?.[4] ?? 0)}`,
  ];
  const description = given
    ? `Valores reales ${a.join(', ')} y pronóstico ${(forecast ?? []).join(', ')}: MAE ${g(scores[0]?.[0] ?? 0)}, RMSE ${g(scores[0]?.[1] ?? 0)}, MAPE ${g(scores[0]?.[2] ?? 0)} %, MASE ${g(scores[0]?.[4] ?? 0)}.`
    : `Dos pronósticos de ${TEST} periodos: el A es ruidoso sin sesgo y el B tiene un sesgo de 4. MAE ${g(scores[0]?.[0] ?? 0)} y ${g(scores[1]?.[0] ?? 0)}; RMSE ${g(scores[0]?.[1] ?? 0)} y ${g(scores[1]?.[1] ?? 0)}; MAPE ${g(scores[0]?.[2] ?? 0)} % y ${g(scores[1]?.[2] ?? 0)} %.`;
  const all = [...a, ...forecasts.flat()];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={given ? undefined : seed}
      parameters={given ? undefined : parameters}
      readouts={NAMES.map((name, i) => ({
        label: given ? name : `${name}: A y B`,
        value:
          index > i
            ? given
              ? g(scores[0]?.[i] ?? 0)
              : `${g(scores[0]?.[i] ?? 0)} y ${g(scores[1]?.[i] ?? 0)}`
            : 'pendiente',
        color: i === index - 1 ? DATA_COLORS.highlight : undefined,
      }))}
      legend={[
        { label: 'Valor real', color: DATA_COLORS.text, shape: 'line' },
        { label: given ? 'Pronóstico' : 'Pronóstico A', color: DATA_COLORS.primary, shape: 'line' },
        ...(given
          ? []
          : [{ label: 'Pronóstico B', color: DATA_COLORS.secondary, shape: 'dashed' as const }]),
      ]}
      description={description}
      dataTable={{
        caption: 'Valores reales y pronósticos',
        columns: ['t', 'real', ...(given ? ['pronóstico'] : ['A', 'B'])],
        rows: a.map((v, t) => [t + 1, g(v, 1), ...forecasts.map((f) => g(f[t] ?? 0, 1))]),
      }}
    >
      <FormulaLine tex={texes[index] ?? ''} />
      <SeriesChart
        label={description}
        series={[
          { points: a.map((v, t) => ({ x: t + 1, y: v })), color: DATA_COLORS.text, width: 1.8 },
          {
            points: (forecasts[0] ?? []).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 2,
          },
          ...(given
            ? []
            : [
                {
                  points: (forecasts[1] ?? []).map((v, t) => ({ x: t + 1, y: v })),
                  color: DATA_COLORS.secondary,
                  width: 2,
                  dashed: true,
                },
              ]),
        ]}
        xDomain={[1, Math.max(2, n)]}
        yDomain={[Math.min(0, ...all) - 2, Math.max(...all) + 5]}
        xLabel="periodo de prueba"
        yLabel="valor"
        aspect={0.4}
      />
      {!given && (
        <p className={styles.caption}>
          La escala del MASE es 4, el error medio del método ingenuo en el entrenamiento.
        </p>
      )}
    </VizFrame>
  );
}
