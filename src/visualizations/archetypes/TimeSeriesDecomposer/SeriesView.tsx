import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { dailySales, lagOneCorrelation, mean, range, sd, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const DAYS = 84;
const POINTS_PER_SECOND = 8;
const MIN_FOR_CORRELATION = 3;

/**
 * A series drawn point by point in its order, next to the same values in a
 * shuffled order: mean and spread stay the same, the dependence between
 * consecutive values and the visible patterns do not.
 */
export function SeriesView({
  title,
  data,
  shuffled,
  weekly,
  seed: seed0,
}: {
  title: string;
  data?: readonly number[];
  shuffled: boolean;
  weekly: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    { type: 'toggle', key: 'revuelta', label: 'Revolver el orden de los días', default: shuffled },
    ...(data
      ? []
      : [
          {
            type: 'toggle' as const,
            key: 'semanal',
            label: 'Promediar por semana',
            default: weekly,
          },
        ]),
  ];
  const parameters = useParameters(definitions);
  const isShuffled = Boolean(parameters.values.revuelta);
  const isWeekly = !data && Boolean(parameters.values.semanal);
  const seed = useSeed(seed0);
  const original = useMemo(
    () => (data ? [...data] : dailySales(DAYS, seed.seed)),
    [data, seed.seed],
  );
  const values = useMemo(() => {
    const ordered = isShuffled ? new Random(seed.seed + 1).shuffle([...original]) : original;
    if (!isWeekly) return ordered;
    return Array.from({ length: Math.floor(ordered.length / 7) }, (_, w) =>
      mean(ordered.slice(7 * w, 7 * w + 7)),
    );
  }, [isShuffled, isWeekly, original, seed.seed]);
  const n = values.length;
  const { index, playback } = useStepTimeline({
    count: n,
    rate: data ? 1.5 : POINTS_PER_SECOND,
    resetKey: `${seed.seed}|${isShuffled}|${isWeekly}|${n}`,
  });
  const shown = values.slice(0, index);
  const yDomain = range(original);
  const g = (v: number) => formatNumber(v, 2);
  const current = shown[shown.length - 1];
  const r1 = shown.length >= MIN_FOR_CORRELATION ? lagOneCorrelation(shown) : Number.NaN;
  const tex =
    current === undefined
      ? 'y_1, y_2, \\dots, y_n'
      : `y_{${index}} = ${g(current)},\\quad \\bar{y} = ${g(mean(shown))}`;
  const unit = data
    ? 'valor'
    : isWeekly
      ? 'venta diaria promedio de la semana (miles de pesos)'
      : 'ventas (miles de pesos)';
  const timeLabel = data ? 'periodo t' : isWeekly ? 'semana' : 'día t';
  const description =
    `${isShuffled ? 'Serie con el orden revuelto' : 'Serie en su orden original'}: ${index} de ${n} valores dibujados. ` +
    `Media ${g(mean(shown))}, correlación con el valor anterior ${Number.isFinite(r1) ? g(r1) : 'aún no definida'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Valores dibujados', value: `${index} de ${n}` },
        { label: 'Media', value: shown.length ? g(mean(shown)) : 'sin datos' },
        { label: 'Desviación estándar', value: shown.length > 1 ? g(sd(shown)) : 'sin datos' },
        {
          label: 'Correlación con el valor anterior',
          value: Number.isFinite(r1) ? g(r1) : 'sin datos',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        {
          label: isShuffled ? 'Orden revuelto' : 'Orden original',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Último valor', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Valores de la serie en el orden mostrado',
        columns: ['t', unit],
        rows: values.map((v, t) => [t + 1, g(v)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[{ points: toPoints(shown), color: DATA_COLORS.primary, width: 2 }]}
        xDomain={[1, n]}
        yDomain={yDomain}
        xLabel={timeLabel}
        yLabel={unit}
      >
        {({ x, y }) =>
          current !== undefined ? (
            <circle cx={x(index)} cy={y(current)} r={5} fill={DATA_COLORS.highlight} />
          ) : null
        }
      </SeriesChart>
      <p className={styles.caption}>
        Eje vertical: {unit}; eje horizontal: posición en el tiempo. Revolver conserva los valores,
        pero no su orden.
      </p>
    </VizFrame>
  );
}
