import { useMemo } from 'react';
import { classicalDecomposition, stl } from '../../../lib/timeseries/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { growingJuly, range, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const YEARS = 10;
const PERIOD = 12;
const JULY = 6;
const ROBUST_PASSES = 5;
const STAGES = [
  'Serie mensual',
  'Componente estacional (loess de cada subserie de meses)',
  'Tendencia (loess de la serie sin estacionalidad)',
  'Residuo',
  'Efecto de julio por año: STL frente a la descomposición clásica',
];

/**
 * STL on a monthly series whose July peak changes over the years: the stages
 * appear one at a time and the last panel compares the July effect that STL
 * estimates each year with the single value of the classical decomposition.
 */
export function StlView({
  title,
  window: window0,
  robust: robust0,
  outlier: outlier0,
  pattern,
  noise,
  seed: seed0,
}: {
  title: string;
  window: number;
  robust: boolean;
  outlier: boolean;
  pattern: 'lineal' | 'salto';
  noise: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'ns',
      label: 'Ventana estacional',
      min: 7,
      max: 101,
      step: 2,
      default: window0,
      symbol: 'n_s',
      unit: 'años',
    },
    { type: 'toggle', key: 'robusta', label: 'Ciclo de robustez', default: robust0 },
    { type: 'toggle', key: 'atipico', label: 'Insertar un valor atípico', default: outlier0 },
  ];
  const parameters = useParameters(definitions);
  const ns = Number(parameters.values.ns);
  const robust = Boolean(parameters.values.robusta);
  const outlier = Boolean(parameters.values.atipico);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => growingJuly(YEARS, seed.seed, outlier, noise, pattern),
    [seed.seed, outlier, noise, pattern],
  );
  const fit = useMemo(
    () => stl(series, PERIOD, { seasonalWindow: ns, outerIterations: robust ? ROBUST_PASSES : 0 }),
    [series, ns, robust],
  );
  const classical = useMemo(() => classicalDecomposition(series, PERIOD, 'aditiva'), [series]);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.7,
    resetKey: `${seed.seed}|${ns}|${robust}|${outlier}`,
  });
  const n = series.length;
  const julyStl = Array.from({ length: YEARS }, (_, k) => fit.seasonal[k * PERIOD + JULY] ?? 0);
  const julyClassical = classical.indices[JULY] ?? 0;
  const residualStl = (k: number) => fit.remainder[k * PERIOD + JULY] ?? 0;
  const residualClassical = (k: number) => classical.remainder[k * PERIOD + JULY] ?? Number.NaN;
  const g = (v: number) => formatNumber(v, 1);
  const last = YEARS - 1;
  // The classical trend does not reach the last six months, so residuals are compared one year earlier.
  const compared = YEARS - 2;
  const tex =
    index === 1
      ? `\\hat{S}_{\\text{jul, año 1}} = ${g(julyStl[0] ?? 0)},\\quad \\hat{S}_{\\text{jul, año ${YEARS}}} = ${g(julyStl[last] ?? 0)}`
      : index === 2
        ? `\\hat{T}_t = \\text{loess}(y_t - \\hat{S}_t),\\quad n_s = ${ns}`
        : index >= 3
          ? `\\hat{R}_{\\text{jul, año ${YEARS - 1}}}:\\ \\text{STL } ${g(residualStl(compared))},\\ \\text{clásica } ${g(residualClassical(compared))}`
          : 'y_t = \\hat{T}_t + \\hat{S}_t + \\hat{R}_t';
  const description =
    `STL con ventana estacional ${ns}${robust ? ' y robustez' : ''}. Efecto de julio estimado: ` +
    `año 1 ${g(julyStl[0] ?? 0)}, año ${YEARS} ${g(julyStl[last] ?? 0)}; la clásica da ${g(julyClassical)} todos los años.`;
  const dim = (stage: number, values: readonly number[]) =>
    index >= stage ? values : values.map(() => Number.NaN);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={noise ? seed : undefined}
      parameters={parameters}
      readouts={[
        { label: 'Etapa', value: STAGES[index] ?? '' },
        {
          label: 'Efecto de julio STL, año 1',
          value: g(julyStl[0] ?? 0),
          color: DATA_COLORS.secondary,
        },
        {
          label: `Efecto de julio STL, año ${YEARS}`,
          value: g(julyStl[last] ?? 0),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Efecto de julio clásica (fijo)',
          value: g(julyClassical),
          color: DATA_COLORS.tertiary,
        },
        { label: `Residuo de julio año ${YEARS - 1}, STL`, value: g(residualStl(compared)) },
        {
          label: `Residuo de julio año ${YEARS - 1}, clásica`,
          value: g(residualClassical(compared)),
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Tendencia', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Estacionalidad STL', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Clásica', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Residuo', color: DATA_COLORS.neutral, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Efecto de julio por año',
        columns: ['año', 'STL', 'clásica', 'residuo STL', 'residuo clásica'],
        rows: julyStl.map((v, k) => [
          k + 1,
          g(v),
          g(julyClassical),
          g(residualStl(k)),
          Number.isFinite(residualClassical(k)) ? g(residualClassical(k)) : 'no existe',
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.stage}>{STAGES[index]}</p>
      <SeriesChart
        label={description}
        series={[
          { points: toPoints(series), color: DATA_COLORS.primary, width: 1.4 },
          { points: toPoints(dim(2, fit.trend)), color: DATA_COLORS.highlight, width: 3 },
        ]}
        xDomain={[1, n]}
        yDomain={range(series)}
        xLabel="mes t"
        yLabel="valor mensual"
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Estacionalidad</p>
          <SeriesChart
            label="Componente estacional de STL"
            series={[
              { points: toPoints(dim(1, fit.seasonal)), color: DATA_COLORS.secondary, width: 1.6 },
            ]}
            xDomain={[1, n]}
            yDomain={range([...fit.seasonal, ...classical.seasonal])}
            xLabel="mes t"
            yLabel="efecto"
            aspect={0.55}
            minHeight={160}
            maxHeight={210}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Residuo</p>
          <SeriesChart
            label="Residuo de STL"
            series={[
              { points: toPoints(dim(3, fit.remainder)), color: DATA_COLORS.neutral, width: 1.4 },
            ]}
            xDomain={[1, n]}
            yDomain={range([...fit.remainder, ...classical.remainder.filter(Number.isFinite), 0])}
            xLabel="mes t"
            yLabel="residuo"
            aspect={0.55}
            minHeight={160}
            maxHeight={210}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>Efecto de julio por año</p>
      <SeriesChart
        label="Efecto de julio estimado cada año"
        series={[
          {
            points: toPoints(index >= 4 ? julyStl : julyStl.map(() => Number.NaN)),
            color: DATA_COLORS.secondary,
            width: 2.5,
          },
          {
            points: toPoints(index >= 4 ? julyStl : julyStl.map(() => Number.NaN)),
            color: DATA_COLORS.secondary,
            dots: true,
          },
          {
            points: toPoints(julyStl.map(() => (index >= 4 ? julyClassical : Number.NaN))),
            color: DATA_COLORS.tertiary,
            width: 2,
            dashed: true,
          },
        ]}
        xDomain={[1, YEARS]}
        yDomain={range([...julyStl, julyClassical])}
        xLabel="año"
        yLabel="efecto de julio"
        aspect={0.35}
        minHeight={160}
        maxHeight={220}
      />
      <p className={styles.caption}>
        Los efectos de STL están centrados en cada año: el promedio de los doce efectos estacionales
        de un año es casi cero, así que el pico de julio se reparte con el nivel.
      </p>
    </VizFrame>
  );
}
