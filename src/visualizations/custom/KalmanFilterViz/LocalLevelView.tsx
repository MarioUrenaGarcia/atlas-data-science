import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  kalmanFilter,
  localLevelModel,
  localLevelSteadyGain,
  rtsSmoother,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';

const LENGTH = 120;
const CHUNKS = 12;

/**
 * Local level model with noise variance 1 and level variance q, chosen on a
 * logarithmic scale: the drifting level, the measurements and the filtered
 * and smoothed levels, with the steady gain, which equals the smoothing
 * constant alpha of simple exponential smoothing.
 */
export function LocalLevelView({
  title,
  q: q0,
  seed: seed0,
}: {
  title: string;
  q: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'logq',
      label: 'Cociente señal-ruido (escala log₁₀)',
      min: -2,
      max: 2,
      step: 0.01,
      default: Math.log10(q0),
      symbol: 'log₁₀ q',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const q = 10 ** Number(parameters.values.logq);
  const seed = useSeed(seed0);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    let level = 70;
    const truth: number[] = [];
    const y: number[][] = [];
    for (let t = 0; t < LENGTH; t += 1) {
      level += Math.sqrt(q) * random.normal();
      truth.push(level);
      y.push([level + random.normal()]);
    }
    const model = localLevelModel(q, 1);
    const run = kalmanFilter(model, y, [y[0]?.[0] ?? 70], [[1]]);
    return {
      truth,
      y: y.map((v) => v[0] ?? 0),
      filtered: run.steps.map((s) => s.filteredMean[0] ?? 0),
      smoothed: rtsSmoother(model, run).map((s) => s.mean[0] ?? 0),
    };
  }, [seed.seed, q]);
  const alpha = localLevelSteadyGain(q);
  const pInf = (q + Math.sqrt(q * q + 4 * q)) / 2;
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from(
      { length: CHUNKS + 1 },
      (_, k) => `Datos hasta t = ${(k * LENGTH) / CHUNKS}`,
    ),
    rate: 2,
    resetKey: `${seed.seed}|${q}`,
  });
  const upTo = (index * LENGTH) / CHUNKS;
  const done = index >= CHUNKS;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex = `q = ${g(q)},\\quad P_\\infty = \\frac{q + \\sqrt{q^2 + 4q}}{2} = ${g(pInf)},\\quad K = \\frac{P_\\infty}{P_\\infty + 1} = ${g(alpha)}`;
  const description =
    `Nivel local con q = ${g(q)}: ganancia estacionaria ${g(alpha)}, igual al α del suavizamiento exponencial simple equivalente. ` +
    `Cada medición mueve la estimación ${formatNumber(alpha * 100, 0)} % de la distancia que la separa de ella.`;
  const all = [...sim.y, ...sim.truth];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Cociente señal-ruido q', value: g(q) },
        {
          label: 'Ganancia estacionaria (α equivalente)',
          value: g(alpha),
          color: DATA_COLORS.primary,
        },
        { label: 'P∞', value: g(pInf) },
      ]}
      legend={[
        { label: 'Mediciones', color: DATA_COLORS.muted, shape: 'circle' },
        { label: 'Nivel verdadero', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Filtrado', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Suavizado', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Nivel verdadero, filtrado y suavizado',
        columns: ['t', 'medición', 'verdadero', 'filtrado', 'suavizado'],
        rows: sim.y
          .slice(0, 30)
          .map((v, t) => [
            t + 1,
            g(v, 2),
            g(sim.truth[t] ?? 0, 2),
            g(sim.filtered[t] ?? 0, 2),
            g(sim.smoothed[t] ?? 0, 2),
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: sim.truth.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.4,
          },
          {
            points: sim.filtered.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 2.2,
          },
          ...(done
            ? [
                {
                  points: sim.smoothed.map((v, t) => ({ x: t + 1, y: v })),
                  color: DATA_COLORS.secondary,
                  width: 1.8,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[Math.min(...all) - 1, Math.max(...all) + 1]}
        xLabel="día t"
        yLabel="peso (kg)"
        aspect={0.42}
      >
        {({ x, y }) => (
          <g>
            {sim.y.slice(0, upTo).map((v, t) => (
              <circle key={t} cx={x(t + 1)} cy={y(v)} r={2.2} fill={DATA_COLORS.muted} />
            ))}
          </g>
        )}
      </SeriesChart>
    </VizFrame>
  );
}
