import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  countUpTo,
  interArrivalTimes,
  poissonArrivalTimes,
} from '../../../lib/stochastic/arrivals.ts';
import { Button } from '../../../components/ui/Button.tsx';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { ArrivalScene } from './ArrivalScene.tsx';
import styles from './ArrivalStory.module.css';
import { ArrivalTimeline } from './ArrivalTimeline.tsx';
import type { ArrivalStoryConfig } from './schema.ts';

const DEFAULT_ARRIVALS = 300;
/** Simulated time per step, in mean gaps: at 1x one mean gap passes every second. */
const STEP_IN_GAPS = 0.05;
const STEPS_PER_SECOND = 20;
/** Walk from the corner to the door, in mean gaps. */
const WALK_IN_GAPS = 1.2;
/** Visible stretch of the timeline, in mean gaps. */
const SPAN_IN_GAPS = 12;
/** The histogram covers waits up to this many mean gaps. */
const HISTOGRAM_REACH = 5;

/**
 * Customers who reach a shop at random: an illustrated street, a scrolling
 * timeline with the wait between consecutive arrivals and a histogram of
 * those waits that fills in under the exponential density. The whole state
 * is a function of the simulated time and the seed, so every frame can be
 * reproduced.
 */
export default function ArrivalStory({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ArrivalStoryConfig;
  const unit = config.unidad ?? 'min';
  const place = config.lugar ?? 'Tienda';
  const subject = config.sujeto ?? 'Cliente';
  const total = config.llegadas ?? DEFAULT_ARRIVALS;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'tasa',
        label: `Tasa de llegadas por ${unit}`,
        symbol: 'λ',
        min: 0.1,
        max: 10,
        step: 0.1,
        default: config.tasa,
        digits: 1,
      },
    ],
    [config.tasa, unit],
  );
  const parameters = useParameters(definitions);
  const rate = Number(parameters.values.tasa);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const times = useMemo(
    () => poissonArrivalTimes(new Random(seed.seed), rate, total),
    [seed.seed, rate, total],
  );
  const gaps = useMemo(() => interArrivalTimes(times), [times]);
  const mean = 1 / rate;
  const end = times[times.length - 1] ?? 0;

  // Time restarts whenever the process changes, so the scene always starts empty.
  const processKey = `${seed.seed}|${rate}|${total}`;
  const [clock, setClock] = useState({ key: processKey, now: 0 });
  const now = clock.key === processKey ? clock.now : 0;
  const advance = (steps: number) =>
    setClock({ key: processKey, now: Math.min(end, now + steps * STEP_IN_GAPS * mean) });
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setClock({ key: processKey, now: 0 }),
    rate: STEPS_PER_SECOND,
    done: now >= end,
  });

  const arrived = countUpTo(times, now);
  const observed = gaps.slice(0, arrived);
  const lastGap = arrived > 0 ? (gaps[arrived - 1] ?? Number.NaN) : Number.NaN;
  const lastTime = arrived > 0 ? (times[arrived - 1] ?? 0) : Number.NaN;
  const previousTime = arrived > 1 ? (times[arrived - 2] ?? 0) : 0;
  const observedMean =
    observed.length > 0 ? observed.reduce((s, g) => s + g, 0) / observed.length : Number.NaN;
  const beyondMean =
    observed.length > 0 ? observed.filter((g) => g > mean).length / observed.length : Number.NaN;
  const bins = useMemo(() => makeBins(0, HISTOGRAM_REACH * mean, null), [mean]);
  const densities = useMemo(() => binValues(observed, bins), [observed, bins]);

  const header = Number.isFinite(lastGap)
    ? `T_{${arrived}} = t_{${arrived}} - t_{${arrived - 1}} = ${formatNumber(lastTime, 2)} - ${formatNumber(previousTime, 2)} = ${formatNumber(lastGap, 2)}\\ \\text{${unit}},\\qquad f(${formatNumber(lastGap, 2)}) = ${formatNumber(rate, 2)}\\, e^{-${formatNumber(rate, 2)} \\times ${formatNumber(lastGap, 2)}} = ${formatNumber(rate * Math.exp(-rate * lastGap), 3)}`
    : `f(t) = \\lambda e^{-\\lambda t} = ${formatNumber(rate, 2)}\\, e^{-${formatNumber(rate, 2)}\\, t}`;

  const description =
    `${place}: llegan en promedio ${formatNumber(rate, 2)} por ${unit}, una cada ${formatNumber(mean, 2)} ${unit}. ` +
    `En t = ${formatNumber(now, 1)} ${unit} han llegado ${arrived}. ` +
    (Number.isFinite(lastGap)
      ? `La última espera midió ${formatNumber(lastGap, 2)} ${unit}; el promedio de las esperas es ${formatNumber(observedMean, 2)} contra ${formatNumber(mean, 2)} de la teoría, ` +
        `y una fracción ${formatNumber(beyondMean, 3)} de las esperas supera la media, contra e⁻¹ = 0.368.`
      : 'Todavía no llega nadie.');

  const recent = Array.from({ length: Math.min(arrived, 10) }, (_, k) => arrived - 1 - k);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: `Tiempo transcurrido (${unit})`, value: formatNumber(now, 1) },
        { label: 'Llegadas N(t)', value: String(arrived), color: DATA_COLORS.primary },
        { label: 'Esperado λt', value: formatNumber(rate * now, 1) },
        {
          label: `Última espera (${unit})`,
          value: formatNumber(lastGap, 2),
          color: DATA_COLORS.highlight,
        },
        { label: 'Promedio de las esperas', value: formatNumber(observedMean, 3) },
        { label: 'Media teórica 1/λ', value: formatNumber(mean, 3) },
        { label: 'Fracción de esperas mayores que 1/λ', value: formatNumber(beyondMean, 3) },
        { label: 'Teoría e⁻¹', value: formatNumber(Math.exp(-1), 3) },
      ]}
      legend={[
        { label: 'En camino y llegadas', color: DATA_COLORS.primary },
        { label: 'Última llegada y su espera', color: DATA_COLORS.highlight },
        { label: 'Histograma de las esperas', color: DATA_COLORS.secondary },
        { label: 'Densidad exponencial λe^(-λt)', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Últimas llegadas y esperas',
        columns: ['llegada', `tiempo de llegada (${unit})`, `espera desde la anterior (${unit})`],
        rows: recent.map((index) => [
          index + 1,
          Number((times[index] ?? 0).toFixed(3)),
          Number((gaps[index] ?? 0).toFixed(3)),
        ]),
      }}
    >
      {config.casos && config.casos.length > 0 && (
        <div className={styles.cases} role="group" aria-label="Casos con contexto">
          {config.casos.map((preset) => (
            <Button
              key={preset.nombre}
              size="small"
              variant="secondary"
              pressed={rate === preset.tasa}
              onClick={() => parameters.set('tasa', preset.tasa)}
              title={preset.descripcion}
            >
              {preset.nombre}
            </Button>
          ))}
        </div>
      )}
      <FormulaLine tex={header} />
      <ArrivalScene
        times={times}
        arrived={arrived}
        now={now}
        walk={WALK_IN_GAPS * mean}
        unit={unit}
        place={place}
        subject={subject}
        label={description}
      />
      <p className={styles.caption}>
        Cada marca es una llegada; el corchete mide la espera desde la anterior.
      </p>
      <ArrivalTimeline
        times={times}
        arrived={arrived}
        now={now}
        span={SPAN_IN_GAPS * mean}
        unit={unit}
        label={`Línea de tiempo con ${arrived} llegadas`}
      />
      <p className={styles.caption}>
        Esperas observadas ({observed.length}). Eje vertical: densidad, frecuencia entre total y
        ancho de barra, para que el área valga 1 y se compare con λe<sup>-λt</sup>.
      </p>
      <DensityHistogram
        start={bins.start}
        width={bins.width}
        densities={densities}
        curves={[
          { f: (t) => (t < 0 ? 0 : rate * Math.exp(-rate * t)), color: DATA_COLORS.tertiary },
        ]}
        domain={[0, HISTOGRAM_REACH * mean]}
        label={`Histograma de ${observed.length} esperas con la densidad exponencial de tasa ${formatNumber(rate, 2)}`}
        axisLabel={`espera entre llegadas (${unit})`}
      />
    </VizFrame>
  );
}
