import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { poisson } from '../../../lib/distributions/discrete.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { countUpTo, poissonArrivals } from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CountHistogram } from '../../shared/CountHistogram.tsx';
import { LaneTimeline, type Lane } from './LaneTimeline.tsx';
import styles from './PointProcessTimeline.module.css';
import { useRunClock } from './useRunClock.ts';

interface MergeSplitViewProps {
  title: string;
  operation: 'combinar' | 'separar';
  rates: readonly number[];
  rate: number;
  probabilities: readonly number[];
  horizon: number;
  runs: number;
  seed: number;
}

interface Labeled {
  time: number;
  label: number;
}

/** Stream colors; index 0 is reserved for the merged or original stream. */
const STREAM_COLORS = [seriesColor(0), seriesColor(2), seriesColor(3)];

function pearson(xs: readonly number[], ys: readonly number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  const mx = xs.reduce((t, v) => t + v, 0) / n;
  const my = ys.reduce((t, v) => t + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = (xs[i] ?? 0) - mx;
    const dy = (ys[i] ?? 0) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
}

/**
 * Superposition: independent Poisson streams merge into one stream whose
 * rate is the sum. Thinning: each arrival of one stream is sent to class i
 * with probability p_i, which yields independent Poisson streams with rates
 * lambda p_i; the scatter of the class counts over many runs shows no correlation.
 */
export function MergeSplitView({
  title,
  operation,
  rates,
  rate,
  probabilities,
  horizon,
  runs,
  seed: initialSeed,
}: MergeSplitViewProps) {
  const seed = useSeed(initialSeed);
  const merge = operation === 'combinar';
  const classes = merge ? rates.length : probabilities.length;
  const totalRate = merge ? rates.reduce((t, v) => t + v, 0) : rate;
  const classRates = merge ? rates : probabilities.map((p) => rate * p);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () => {
      if (merge) {
        const streams = rates.map((r) => poissonArrivals(r, horizon, random));
        const merged: Labeled[] = streams
          .flatMap((times, label) => times.map((time) => ({ time, label })))
          .sort((a, b) => a.time - b.time);
        return { streams, merged };
      }
      const merged: Labeled[] = poissonArrivals(rate, horizon, random).map((time) => ({
        time,
        label: random.categorical(probabilities),
      }));
      const streams = probabilities.map((_, label) =>
        merged.filter((item) => item.label === label).map((item) => item.time),
      );
      return { streams, merged };
    });
  }, [merge, rates, rate, probabilities, horizon, runs, seed.seed]);
  const clock = useRunClock({
    key: `${operation}|${rates.join()}|${rate}|${probabilities.join()}|${horizon}|${runs}|${seed.seed}`,
    runs,
    horizon,
    secondsPerRun: 8,
  });
  const current = data[clock.current] ?? { streams: [], merged: [] };
  const counts = current.streams.map((times) => countUpTo(times, clock.t));
  const mergedCount = counts.reduce((t, v) => t + v, 0);
  const completed = data.slice(0, clock.completed);
  const finalsMerged = completed.map((run) => run.merged.length);
  const finalsByClass = Array.from({ length: classes }, (_, i) =>
    completed.map((run) => run.streams[i]?.length ?? 0),
  );
  const mergedTimes = current.merged.map((item) => item.time);
  const mergedColors = current.merged.map((item) => STREAM_COLORS[item.label] ?? DATA_COLORS.text);
  const streamLanes: Lane[] = current.streams.map((times, i) => ({
    label: merge
      ? `corriente ${i + 1}, λ${i + 1} = ${formatNumber(rates[i] ?? 0, 1)}`
      : `clase ${i + 1}, λp${i + 1} = ${formatNumber(classRates[i] ?? 0, 2)}`,
    times,
    color: STREAM_COLORS[i] ?? DATA_COLORS.text,
  }));
  const combinedLane: Lane = {
    label: merge
      ? `superposición, λ = ${formatNumber(totalRate, 1)}`
      : `corriente original, λ = ${formatNumber(rate, 1)}`,
    times: mergedTimes,
    color: DATA_COLORS.text,
    colors: mergedColors,
  };
  const lanes = merge ? [...streamLanes, combinedLane] : [combinedLane, ...streamLanes];
  const terms = counts.map((c) => String(c)).join(' + ');
  const header = merge
    ? `N(${formatNumber(clock.t, 2)}) = ${counts.map((_, i) => `N_${i + 1}`).join(' + ')} = ${terms} = ${mergedCount}, \\qquad \\lambda = ${rates.map((r) => formatNumber(r, 1)).join(' + ')} = ${formatNumber(totalRate, 1)}`
    : `${counts.map((c, i) => `N_${i + 1}(${formatNumber(clock.t, 2)}) = ${c}`).join(',\\ ')} \\qquad ${classRates.map((r, i) => `\\lambda p_${i + 1} = ${formatNumber(r, 2)}`).join(',\\ ')}`;
  const share = (i: number) => {
    const total = completed.reduce((t, run) => t + run.merged.length, 0);
    const mine = completed.reduce((t, run) => t + (run.streams[i]?.length ?? 0), 0);
    return total > 0 ? mine / total : 0;
  };
  const meanOf = (values: readonly number[]) =>
    values.length > 0 ? values.reduce((t, v) => t + v, 0) / values.length : 0;
  const correlation = pearson(finalsByClass[0] ?? [], finalsByClass[1] ?? []);
  const law = poisson(totalRate * horizon);
  const mean = totalRate * horizon;
  const kMax = Math.max(8, Math.ceil(mean + 4 * Math.sqrt(mean) + 2));
  const description = merge
    ? `Superposición de ${classes} procesos de Poisson con tasas ${rates.map((r) => formatNumber(r, 1)).join(', ')}. ` +
      `En la corrida ${clock.current + 1}, ${mergedCount} llegadas combinadas hasta t = ${formatNumber(clock.t, 2)}. ` +
      `En ${clock.completed} corridas, la media de N(T) es ${formatNumber(meanOf(finalsMerged), 2)} frente a ${formatNumber(mean, 2)}.`
    : `Descomposición de un proceso de Poisson con tasa ${formatNumber(rate, 1)} en ${classes} clases con probabilidades ${probabilities.map((p) => formatNumber(p, 2)).join(', ')}. ` +
      `Correlación entre los conteos de las clases 1 y 2 en ${clock.completed} corridas: ${formatNumber(correlation, 3)}.`;
  const classMax = Math.max(
    6,
    ...classRates.map((r) => Math.ceil(r * horizon + 4 * Math.sqrt(r * horizon) + 2)),
  );

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      readouts={[
        { label: 'Corrida', value: `${clock.current + 1} de ${runs}` },
        ...counts.map((c, i) => ({
          label: merge ? `N${i + 1}(t)` : `Clase ${i + 1}: N${i + 1}(t)`,
          value: String(c),
          color: STREAM_COLORS[i],
        })),
        ...(merge
          ? [
              { label: 'N(t) combinado', value: String(mergedCount) },
              { label: 'Media simulada de N(T)', value: formatNumber(meanOf(finalsMerged), 2) },
              { label: '(λ1 + ... ) T', value: formatNumber(mean, 2) },
              ...rates.map((r, i) => ({
                label: `Fracción de la corriente ${i + 1} (exacta ${formatNumber(r / totalRate, 3)})`,
                value: formatNumber(share(i), 3),
              })),
            ]
          : [
              ...classRates.map((r, i) => ({
                label: `Media de N${i + 1}(T) (exacta ${formatNumber(r * horizon, 2)})`,
                value: formatNumber(meanOf(finalsByClass[i] ?? []), 2),
              })),
              { label: 'Correlación de N1(T) y N2(T)', value: formatNumber(correlation, 3) },
            ]),
      ]}
      legend={[
        ...Array.from({ length: classes }, (_, i) => ({
          label: merge ? `Corriente ${i + 1}` : `Clase ${i + 1}`,
          color: STREAM_COLORS[i] ?? DATA_COLORS.text,
          shape: 'circle' as const,
        })),
        ...(merge
          ? [
              { label: 'Frecuencia simulada de N(T)', color: DATA_COLORS.secondary },
              {
                label: 'Poisson((λ1 + ...) T) exacta',
                color: DATA_COLORS.tertiary,
                shape: 'circle' as const,
              },
            ]
          : [
              {
                label: 'Una corrida: (N1(T), N2(T))',
                color: DATA_COLORS.primary,
                shape: 'circle' as const,
              },
            ]),
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <LaneTimeline
        lanes={lanes}
        t={clock.t}
        domain={[0, horizon]}
        fall={horizon / 30}
        laneHeight={58}
        label={
          merge
            ? `Corrientes independientes y su superposición; cada marca de la corriente combinada conserva el color de su origen.`
            : `Corriente original con cada llegada coloreada por su clase, y las corrientes de cada clase.`
        }
      />
      <div className={styles.pair}>
        {merge ? (
          <div>
            <p className={styles.panelTitle}>N(T) combinado en {clock.completed} corridas</p>
            <CountHistogram
              values={finalsMerged}
              pmf={law.pmf}
              kMax={kMax}
              axisLabel="N(T)"
              label={`Histograma del conteo combinado frente a la masa Poisson con media ${formatNumber(mean, 2)}.`}
            />
          </div>
        ) : (
          <div>
            <p className={styles.panelTitle}>
              Conteos de las clases 1 y 2 en {clock.completed} corridas
            </p>
            <ChartSvg
              aspect={0.62}
              minHeight={220}
              maxHeight={320}
              label={`Diagrama de dispersión de los conteos finales de las clases 1 y 2; correlación ${formatNumber(correlation, 3)}.`}
            >
              {(box) => {
                const x = scaleLinear()
                  .domain([0, classMax])
                  .range([box.inner.left, box.inner.left + box.inner.width]);
                const y = scaleLinear()
                  .domain([0, classMax])
                  .range([box.inner.top + box.inner.height, box.inner.top]);
                const a = finalsByClass[0] ?? [];
                const b = finalsByClass[1] ?? [];
                return (
                  <>
                    <Axis
                      scale={y}
                      orientation="left"
                      position={box.inner.left}
                      gridLength={box.inner.width}
                      ticks={5}
                      label="N2(T)"
                    />
                    <Axis
                      scale={x}
                      orientation="bottom"
                      position={box.inner.top + box.inner.height}
                      ticks={6}
                      label="N1(T)"
                    />
                    <g aria-hidden="true">
                      {a.map((value, i) => (
                        <circle
                          key={i}
                          cx={x(value + ((i * 0.37) % 0.5) - 0.25)}
                          cy={y((b[i] ?? 0) + ((i * 0.61) % 0.5) - 0.25)}
                          r={3}
                          fill={DATA_COLORS.primary}
                          fillOpacity={0.45}
                        />
                      ))}
                      <circle
                        cx={x(classRates[0] ? classRates[0] * horizon : 0)}
                        cy={y(classRates[1] ? classRates[1] * horizon : 0)}
                        r={6}
                        fill="none"
                        stroke={DATA_COLORS.highlight}
                        strokeWidth={2}
                      />
                    </g>
                  </>
                );
              }}
            </ChartSvg>
          </div>
        )}
        {!merge && (
          <div>
            <p className={styles.panelTitle}>N1(T) en {clock.completed} corridas</p>
            <CountHistogram
              values={finalsByClass[0] ?? []}
              pmf={poisson((classRates[0] ?? 0) * horizon).pmf}
              kMax={classMax}
              axisLabel="N1(T)"
              label={`Histograma del conteo de la clase 1 frente a la masa Poisson con media ${formatNumber((classRates[0] ?? 0) * horizon, 2)}.`}
            />
          </div>
        )}
      </div>
      <p className={styles.caption}>
        {merge
          ? 'Cada llegada combinada pertenece a la corriente i con probabilidad λi / λ, sin importar las llegadas anteriores.'
          : 'El círculo vacío marca las medias λp1T y λp2T. La nube sin inclinación refleja que los conteos de las clases son independientes.'}
      </p>
    </VizFrame>
  );
}
