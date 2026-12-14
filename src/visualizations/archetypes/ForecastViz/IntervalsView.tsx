import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { quantile } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { FanChart } from './FanChart.tsx';

const HISTORY = 150;
const HORIZON = 12;
const PATHS = 500;
const Z80 = 1.2816;
const Z95 = 1.96;

export type IntervalMethod = 'normal' | 'bootstrap';
export type ShockShape = 'normal' | 't3';

/**
 * Prediction intervals of a random walk: normal intervals with sd
 * sigma sqrt(h) or bootstrap intervals from simulated paths that resample
 * the past changes. The step bar reveals the future values one by one and
 * counts how many fall inside the 80 % and 95 % intervals.
 */
export function IntervalsView({
  title,
  method: method0,
  shocks: shocks0,
  sigma: sigma0,
  last: last0,
  known,
  seed: seed0,
}: {
  title: string;
  method: IntervalMethod;
  shocks: ShockShape;
  sigma: number;
  last: number;
  known: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'metodo',
      label: 'Intervalos',
      options: [
        { value: 'normal', label: 'normales' },
        { value: 'bootstrap', label: 'por bootstrap' },
      ],
      default: method0,
    },
    {
      type: 'select',
      key: 'choques',
      label: 'Choques de la serie',
      options: [
        { value: 'normal', label: 'normales' },
        { value: 't3', label: 't de Student con 3 g. l.' },
      ],
      default: shocks0,
    },
  ];
  const parameters = useParameters(definitions);
  const method = parameters.values.metodo as IntervalMethod;
  const shocks = parameters.values.choques as ShockShape;
  const seed = useSeed(seed0);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    const draw = () => {
      if (shocks === 'normal') return random.normal();
      // A t with 3 degrees of freedom scaled to unit variance.
      const z = random.normal();
      const c = random.normal() ** 2 + random.normal() ** 2 + random.normal() ** 2;
      return z / Math.sqrt(c / 3) / Math.sqrt(3);
    };
    const path = [last0];
    for (let t = 1; t < HISTORY + HORIZON; t += 1) path.push((path[t - 1] ?? 0) + sigma0 * draw());
    const shift = last0 - (path[HISTORY - 1] ?? 0);
    const series = path.map((v) => v + shift);
    const history = series.slice(0, HISTORY);
    const future = series.slice(HISTORY);
    const changes = history.slice(1).map((v, t) => v - (history[t] ?? 0));
    const sims = Array.from({ length: PATHS }, () => {
      let y = last0;
      return Array.from(
        { length: HORIZON },
        () => (y += changes[Math.floor(random.uniform() * changes.length)] ?? 0),
      );
    });
    return { history, future, changes, sims };
  }, [seed.seed, shocks, sigma0, last0]);
  const sigmaHat = known
    ? sigma0
    : Math.sqrt(sim.changes.reduce((a, v) => a + v * v, 0) / sim.changes.length);
  const band = (z: number, p: number) => {
    if (method === 'normal')
      return {
        lower: Array.from({ length: HORIZON }, (_, h) => last0 - z * sigmaHat * Math.sqrt(h + 1)),
        upper: Array.from({ length: HORIZON }, (_, h) => last0 + z * sigmaHat * Math.sqrt(h + 1)),
      };
    const col = (h: number) => sim.sims.map((s) => s[h] ?? 0);
    return {
      lower: Array.from({ length: HORIZON }, (_, h) => quantile(col(h), (1 - p) / 2)),
      upper: Array.from({ length: HORIZON }, (_, h) => quantile(col(h), 1 - (1 - p) / 2)),
    };
  };
  const b80 = band(Z80, 0.8);
  const b95 = band(Z95, 0.95);
  const { index, playback } = useStepTimeline({
    count: HORIZON,
    labels: Array.from({ length: HORIZON + 1 }, (_, h) =>
      h === 0 ? 'Intervalos' : `Valor real del paso ${h}`,
    ),
    rate: 1.5,
    resetKey: `${method}|${shocks}|${seed.seed}`,
  });
  const revealed = sim.future.slice(0, index);
  const in80 = revealed.filter(
    (v, h) => v >= (b80.lower[h] ?? 0) && v <= (b80.upper[h] ?? 0),
  ).length;
  const in95 = revealed.filter(
    (v, h) => v >= (b95.lower[h] ?? 0) && v <= (b95.upper[h] ?? 0),
  ).length;
  const g = (v: number, d = 1) => formatNumber(v, d);
  const tex = `\\hat{\\sigma}_h = ${g(sigmaHat, 2)}\\sqrt{h}:\\quad h = 1:\\ (${g(b95.lower[0] ?? 0)},\\ ${g(b95.upper[0] ?? 0)}),\\quad h = 9:\\ (${g(b95.lower[8] ?? 0)},\\ ${g(b95.upper[8] ?? 0)})`;
  const description =
    `Caminata aleatoria con último dato ${g(last0, 0)} e intervalos ${method === 'normal' ? `normales con σ = ${g(sigmaHat, 2)}` : 'por bootstrap de los cambios pasados'}. ` +
    `Intervalo del 95 % a un paso: ${g(b95.lower[0] ?? 0)} a ${g(b95.upper[0] ?? 0)}; a nueve pasos: ${g(b95.lower[8] ?? 0)} a ${g(b95.upper[8] ?? 0)}. ` +
    `De ${index} valores revelados, ${in80} caen en el intervalo del 80 % y ${in95} en el del 95 %.`;
  const all = [...sim.history.slice(-40), ...sim.future, ...b95.lower, ...b95.upper];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Intervalo del 95 % a 1 paso',
          value: `${g(b95.lower[0] ?? 0)} a ${g(b95.upper[0] ?? 0)}`,
        },
        {
          label: 'Intervalo del 95 % a 9 pasos',
          value: `${g(b95.lower[8] ?? 0)} a ${g(b95.upper[8] ?? 0)}`,
          color: DATA_COLORS.primary,
        },
        { label: 'Valores dentro del 80 %', value: `${in80} de ${index}` },
        {
          label: 'Valores dentro del 95 %',
          value: `${in95} de ${index}`,
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Intervalos del 80 % y 95 %', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Valor real revelado', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Intervalos por horizonte',
        columns: ['h', 'inferior 95 %', 'superior 95 %', 'real'],
        rows: b95.lower.map((l, h) => [
          h + 1,
          g(l),
          g(b95.upper[h] ?? 0),
          h < index ? g(sim.future[h] ?? 0) : 'oculto',
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <FanChart
        label={description}
        series={[
          {
            points: sim.history.slice(-40).map((v, t) => ({ x: HISTORY - 40 + t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.4,
          },
          {
            points: [
              { x: HISTORY, y: last0 },
              { x: HISTORY + HORIZON, y: last0 },
            ],
            color: DATA_COLORS.primary,
            width: 2,
            dashed: true,
          },
        ]}
        bands={[
          { start: HISTORY + 1, lower: b95.lower, upper: b95.upper, opacity: 0.15 },
          { start: HISTORY + 1, lower: b80.lower, upper: b80.upper, opacity: 0.25 },
        ]}
        xDomain={[HISTORY - 39, HISTORY + HORIZON]}
        yDomain={[Math.min(...all) - 3, Math.max(...all) + 3]}
        xLabel="tiempo t"
        yLabel="valor"
      >
        {({ x, y }) => (
          <g>
            {revealed.map((v, h) => (
              <circle
                key={h}
                cx={x(HISTORY + h + 1)}
                cy={y(v)}
                r={4.5}
                fill={DATA_COLORS.highlight}
              />
            ))}
          </g>
        )}
      </FanChart>
    </VizFrame>
  );
}
