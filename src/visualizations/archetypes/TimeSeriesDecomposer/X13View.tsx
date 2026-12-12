import { useMemo } from 'react';
import { adjustCalendar, classicalDecomposition } from '../../../lib/timeseries/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { easterSales, MONTHS, range, toPoints, X13_FIRST_YEAR } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const YEARS = 10;
const STAGES = [
  'Serie mensual de ventas con Semana Santa móvil y un valor atípico',
  'Regresión: efectos de Semana Santa y del atípico',
  'Factores estacionales de cada mes',
  'Serie desestacionalizada comparada con la clásica',
];

/** Month label such as "mar 2016" for position t. */
function monthLabel(t: number): string {
  return `${MONTHS[t % 12]} ${X13_FIRST_YEAR + Math.floor(t / 12)}`;
}

/**
 * Seasonal adjustment with calendar and outlier regressors: the months where
 * Easter falls and the outlier are estimated first, so they do not distort
 * the seasonal factors, and the adjusted series is compared with the one of a
 * classical decomposition that ignores them.
 */
export function X13View({
  title,
  easter: easter0,
  outlier: outlier0,
  seed: seed0,
}: {
  title: string;
  easter: boolean;
  outlier: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    { type: 'toggle', key: 'pascua', label: 'Corregir Semana Santa', default: easter0 },
    { type: 'toggle', key: 'atipico', label: 'Tratar el valor atípico', default: outlier0 },
  ];
  const parameters = useParameters(definitions);
  const modelEaster = Boolean(parameters.values.pascua);
  const modelOutlier = Boolean(parameters.values.atipico);
  const seed = useSeed(seed0);
  const data = useMemo(() => easterSales(YEARS, seed.seed), [seed.seed]);
  const outlierAt = YEARS * 12 - 20;
  const adjusted = useMemo(
    () => adjustCalendar(data.values, data.easter, outlierAt, modelEaster, modelOutlier),
    [data, outlierAt, modelEaster, modelOutlier],
  );
  const classical = useMemo(
    () => classicalDecomposition(data.values, 12, 'multiplicativa'),
    [data],
  );
  const classicalAdjusted = data.values.map((v, t) => v / (classical.seasonal[t] ?? 1));
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${seed.seed}|${modelEaster}|${modelOutlier}`,
  });
  const n = data.values.length;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const easterMonths = data.easter.map((e, t) => (e ? t : -1)).filter((t) => t >= 0);
  const marchFactor = adjusted.factors[2] ?? 1;
  const aprilFactor = adjusted.factors[3] ?? 1;
  const tex =
    index === 1
      ? `\\hat{E} = ${modelEaster ? g(adjusted.easterFactor) : '1\\ (\\text{sin corregir})'},\\quad \\hat{A} = ${modelOutlier ? g(adjusted.outlierFactor) : '1\\ (\\text{sin tratar})'}`
      : index === 2
        ? `\\hat{S}_{\\text{mar}} = ${g(marchFactor)},\\quad \\hat{S}_{\\text{abr}} = ${g(aprilFactor)}`
        : index === 3
          ? 'y_t^{\\text{desest}} = \\dfrac{y_t}{\\hat{S}_t \\, \\hat{E}^{\\,P_t}}'
          : 'y_t = T_t \\times S_t \\times E^{P_t} \\times A_t \\times R_t';
  const description =
    `Ajuste estacional con${modelEaster ? '' : ' Semana Santa sin corregir y'}${modelOutlier ? ' atípico tratado' : ' atípico sin tratar'}. ` +
    `Factor de Semana Santa estimado ${modelEaster ? g(adjusted.easterFactor) : 'no estimado'}; ` +
    `factores de marzo ${g(marchFactor)} y abril ${g(aprilFactor)}.`;
  const show = (stage: number, values: readonly number[]) =>
    index >= stage ? values : values.map(() => Number.NaN);
  const yDomain = range([...data.values, ...classicalAdjusted]);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Etapa', value: STAGES[index] ?? '' },
        {
          label: 'Factor de Semana Santa (verdadero 1.080)',
          value: modelEaster ? g(adjusted.easterFactor) : 'no se estima',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Factor del atípico (verdadero 1.250)',
          value: modelOutlier ? g(adjusted.outlierFactor) : 'no se estima',
        },
        {
          label: 'Factor estacional de marzo',
          value: g(marchFactor),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Factor estacional de abril',
          value: g(aprilFactor),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Ventas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Mes con Semana Santa', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Desestacionalizada con regresores', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Desestacionalizada clásica', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Serie, Semana Santa y series desestacionalizadas',
        columns: ['mes', 'ventas', 'Semana Santa', 'con regresores', 'clásica'],
        rows: data.values.map((v, t) => [
          monthLabel(t),
          g(v, 1),
          data.easter[t] ? 'sí' : 'no',
          g(adjusted.adjusted[t] ?? 0, 1),
          g(classicalAdjusted[t] ?? 0, 1),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.stage}>{STAGES[index]}</p>
      <SeriesChart
        label={description}
        series={[
          { points: toPoints(data.values), color: DATA_COLORS.primary, width: 1.4 },
          {
            points: toPoints(show(3, classicalAdjusted)),
            color: DATA_COLORS.tertiary,
            width: 1.6,
            dashed: true,
          },
          {
            points: toPoints(show(3, adjusted.adjusted)),
            color: DATA_COLORS.secondary,
            width: 2.4,
          },
        ]}
        xDomain={[1, n]}
        yDomain={yDomain}
        xLabel={`mes desde enero de ${X13_FIRST_YEAR}`}
        yLabel="ventas (índice)"
      >
        {({ x, y }) => (
          <g>
            {index >= 1 &&
              easterMonths.map((t) => (
                <circle
                  key={t}
                  cx={x(t + 1)}
                  cy={y(data.values[t] ?? 0)}
                  r={4}
                  fill={DATA_COLORS.highlight}
                >
                  <title>{`Semana Santa en ${monthLabel(t)}`}</title>
                </circle>
              ))}
            {index >= 1 && (
              <circle
                cx={x(outlierAt + 1)}
                cy={y(data.values[outlierAt] ?? 0)}
                r={6}
                fill="none"
                stroke={DATA_COLORS.negative}
                strokeWidth={2}
              >
                <title>{`Valor atípico en ${monthLabel(outlierAt)}`}</title>
              </circle>
            )}
          </g>
        )}
      </SeriesChart>
      <p className={styles.caption}>
        Semana Santa cae en marzo o en abril según el año; si no se corrige, su efecto se reparte
        entre los factores de esos dos meses y la serie desestacionalizada salta en los años en que
        cambia de mes.
      </p>
    </VizFrame>
  );
}
