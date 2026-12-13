import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  acf,
  difference,
  seasonalDifference,
  whiteNoiseBand,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import {
  driftingSeasonal,
  monthlySeasonal,
  range,
  sd,
  simpleProcess,
  toPoints,
} from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const LENGTH = 200;
const MONTHLY_YEARS = 10;
const MAX_LAG = 24;
const SHORT = 16;
const COLORS = [DATA_COLORS.primary, DATA_COLORS.secondary, DATA_COLORS.tertiary];

interface Version {
  name: string;
  tex: string;
  values: number[];
}

/**
 * A series and its successive differences, each with its correlogram. In the
 * ordinary mode the control is the order d; in the seasonal mode the seasonal
 * difference is taken first and an ordinary difference can be added.
 */
export function DifferencingView({
  title,
  seasonal,
  order: order0,
  kind: kind0,
  addOrdinary,
  fixedSeason,
  data,
  period,
  seed: seed0,
}: {
  title: string;
  seasonal: boolean;
  order: number;
  kind: 'caminata' | 'tendencia' | 'ruido';
  addOrdinary: boolean;
  /** Seasonal series with a fixed pattern plus noise instead of a drifting one. */
  fixedSeason: boolean;
  data?: readonly number[];
  period?: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = seasonal
    ? [
        {
          type: 'toggle',
          key: 'ordinaria',
          label: 'Agregar una diferencia ordinaria',
          default: addOrdinary,
        },
      ]
    : [
        {
          type: 'number',
          key: 'd',
          label: 'Orden de diferenciación',
          min: 0,
          max: 2,
          step: 1,
          default: order0,
          symbol: 'd',
        },
        ...(data
          ? []
          : [
              {
                type: 'select' as const,
                key: 'serie',
                label: 'Serie',
                options: [
                  { value: 'caminata', label: 'Caminata aleatoria' },
                  { value: 'tendencia', label: 'Tendencia lineal más ruido' },
                  { value: 'ruido', label: 'Ruido blanco' },
                ],
                default: kind0,
              },
            ]),
      ];
  const parameters = useParameters(definitions);
  const d = seasonal ? (parameters.values.ordinaria ? 1 : 0) : Number(parameters.values.d);
  const kind = (parameters.values.serie as 'caminata' | 'tendencia' | 'ruido' | undefined) ?? kind0;
  const seed = useSeed(seed0);
  const m = seasonal ? (data ? (period ?? 4) : 12) : 1;
  const original = useMemo(() => {
    if (data) return [...data];
    if (seasonal)
      return fixedSeason
        ? monthlySeasonal(MONTHLY_YEARS, false, seed.seed)
        : driftingSeasonal(MONTHLY_YEARS, seed.seed);
    return simpleProcess(kind, LENGTH, seed.seed);
  }, [data, seasonal, kind, fixedSeason, seed.seed]);
  const versions = useMemo<Version[]>(() => {
    const list: Version[] = [{ name: 'Serie original', tex: 'y_t', values: original }];
    if (seasonal) {
      const s = seasonalDifference(original, m);
      list.push({
        name: `Diferencia estacional (rezago ${m})`,
        tex: `\\nabla_{${m}} y_t = y_t - y_{t-${m}}`,
        values: s,
      });
      if (d >= 1)
        list.push({
          name: 'Más una diferencia ordinaria',
          tex: `\\nabla\\nabla_{${m}} y_t`,
          values: difference(s),
        });
    } else {
      if (d >= 1)
        list.push({
          name: 'Primera diferencia',
          tex: '\\nabla y_t = y_t - y_{t-1}',
          values: difference(original),
        });
      if (d >= 2)
        list.push({
          name: 'Segunda diferencia',
          tex: '\\nabla^2 y_t = \\nabla y_t - \\nabla y_{t-1}',
          values: difference(original, 2),
        });
    }
    return list;
  }, [original, seasonal, m, d]);
  const { index, playback } = useStepTimeline({
    count: versions.length - 1,
    labels: versions.map((v) => v.name),
    rate: 0.7,
    resetKey: `${seed.seed}|${d}|${kind}|${seasonal}`,
  });
  const shown = versions.slice(0, index + 1);
  const isShort = original.length <= SHORT;
  const lags = Math.min(MAX_LAG, Math.floor(original.length / 4));
  const g = (v: number) => formatNumber(v, isShort ? 1 : 3);
  const stats = shown.map((v) => {
    const rho = isShort ? [] : acf(v.values, lags).slice(1);
    return { rho, r1: rho[0] ?? Number.NaN, rm: rho[m - 1] ?? Number.NaN, sd: sd(v.values) };
  });
  const current = shown[shown.length - 1];
  const currentValues = current?.values ?? [];
  const tex =
    current && index > 0
      ? `${current.tex}:\\ ${currentValues.slice(0, 5).map(g).join(',\\ ')}${currentValues.length > 5 ? ',\\ \\dots' : ''}`
      : `y_t:\\ ${original.slice(0, 5).map(g).join(',\\ ')}${original.length > 5 ? ',\\ \\dots' : ''}`;
  const description =
    `${current?.name ?? ''}. ` +
    shown
      .map(
        (v, i) =>
          `${v.name}: desviación ${g(stats[i]?.sd ?? 0)}${isShort ? '' : `, autocorrelación en el rezago ${seasonal ? m : 1} ${g(seasonal ? (stats[i]?.rm ?? 0) : (stats[i]?.r1 ?? 0))}`}`,
      )
      .join('; ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={shown.flatMap((v, i) => [
        {
          label: `Desviación estándar: ${v.name.toLowerCase()}`,
          value: g(stats[i]?.sd ?? 0),
          color: COLORS[i],
        },
        ...(isShort
          ? []
          : [
              {
                label: `Autocorrelación en el rezago ${seasonal ? m : 1}: ${v.name.toLowerCase()}`,
                value: g(seasonal ? (stats[i]?.rm ?? 0) : (stats[i]?.r1 ?? 0)),
                color: COLORS[i],
              },
            ]),
      ])}
      legend={versions.map((v, i) => ({
        label: v.name,
        color: COLORS[i] ?? DATA_COLORS.primary,
        shape: 'line' as const,
      }))}
      description={description}
      dataTable={{
        caption: 'Serie y sus diferencias',
        columns: ['t', ...versions.map((v) => v.name)],
        rows: original.map((_, t) => [
          t + 1,
          ...versions.map((v) => {
            const offset = original.length - v.values.length;
            const value = t >= offset ? v.values[t - offset] : undefined;
            return value === undefined ? 'no existe' : g(value);
          }),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      {shown.map((v, i) => {
        const offset = original.length - v.values.length;
        return (
          <div key={v.name}>
            <p className={styles.panelTitle}>{v.name}</p>
            <div className={isShort ? undefined : styles.pair}>
              <SeriesChart
                label={`${v.name} en el tiempo`}
                series={[
                  {
                    points: toPoints(v.values, offset + 1),
                    color: COLORS[i] ?? DATA_COLORS.primary,
                    width: isShort ? 1.4 : 1.1,
                  },
                  ...(isShort
                    ? [
                        {
                          points: toPoints(v.values, offset + 1),
                          color: COLORS[i] ?? DATA_COLORS.primary,
                          dots: true,
                        },
                      ]
                    : []),
                ]}
                xDomain={[1, original.length]}
                yDomain={range(v.values)}
                xLabel={seasonal && !data ? 'mes t' : 'periodo t'}
                yLabel="valor"
                aspect={isShort ? 0.3 : 0.55}
                minHeight={150}
                maxHeight={220}
              />
              {!isShort && (
                <Correlogram
                  values={stats[i]?.rho ?? []}
                  band={whiteNoiseBand(v.values.length)}
                  label={`Correlograma de ${v.name.toLowerCase()}`}
                  highlight={seasonal ? m : 1}
                  aspect={0.55}
                  minHeight={150}
                  maxHeight={220}
                />
              )}
            </div>
          </div>
        );
      })}
    </VizFrame>
  );
}
