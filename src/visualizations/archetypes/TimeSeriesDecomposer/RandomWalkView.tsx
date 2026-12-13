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
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { mean, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const PATHS = 200;
const DRAWN = 40;
const START = 100;
const DAYS_PER_SECOND = 8;

/**
 * Many random walks from the same starting price. The step slider is the
 * day: the fan of paths widens like the square root of time and the
 * histogram of the values on that day shows the spread growing.
 */
export function RandomWalkView({
  title,
  drift: drift0,
  horizon,
  signSteps,
  seed: seed0,
}: {
  title: string;
  drift: number;
  horizon: number;
  signSteps: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'deriva',
      label: 'Deriva por día',
      min: -0.5,
      max: 0.5,
      step: 0.05,
      default: drift0,
      symbol: 'δ',
      unit: 'pesos',
      digits: 2,
    },
    {
      type: 'select',
      key: 'paso',
      label: 'Cambio diario',
      options: [
        { value: 'signo', label: 'Sube o baja 1 peso' },
        { value: 'normal', label: 'Normal con desviación 1' },
      ],
      default: signSteps ? 'signo' : 'normal',
    },
  ];
  const parameters = useParameters(definitions);
  const drift = Number(parameters.values.deriva);
  const sign = parameters.values.paso === 'signo';
  const seed = useSeed(seed0);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: PATHS }, () => {
      let y = START;
      const path = [START];
      for (let t = 1; t <= horizon; t += 1) {
        y += drift + (sign ? (random.bernoulli(0.5) ? 1 : -1) : random.normal(0, 1));
        path.push(y);
      }
      return path;
    });
  }, [seed.seed, drift, sign, horizon]);
  const { index: day, playback } = useStepTimeline({
    count: horizon,
    rate: DAYS_PER_SECOND,
    resetKey: `${seed.seed}|${drift}|${sign}|${horizon}`,
  });
  const today = paths.map((p) => p[day] ?? START);
  const m = mean(today);
  const variance = today.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, PATHS - 1);
  const spreadAll = Math.max(3, Math.sqrt(horizon) * 3.2);
  const lo = START + Math.min(0, drift * horizon) - spreadAll;
  const hi = START + Math.max(0, drift * horizon) + spreadAll;
  const width = Math.max(1, (hi - lo) / 28);
  const bins = Math.ceil((hi - lo) / width);
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of today) {
    const b = Math.floor((v - lo) / width);
    if (b >= 0 && b < bins) counts[b] = (counts[b] ?? 0) + 1;
  }
  const densities = counts.map((c) => c / (PATHS * width));
  const g = (v: number) => formatNumber(v, 2);
  const tex = `\\mathbb{E}[y_{${day}}] = ${START} + ${g(drift)} \\times ${day} = ${g(START + drift * day)},\\quad \\operatorname{Var}(y_{${day}}) = ${day}\\,\\sigma^2 = ${day}`;
  const description =
    `${PATHS} caminatas aleatorias desde ${START} pesos, día ${day} de ${horizon}. ` +
    `Media observada ${g(m)}, varianza observada ${g(variance)} frente a ${day} teórica.`;
  const sdTheory = Math.sqrt(day);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Día', value: `${day} de ${horizon}` },
        { label: 'Media entre trayectorias', value: g(m), color: DATA_COLORS.highlight },
        { label: 'Media teórica', value: g(START + drift * day) },
        { label: 'Varianza entre trayectorias', value: g(variance), color: DATA_COLORS.primary },
        { label: 'Varianza teórica t σ²', value: g(day) },
        { label: 'Desviación teórica √t σ', value: g(sdTheory) },
      ]}
      legend={[
        {
          label: `${DRAWN} de las ${PATHS} trayectorias`,
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Media ± 2 √t σ', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Normal teórica', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: `Valores de las primeras trayectorias el día ${day}`,
        columns: ['trayectoria', 'precio'],
        rows: today.slice(0, DRAWN).map((v, i) => [i + 1, g(v)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <SeriesChart
          label={description}
          series={[
            ...paths.slice(0, DRAWN).map((p) => ({
              points: toPoints(p.slice(0, day + 1), 0),
              color: DATA_COLORS.primary,
              width: 0.8,
            })),
            {
              points: Array.from({ length: horizon + 1 }, (_, t) => ({
                x: t,
                y: START + drift * t + 2 * Math.sqrt(t),
              })),
              color: DATA_COLORS.highlight,
              width: 1.6,
              dashed: true,
            },
            {
              points: Array.from({ length: horizon + 1 }, (_, t) => ({
                x: t,
                y: START + drift * t - 2 * Math.sqrt(t),
              })),
              color: DATA_COLORS.highlight,
              width: 1.6,
              dashed: true,
            },
          ]}
          xDomain={[0, horizon]}
          yDomain={[lo, hi]}
          xLabel="día t"
          yLabel="precio (pesos)"
          aspect={0.6}
        >
          {({ x, box }) => (
            <line
              x1={x(day)}
              x2={x(day)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={DATA_COLORS.highlight}
              strokeWidth={1.5}
            />
          )}
        </SeriesChart>
        <div>
          <p className={styles.panelTitle}>Precios el día {day}</p>
          <DensityHistogram
            start={lo}
            width={width}
            densities={densities}
            curves={
              day > 0
                ? [
                    {
                      f: (x) =>
                        Math.exp(-((x - START - drift * day) ** 2) / (2 * day)) /
                        Math.sqrt(2 * Math.PI * day),
                      color: DATA_COLORS.tertiary,
                    },
                  ]
                : []
            }
            domain={[lo, hi]}
            label={`Histograma de los ${PATHS} precios el día ${day}`}
            axisLabel="precio (pesos)"
            minTop={0.1}
          />
        </div>
      </div>
      <p className={styles.caption}>
        La línea vertical marca el día elegido con la barra de pasos; la curva continua del
        histograma es la normal con media {START} + δt y varianza t σ².
      </p>
    </VizFrame>
  );
}
