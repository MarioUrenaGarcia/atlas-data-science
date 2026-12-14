import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { rollingOrigin, simpleExponentialSmoothing } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const LENGTH = 60;
const ALPHA = 0.3;

/**
 * Time series cross-validation with a rolling origin: one row per fold, the
 * training months in blue and the forecast months in orange, moving the
 * origin forward one month at a time. Each step adds a fold and the panel
 * below accumulates the mean absolute error of simple exponential smoothing
 * by horizon.
 */
export function RollingOriginView({
  title,
  initial: initial0,
  horizon: horizon0,
  fixed: fixed0,
  seed: seed0,
}: {
  title: string;
  initial: number;
  horizon: number;
  fixed: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'inicio',
      label: 'Primer origen',
      min: 12,
      max: 48,
      step: 1,
      default: initial0,
      symbol: 'T₁',
      unit: 'meses',
    },
    {
      type: 'number',
      key: 'h',
      label: 'Horizonte',
      min: 1,
      max: 6,
      step: 1,
      default: horizon0,
      symbol: 'H',
      unit: 'meses',
    },
    {
      type: 'toggle',
      key: 'fija',
      label: 'Ventana de entrenamiento fija de 24 meses',
      default: fixed0,
    },
  ];
  const parameters = useParameters(definitions);
  const initial = Number(parameters.values.inicio);
  const horizon = Number(parameters.values.h);
  const fixed = Boolean(parameters.values.fija);
  const seed = useSeed(seed0);
  const y = useMemo(() => {
    const random = new Random(seed.seed);
    const out: number[] = [];
    let level = 100;
    for (let t = 0; t < LENGTH; t += 1) {
      level += 2 * random.normal();
      out.push(level + 3 * random.normal());
    }
    return out;
  }, [seed.seed]);
  const folds = rollingOrigin(LENGTH, initial, horizon, 1, fixed ? 24 : undefined);
  const errorsByFold = folds.map((f) => {
    const train = y.slice(f.trainStart, f.trainEnd);
    const level = simpleExponentialSmoothing(train, ALPHA).level;
    const last = level[level.length - 1] ?? 0;
    return f.test.map((t) => Math.abs((y[t] ?? 0) - last));
  });
  const { index, playback } = useStepTimeline({
    count: folds.length,
    labels: ['Serie', ...folds.map((f, k) => `Partición ${k + 1}: origen en el mes ${f.trainEnd}`)],
    rate: 4,
    resetKey: `${initial}|${horizon}|${fixed}|${seed.seed}`,
  });
  const done = errorsByFold.slice(0, index);
  const maeByH = Array.from({ length: horizon }, (_, h) =>
    done.length ? done.reduce((a, e) => a + (e[h] ?? 0), 0) / done.length : Number.NaN,
  );
  const g = (v: number, d = 2) => formatNumber(v, d);
  const last = folds[folds.length - 1];
  const tex = `K = ${LENGTH} - ${horizon} - ${initial} + 1 = ${folds.length},\\quad \\text{orígenes del mes } ${initial} \\text{ al } ${last?.trainEnd ?? initial}`;
  const description =
    `Serie de ${LENGTH} meses con primer origen en el mes ${initial}, horizonte de ${horizon} y avance de un mes: ${folds.length} particiones, con orígenes del mes ${initial} al ${last?.trainEnd ?? initial}. ` +
    `Ventana ${fixed ? 'fija de 24 meses' : 'creciente'}. Error absoluto medio del suavizamiento exponencial: ${maeByH.map((v, h) => `${g(v)} a ${h + 1} paso${h ? 's' : ''}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Particiones', value: String(folds.length) },
        { label: 'Particiones evaluadas', value: `${index} de ${folds.length}` },
        {
          label: 'Error medio a 1 paso',
          value: index ? g(maeByH[0] ?? 0) : 'pendiente',
          color: DATA_COLORS.primary,
        },
        {
          label: `Error medio a ${horizon} pasos`,
          value: index ? g(maeByH[horizon - 1] ?? 0) : 'pendiente',
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Entrenamiento', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Meses pronosticados', color: DATA_COLORS.secondary, shape: 'square' },
        {
          label: 'Error absoluto medio por horizonte',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Particiones',
        columns: ['partición', 'entrenamiento', 'pronóstico'],
        rows: folds.map((f, k) => [
          k + 1,
          `${f.trainStart + 1} a ${f.trainEnd}`,
          `${(f.test[0] ?? 0) + 1} a ${(f.test[f.test.length - 1] ?? 0) + 1}`,
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <ChartSvg
        label="Particiones de la validación con origen deslizante"
        aspect={0.5}
        minHeight={200}
        maxHeight={380}
        margins={{ left: 12, right: 12, top: 8, bottom: 8 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const cw = width / LENGTH;
          const rh = height / Math.max(1, folds.length);
          return (
            <>
              {folds.slice(0, index).map((f, k) => (
                <g key={k}>
                  <rect
                    x={left + f.trainStart * cw}
                    y={top + k * rh}
                    width={(f.trainEnd - f.trainStart) * cw}
                    height={Math.max(1, rh - 1)}
                    fill={DATA_COLORS.primary}
                    opacity={0.75}
                  />
                  <rect
                    x={left + f.trainEnd * cw}
                    y={top + k * rh}
                    width={horizon * cw}
                    height={Math.max(1, rh - 1)}
                    fill={DATA_COLORS.secondary}
                  />
                </g>
              ))}
            </>
          );
        }}
      </ChartSvg>
      <p className={styles.panelTitle}>Error absoluto medio por horizonte</p>
      <SeriesChart
        label="Error absoluto medio por horizonte"
        series={
          index
            ? [
                {
                  points: maeByH.map((v, h) => ({ x: h + 1, y: v })),
                  color: DATA_COLORS.highlight,
                  width: 2.4,
                },
              ]
            : []
        }
        xDomain={[1, Math.max(2, horizon)]}
        yDomain={[0, Math.max(1, ...errorsByFold.flat()) * 0.8]}
        xLabel="horizonte (meses)"
        yLabel="MAE"
        aspect={0.26}
        minHeight={140}
      />
    </VizFrame>
  );
}
