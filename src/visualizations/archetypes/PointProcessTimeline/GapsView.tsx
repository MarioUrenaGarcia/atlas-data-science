import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { countUpTo } from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LaneTimeline } from './LaneTimeline.tsx';
import styles from './PointProcessTimeline.module.css';
import { useRunClock } from './useRunClock.ts';

interface GapsViewProps {
  title: string;
  rate: number;
  wait: number;
  count: number;
  seed: number;
}

/** Expected arrivals per page of the time line. */
const ARRIVALS_PER_WINDOW = 10;
const BINS = 30;

/**
 * The stream is shown one window at a time; each completed gap between
 * consecutive arrivals is painted on the line and added to a histogram that
 * approaches the Exp(lambda) density. With a waiting time s > 0 a second
 * histogram keeps only the gaps longer than s and shows their excess over s,
 * which has the same exponential law: the loss of memory.
 */
export function GapsView({ title, rate, wait, count, seed: initialSeed }: GapsViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'tasa',
          label: 'Tasa de llegadas',
          symbol: 'λ',
          min: 0.2,
          max: 5,
          step: 0.1,
          digits: 1,
          default: rate,
        },
        {
          type: 'number',
          key: 'espera',
          label: 'Tiempo ya esperado',
          symbol: 's',
          min: 0,
          max: 5,
          step: 0.1,
          digits: 1,
          default: wait,
        },
      ]),
    [rate, wait],
  );
  const parameters = useParameters(definitions);
  const lambda = parameters.values.tasa;
  const s = parameters.values.espera;
  const seed = useSeed(initialSeed);
  const arrivals = useMemo(() => {
    const random = new Random(seed.seed);
    const times: number[] = [];
    let t = 0;
    for (let i = 0; i < count; i += 1) {
      t += random.exponential(lambda);
      times.push(t);
    }
    return times;
  }, [lambda, count, seed.seed]);
  const total = arrivals.at(-1) ?? 1;
  const window = ARRIVALS_PER_WINDOW / lambda;
  const windows = Math.max(1, Math.ceil(total / window));
  const clock = useRunClock({
    key: `${lambda}|${count}|${seed.seed}`,
    runs: windows,
    horizon: window,
    secondsPerRun: 8,
    fastSecondsPerRun: 0.25,
  });
  const start = clock.current * window;
  const now = Math.min(total, start + clock.t);
  const done = countUpTo(arrivals, now);
  const gaps = useMemo(
    () => arrivals.slice(0, done).map((t, i) => t - (i === 0 ? 0 : (arrivals[i - 1] ?? 0))),
    [arrivals, done],
  );
  const lastGap = gaps.at(-1) ?? 0;
  const mean = gaps.length > 0 ? gaps.reduce((t, v) => t + v, 0) / gaps.length : 0;
  const longer = gaps.filter((gap) => gap > s);
  const excess = longer.map((gap) => gap - s);
  const excessMean = excess.length > 0 ? excess.reduce((t, v) => t + v, 0) / excess.length : 0;
  const hi = 5 / lambda;
  const width = hi / BINS;
  const density = useMemo(() => binValues(gaps, { start: 0, width, count: BINS }), [gaps, width]);
  const excessDensity = useMemo(
    () =>
      binValues(
        gaps.filter((gap) => gap > s).map((gap) => gap - s),
        { start: 0, width, count: BINS },
      ),
    [gaps, s, width],
  );
  const curves = useMemo(
    () => [
      {
        f: (x: number) => (x < 0 ? 0 : lambda * Math.exp(-lambda * x)),
        color: DATA_COLORS.tertiary,
      },
    ],
    [lambda],
  );
  const header =
    done === 0
      ? `X_1 = T_1 \\sim \\operatorname{Exp}(\\lambda = ${formatNumber(lambda, 1)}), \\qquad \\mathbb{E}[X] = \\frac{1}{\\lambda} = ${formatNumber(1 / lambda, 3)}`
      : `X_{${done}} = T_{${done}} - T_{${done - 1}} = ${formatNumber(lastGap, 3)}, \\qquad \\bar{X} = ${formatNumber(mean, 3)} \\to \\frac{1}{\\lambda} = ${formatNumber(1 / lambda, 3)}`;
  const previousArrival = done > 0 ? (arrivals[done - 1] ?? 0) : 0;
  const description =
    `Llegadas de Poisson con tasa ${formatNumber(lambda, 1)}. ${done} tiempos entre llegadas completos, media ${formatNumber(mean, 3)} ` +
    `frente a 1/λ = ${formatNumber(1 / lambda, 3)}.` +
    (s > 0
      ? ` De ellos ${longer.length} superan s = ${formatNumber(s, 1)}; su exceso sobre s tiene media ${formatNumber(excessMean, 3)}.`
      : '');
  const gapColors = arrivals.map((_, i) => seriesColor(i % 2 === 0 ? 0 : 2));

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tiempos completos', value: String(done) },
        { label: 'Último tiempo entre llegadas', value: formatNumber(lastGap, 3) },
        { label: 'Media simulada', value: formatNumber(mean, 3), color: DATA_COLORS.secondary },
        { label: '1/λ', value: formatNumber(1 / lambda, 3) },
        ...(s > 0
          ? [
              {
                label: 'Fracción mayor que s',
                value: formatNumber(gaps.length > 0 ? longer.length / gaps.length : 0, 3),
              },
              { label: 'e^(-λs)', value: formatNumber(Math.exp(-lambda * s), 3) },
              { label: 'Media del exceso sobre s', value: formatNumber(excessMean, 3) },
            ]
          : []),
      ]}
      legend={[
        { label: 'Tiempo entre llegadas', color: seriesColor(0) },
        { label: 'Espera en curso', color: DATA_COLORS.highlight },
        { label: 'Histograma simulado', color: DATA_COLORS.secondary },
        { label: 'Densidad λe^(-λx)', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <LaneTimeline
        lanes={[{ label: 'llegadas', times: arrivals, color: DATA_COLORS.text }]}
        t={now}
        domain={[start, start + window]}
        fall={window / 40}
        laneHeight={72}
        label={`Ventana de tiempo de ${formatNumber(start, 1)} a ${formatNumber(start + window, 1)} con los tiempos entre llegadas sombreados.`}
        under={({ x, laneY }) => {
          const y = laneY(0);
          return (
            <g aria-hidden="true">
              {arrivals.map((time, i) => {
                const begin = i === 0 ? 0 : (arrivals[i - 1] ?? 0);
                if (time > now || time < start || begin > start + window) return null;
                return (
                  <rect
                    key={i}
                    x={x(Math.max(begin, start))}
                    y={y - 10}
                    width={Math.max(0, x(time) - x(Math.max(begin, start)))}
                    height={20}
                    fill={gapColors[i]}
                    fillOpacity={0.22}
                  />
                );
              })}
              <rect
                x={x(Math.max(previousArrival, start))}
                y={y - 10}
                width={Math.max(0, x(now) - x(Math.max(previousArrival, start)))}
                height={20}
                fill={DATA_COLORS.highlight}
                fillOpacity={0.35}
              />
              {s > 0 && now - previousArrival > s && previousArrival + s >= start && (
                <line
                  x1={x(previousArrival + s)}
                  x2={x(previousArrival + s)}
                  y1={y - 16}
                  y2={y + 16}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2}
                />
              )}
            </g>
          );
        }}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Tiempos entre llegadas X</p>
          <DensityHistogram
            start={0}
            width={width}
            densities={density}
            curves={curves}
            domain={[0, hi]}
            minTop={lambda}
            aspect={0.6}
            axisLabel="x"
            label={`Histograma de ${done} tiempos entre llegadas con la densidad exponencial de tasa ${formatNumber(lambda, 1)}.`}
          />
        </div>
        {s > 0 && (
          <div>
            <p className={styles.panelTitle}>Exceso X - s de las esperas mayores que s</p>
            <DensityHistogram
              start={0}
              width={width}
              densities={excessDensity}
              curves={curves}
              domain={[0, hi]}
              minTop={lambda}
              aspect={0.6}
              axisLabel="x - s"
              label={`Histograma del exceso sobre s de ${longer.length} esperas mayores que s, con la misma densidad exponencial.`}
            />
          </div>
        )}
      </div>
    </VizFrame>
  );
}
