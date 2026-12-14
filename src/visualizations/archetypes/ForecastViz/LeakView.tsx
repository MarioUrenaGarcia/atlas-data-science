import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { ols } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const LENGTH = 200;
const TRAIN = 120;
const VALID = 160;
const STAGES = ['Serie y particiones', 'Error de validación', 'Error en el periodo nuevo'];

/**
 * Temporal leakage: a one-step regression on the previous value, optionally
 * with a centered five-period moving average as a regressor. In validation
 * the centered average is computed with the data, so it contains y_{t+1} and
 * y_{t+2}; in the new period it can only use the past, as in production, and
 * the apparent gain disappears.
 */
export function LeakView({
  title,
  leaky: leaky0,
  seed: seed0,
}: {
  title: string;
  leaky: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'toggle',
      key: 'centrado',
      label: 'Usar el promedio móvil centrado de 5 periodos como regresor',
      default: leaky0,
    },
  ];
  const parameters = useParameters(definitions);
  const leaky = Boolean(parameters.values.centrado);
  const seed = useSeed(seed0);
  const y = useMemo(() => {
    const random = new Random(seed.seed);
    const out: number[] = [];
    let v = 0;
    for (let t = 0; t < LENGTH; t += 1) {
      v = 0.6 * v + random.normal();
      out.push(v + 50);
    }
    return out;
  }, [seed.seed]);
  const centered = (t: number) =>
    t < 2 || t > LENGTH - 3 ? Number.NaN : y.slice(t - 2, t + 3).reduce((a, b) => a + b, 0) / 5;
  // In production only the past is available: the average of the last five values known at forecast time.
  const trailing = (t: number) =>
    t < 5 ? Number.NaN : y.slice(t - 5, t).reduce((a, b) => a + b, 0) / 5;
  const fit = useMemo(() => {
    const rows: number[][] = [];
    const target: number[] = [];
    for (let t = 5; t < TRAIN; t += 1) {
      const avg = y.slice(t - 2, t + 3).reduce((a, b) => a + b, 0) / 5;
      rows.push(leaky ? [1, y[t - 1] ?? 0, avg] : [1, y[t - 1] ?? 0]);
      target.push(y[t] ?? 0);
    }
    return ols(rows, target)?.coefficients ?? [0, 0, 0];
  }, [y, leaky]);
  const predict = (t: number, extra: number) =>
    (fit[0] ?? 0) + (fit[1] ?? 0) * (y[t - 1] ?? 0) + (leaky ? (fit[2] ?? 0) * extra : 0);
  const rmse = (from: number, to: number, production: boolean) => {
    let s = 0;
    let n = 0;
    for (let t = from; t < to; t += 1) {
      const extra = production ? trailing(t) : centered(t);
      if (!Number.isFinite(extra) && leaky) continue;
      s += ((y[t] ?? 0) - predict(t, extra)) ** 2;
      n += 1;
    }
    return Math.sqrt(s / Math.max(1, n));
  };
  const valid = rmse(TRAIN, VALID, false);
  const fresh = rmse(VALID, LENGTH, true);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${leaky}|${seed.seed}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const tex = leaky
    ? `\\bar{y}^{c}_t = \\tfrac{1}{5}(y_{t-2} + y_{t-1} + y_t + y_{t+1} + y_{t+2}):\\ \\text{RMSE}_{\\text{val}} = ${g(valid)},\\ \\text{RMSE}_{\\text{nuevo}} = ${g(fresh)}`
    : `\\hat{y}_t = ${g(fit[0] ?? 0)} + ${g(fit[1] ?? 0)}\\,y_{t-1}:\\ \\text{RMSE}_{\\text{val}} = ${g(valid)},\\ \\text{RMSE}_{\\text{nuevo}} = ${g(fresh)}`;
  const description = `${leaky ? 'Con el promedio móvil centrado como regresor' : 'Solo con el valor anterior'}: error cuadrático medio de ${g(valid)} en validación y de ${g(fresh)} en el periodo nuevo, donde el regresor solo puede usar el pasado.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'RMSE en validación',
          value: index >= 1 ? g(valid) : 'en el paso 2',
          color: DATA_COLORS.primary,
        },
        {
          label: 'RMSE en el periodo nuevo',
          value: index >= 2 ? g(fresh) : 'al terminar',
          color: DATA_COLORS.negative,
        },
        { label: 'Desviación del ruido verdadero', value: '1' },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Entrenamiento, validación y periodo nuevo',
          color: DATA_COLORS.muted,
          shape: 'dashed',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Errores',
        columns: ['periodo', 'RMSE'],
        rows: [
          ['validación', g(valid)],
          ['nuevo', g(fresh)],
        ],
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          { points: y.map((v, t) => ({ x: t + 1, y: v })), color: DATA_COLORS.text, width: 1.2 },
          {
            points: [
              { x: TRAIN, y: Math.min(...y) },
              { x: TRAIN, y: Math.max(...y) },
            ],
            color: DATA_COLORS.muted,
            width: 1.2,
            dashed: true,
          },
          {
            points: [
              { x: VALID, y: Math.min(...y) },
              { x: VALID, y: Math.max(...y) },
            ],
            color: DATA_COLORS.muted,
            width: 1.2,
            dashed: true,
          },
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[Math.min(...y) - 0.5, Math.max(...y) + 0.5]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.38}
      />
      <p className={styles.caption}>
        Entrenamiento hasta t = 120, validación hasta 160 y periodo nuevo hasta 200.
      </p>
    </VizFrame>
  );
}
