import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { kalmanFilter, simulateStateSpace } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';

const LENGTH = 150;
const CHUNKS = 10;

/**
 * An AR(1) state observed with noise, the simplest scalar state-space model:
 * the hidden state, the observations and the filtered state, with the
 * stationary variances that split the observed variation into signal and noise.
 */
export function ObservedArView({
  title,
  phi: phi0,
  q: q0,
  r: r0,
  seed: seed0,
}: {
  title: string;
  phi: number;
  q: number;
  r: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente del estado',
      min: 0,
      max: 0.98,
      step: 0.02,
      default: phi0,
      symbol: 'F',
      digits: 2,
    },
    {
      type: 'number',
      key: 'q',
      label: 'Varianza del proceso',
      min: 0.1,
      max: 5,
      step: 0.1,
      default: q0,
      symbol: 'Q',
      digits: 1,
    },
    {
      type: 'number',
      key: 'r',
      label: 'Varianza de medición',
      min: 0.1,
      max: 10,
      step: 0.1,
      default: r0,
      symbol: 'R',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const phi = Number(parameters.values.phi);
  const q = Number(parameters.values.q);
  const r = Number(parameters.values.r);
  const seed = useSeed(seed0);
  const sim = useMemo(() => {
    const model = { F: [[phi]], H: [[1]], Q: [[q]], R: [[r]] };
    const out = simulateStateSpace(model, [0], LENGTH, new Random(seed.seed));
    const run = kalmanFilter(model, out.observations, [0], [[q / (1 - phi * phi)]]);
    return {
      x: out.states.map((s) => s[0] ?? 0),
      y: out.observations.map((o) => o[0] ?? 0),
      f: run.steps.map((s) => s.filteredMean[0] ?? 0),
    };
  }, [phi, q, r, seed.seed]);
  const stateVar = q / (1 - phi * phi);
  const obsVar = stateVar + r;
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from(
      { length: CHUNKS + 1 },
      (_, k) => `Datos hasta t = ${(k * LENGTH) / CHUNKS}`,
    ),
    rate: 2,
    resetKey: `${seed.seed}|${phi}|${q}|${r}`,
  });
  const upTo = (index * LENGTH) / CHUNKS;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const tex = `\\operatorname{Var}(x_t) = \\frac{${g(q, 1)}}{1 - ${g(phi, 2)}^2} = ${g(stateVar)},\\quad \\operatorname{Var}(y_t) = ${g(stateVar)} + ${g(r, 1)} = ${g(obsVar)}`;
  const description =
    `Estado AR(1) con F = ${g(phi, 2)}, Q = ${g(q, 1)} y medición con R = ${g(r, 1)}: varianza del estado ${g(stateVar)}, de la observación ${g(obsVar)}; ` +
    `${formatNumber((r / obsVar) * 100, 0)} % de la variación observada es ruido de medición.`;
  const all = [...sim.y, ...sim.x];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Varianza del estado', value: g(stateVar), color: DATA_COLORS.text },
        { label: 'Varianza de la observación', value: g(obsVar), color: DATA_COLORS.secondary },
        {
          label: 'Fracción de ruido de medición',
          value: `${formatNumber((r / obsVar) * 100, 0)} %`,
        },
      ]}
      legend={[
        { label: 'Estado oculto', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Observación', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Estado filtrado', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Estado, observación y filtrado',
        columns: ['t', 'estado', 'observación', 'filtrado'],
        rows: sim.x
          .slice(0, 25)
          .map((v, t) => [t + 1, g(v, 2), g(sim.y[t] ?? 0, 2), g(sim.f[t] ?? 0, 2)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: sim.x.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.5,
          },
          {
            points: sim.f.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 2.2,
          },
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[Math.min(...all) - 0.5, Math.max(...all) + 0.5]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.4}
      >
        {({ x, y }) => (
          <g>
            {sim.y.slice(0, upTo).map((v, t) => (
              <circle
                key={t}
                cx={x(t + 1)}
                cy={y(v)}
                r={2.2}
                fill={DATA_COLORS.secondary}
                opacity={0.7}
              />
            ))}
          </g>
        )}
      </SeriesChart>
    </VizFrame>
  );
}
