import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { FanChart } from './FanChart.tsx';
import styles from './ForecastViz.module.css';

const HISTORY = 40;
const MAX_H = 24;
const MEAN = 100;
const SIGMA2 = 4;
const Z95 = 1.96;

/**
 * Forecast horizon: an AR(1) with mean 100 forecast h steps ahead from its
 * last value, with a 95 % fan, next to a random walk from the same value.
 * The step bar extends the horizon; a side panel shows how the error
 * variance grows with h, bounded for the AR(1) and linear for the walk.
 */
export function HorizonView({
  title,
  phi: phi0,
  last: last0,
  seed: seed0,
}: {
  title: string;
  phi: number;
  last: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente del AR(1)',
      min: 0,
      max: 0.98,
      step: 0.01,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'ultimo',
      label: 'Último dato observado',
      min: 80,
      max: 120,
      step: 1,
      default: last0,
      symbol: 'y_T',
    },
  ];
  const parameters = useParameters(definitions);
  const phi = Number(parameters.values.phi);
  const last = Number(parameters.values.ultimo);
  const seed = useSeed(seed0);
  const history = useMemo(() => {
    const random = new Random(seed.seed);
    const out: number[] = [];
    let y = MEAN;
    for (let t = 0; t < HISTORY - 1; t += 1) {
      y = MEAN + phi * (y - MEAN) + Math.sqrt(SIGMA2) * random.normal();
      out.push(y);
    }
    out.push(last);
    return out;
  }, [seed.seed, phi, last]);
  const arMean = Array.from({ length: MAX_H }, (_, h) => MEAN + phi ** (h + 1) * (last - MEAN));
  const arVar = Array.from({ length: MAX_H }, (_, h) => {
    let s = 0;
    for (let j = 0; j <= h; j += 1) s += phi ** (2 * j);
    return SIGMA2 * s;
  });
  const rwVar = Array.from({ length: MAX_H }, (_, h) => SIGMA2 * (h + 1));
  const limit = phi < 1 ? SIGMA2 / (1 - phi * phi) : Number.POSITIVE_INFINITY;
  const { index, playback } = useStepTimeline({
    count: MAX_H,
    labels: Array.from({ length: MAX_H + 1 }, (_, h) => (h === 0 ? 'Datos' : `Horizonte ${h}`)),
    rate: 3,
    resetKey: `${phi}|${last}|${seed.seed}`,
  });
  const h = Math.max(1, index);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const tex = `\\hat{y}_{T+${h}} = ${MEAN} + ${g(phi)}^{${h}}(${g(last, 0)} - ${MEAN}) = ${g(arMean[h - 1] ?? 0)},\\quad \\operatorname{Var} = ${g(arVar[h - 1] ?? 0)}`;
  const description =
    `AR(1) con media ${MEAN}, φ = ${g(phi)} y σ² = ${SIGMA2}, último dato ${g(last, 0)}. Pronóstico ${g(arMean[0] ?? 0)} a un paso (varianza ${g(arVar[0] ?? 0)}), ` +
    `${g(arMean[2] ?? 0)} a tres pasos (varianza ${g(arVar[2] ?? 0)}); a largo plazo se acerca a ${MEAN} con varianza ${g(limit)}. La caminata aleatoria tendría varianza ${g(rwVar[MAX_H - 1] ?? 0)} a ${MAX_H} pasos.`;
  const shown = index;
  const lo = Math.min(...history, ...arMean.map((m, i) => m - Z95 * Math.sqrt(arVar[i] ?? 0))) - 2;
  const hi = Math.max(...history, ...arMean.map((m, i) => m + Z95 * Math.sqrt(arVar[i] ?? 0))) + 2;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Pronóstico a 1 paso',
          value: `${g(arMean[0] ?? 0)} (varianza ${g(arVar[0] ?? 0)})`,
        },
        {
          label: 'Pronóstico a 3 pasos',
          value: `${g(arMean[2] ?? 0)} (varianza ${g(arVar[2] ?? 0)})`,
          color: DATA_COLORS.primary,
        },
        { label: 'Varianza límite del AR(1)', value: g(limit), color: DATA_COLORS.secondary },
        {
          label: `Varianza de la caminata a ${h} pasos`,
          value: g(rwVar[h - 1] ?? 0),
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Pronóstico del AR(1) y banda del 95 %',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Varianza del error del AR(1)', color: DATA_COLORS.secondary, shape: 'line' },
        {
          label: 'Varianza del error de la caminata',
          color: DATA_COLORS.negative,
          shape: 'dashed',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Pronóstico y varianza del error por horizonte',
        columns: ['h', 'pronóstico AR(1)', 'varianza AR(1)', 'varianza caminata'],
        rows: arMean.map((m, i) => [i + 1, g(m), g(arVar[i] ?? 0), g(rwVar[i] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <FanChart
        label={description}
        series={[
          {
            points: history.map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.4,
          },
          ...(shown > 0
            ? [
                {
                  points: [
                    { x: HISTORY, y: last },
                    ...arMean.slice(0, shown).map((v, i) => ({ x: HISTORY + i + 1, y: v })),
                  ],
                  color: DATA_COLORS.primary,
                  width: 2.4,
                },
              ]
            : []),
        ]}
        bands={
          shown > 0
            ? [
                {
                  start: HISTORY + 1,
                  lower: arMean.slice(0, shown).map((m, i) => m - Z95 * Math.sqrt(arVar[i] ?? 0)),
                  upper: arMean.slice(0, shown).map((m, i) => m + Z95 * Math.sqrt(arVar[i] ?? 0)),
                  opacity: 0.22,
                },
              ]
            : []
        }
        xDomain={[1, HISTORY + MAX_H]}
        yDomain={[lo, hi]}
        xLabel="tiempo t"
        yLabel="valor"
      />
      <p className={styles.panelTitle}>Varianza del error de pronóstico según el horizonte</p>
      <SeriesChart
        label="Varianza del error por horizonte"
        series={[
          {
            points: arVar.slice(0, h).map((v, i) => ({ x: i + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 2.2,
          },
          {
            points: rwVar.slice(0, h).map((v, i) => ({ x: i + 1, y: v })),
            color: DATA_COLORS.negative,
            width: 1.6,
            dashed: true,
          },
        ]}
        xDomain={[1, MAX_H]}
        yDomain={[0, Math.max(...rwVar.slice(0, Math.max(h, 6)), limit) * 1.1]}
        xLabel="horizonte h"
        yLabel="varianza del error"
        aspect={0.26}
        minHeight={140}
      />
    </VizFrame>
  );
}
