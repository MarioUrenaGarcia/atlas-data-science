import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  benchmarkForecast,
  forecastMetrics,
  type BenchmarkMethod,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';

const LENGTH = 48;
const TEST = 8;
const PERIOD = 4;
const METHODS: { id: BenchmarkMethod; name: string; color: string }[] = [
  { id: 'ingenuo', name: 'ingenuo', color: DATA_COLORS.primary },
  { id: 'ingenuo-estacional', name: 'ingenuo estacional', color: DATA_COLORS.secondary },
  { id: 'deriva', name: 'deriva', color: DATA_COLORS.tertiary },
  { id: 'media', name: 'media', color: DATA_COLORS.highlight },
];

export type BenchmarkSeries = 'tendencia-estacional' | 'caminata' | 'estacional';

/**
 * The four benchmark methods (naive, seasonal naive, drift and mean) on
 * quarterly data: their forecasts appear one per step over the last eight
 * quarters, held out as a test period, and a table compares their errors.
 * With given data the forecasts extend past the end instead.
 */
export function BenchmarksView({
  title,
  series: series0,
  data,
  seed: seed0,
}: {
  title: string;
  series: BenchmarkSeries;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'serie',
      label: 'Serie',
      options: [
        { value: 'tendencia-estacional', label: 'tendencia y estacionalidad' },
        { value: 'estacional', label: 'solo estacionalidad' },
        { value: 'caminata', label: 'caminata aleatoria' },
      ],
      default: series0,
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.serie as BenchmarkSeries;
  const seed = useSeed(seed0);
  const dataKey = data ? data.join(',') : '';
  const y = useMemo(() => {
    if (dataKey) return dataKey.split(',').map(Number);
    const random = new Random(seed.seed);
    const shape = [-12, 8, -6, 14];
    let walk = 100;
    return Array.from({ length: LENGTH }, (_, t) => {
      walk += 4 * random.normal();
      if (kind === 'caminata') return walk;
      const trend = kind === 'tendencia-estacional' ? 100 + 2 * t : 120;
      return trend + (shape[t % PERIOD] ?? 0) + 3 * random.normal();
    });
  }, [dataKey, kind, seed.seed]);
  const train = dataKey ? y : y.slice(0, LENGTH - TEST);
  const test = dataKey ? [] : y.slice(LENGTH - TEST);
  const horizon = dataKey ? PERIOD : TEST;
  const forecasts = METHODS.map((m) => benchmarkForecast(train, m.id, horizon, PERIOD));
  const errors = forecasts.map((f) => (test.length ? forecastMetrics(test, f) : null));
  const { index, playback } = useStepTimeline({
    count: METHODS.length,
    labels: ['Datos', ...METHODS.map((m) => `Método ${m.name}`)],
    rate: 0.8,
    resetKey: `${kind}|${seed.seed}|${dataKey}`,
  });
  const g = (v: number, d = 1) => formatNumber(v, d);
  const n = train.length;
  const slope = ((train[n - 1] ?? 0) - (train[0] ?? 0)) / (n - 1);
  const current = METHODS[index - 1];
  const tex = current
    ? `\\text{${current.name}}:\\ ${(forecasts[index - 1] ?? [])
        .slice(0, 4)
        .map((v) => g(v))
        .join(',\\ ')}${horizon > 4 ? ',\\ \\dots' : ''}`
    : `\\text{deriva: } \\frac{${g(train[n - 1] ?? 0)} - ${g(train[0] ?? 0)}}{${n - 1}} = ${g(slope, 2)}`;
  const best = errors.reduce(
    (b, e, i) => (e && (!errors[b] || e.mae < (errors[b]?.mae ?? Infinity)) ? i : b),
    0,
  );
  const description = dataKey
    ? `Serie de ${n} trimestres: ingenuo ${g(forecasts[0]?.[0] ?? 0)}; ingenuo estacional ${(forecasts[1] ?? []).map((v) => g(v)).join(', ')}; deriva con pendiente ${g(slope, 2)}, ${g(forecasts[2]?.[0] ?? 0)} a un trimestre y ${g(forecasts[2]?.[3] ?? 0)} a cuatro; media ${g(forecasts[3]?.[0] ?? 0)}.`
    : `Serie de ${LENGTH} trimestres con los últimos ${TEST} reservados para prueba. Errores absolutos medios: ${METHODS.map((m, i) => `${m.name} ${g(errors[i]?.mae ?? 0)}`).join(', ')}; el mejor es ${METHODS[best]?.name}.`;
  const all = [...y, ...forecasts.flat()];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={dataKey ? undefined : seed}
      parameters={dataKey ? undefined : parameters}
      readouts={METHODS.map((m, i) => ({
        label: dataKey ? `${m.name}: a 1 y a 4 trimestres` : `MAE del método ${m.name}`,
        value:
          index > i
            ? dataKey
              ? `${g(forecasts[i]?.[0] ?? 0)} y ${g(forecasts[i]?.[3] ?? 0)}`
              : g(errors[i]?.mae ?? 0)
            : 'pendiente',
        color: m.color,
      }))}
      legend={[
        { label: 'Datos', color: DATA_COLORS.text, shape: 'line' as const },
        ...METHODS.map((m) => ({ label: m.name, color: m.color, shape: 'line' as const })),
      ]}
      description={description}
      dataTable={{
        caption: 'Pronósticos de cada método',
        columns: ['h', ...METHODS.map((m) => m.name), ...(test.length ? ['real'] : [])],
        rows: Array.from({ length: horizon }, (_, h) => [
          h + 1,
          ...forecasts.map((f) => g(f[h] ?? 0)),
          ...(test.length ? [g(test[h] ?? 0)] : []),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          { points: y.map((v, t) => ({ x: t + 1, y: v })), color: DATA_COLORS.text, width: 1.4 },
          ...forecasts.slice(0, index).map((f, i) => ({
            points: [{ x: n, y: train[n - 1] ?? 0 }, ...f.map((v, h) => ({ x: n + h + 1, y: v }))],
            color: METHODS[i]?.color ?? DATA_COLORS.primary,
            width: 2.2,
          })),
        ]}
        xDomain={[1, n + horizon]}
        yDomain={[Math.min(...all) - 5, Math.max(...all) + 5]}
        xLabel="trimestre t"
        yLabel="ventas"
        aspect={0.42}
      />
    </VizFrame>
  );
}
