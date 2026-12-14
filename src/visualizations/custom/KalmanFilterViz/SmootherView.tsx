import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { kalmanFilter, localLevelModel, rtsSmoother } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';

const LENGTH = 100;
const CHUNKS = 10;
const GAP: readonly [number, number] = [40, 56];

/**
 * Rauch-Tung-Striebel smoother on a local level model: the filter runs
 * forward in stretches (estimate and 95 % band), then the smoother runs
 * backward from the end, narrowing the band and joining the edges of a
 * stretch without measurements.
 */
export function SmootherView({
  title,
  q: q0,
  r: r0,
  gap: gap0,
  seed: seed0,
}: {
  title: string;
  q: number;
  r: number;
  gap: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'q',
      label: 'Varianza del nivel',
      min: 0.05,
      max: 5,
      step: 0.05,
      default: q0,
      symbol: 'Q',
      digits: 2,
    },
    {
      type: 'number',
      key: 'r',
      label: 'Varianza de la medición',
      min: 0.1,
      max: 20,
      step: 0.1,
      default: r0,
      symbol: 'R',
      digits: 1,
    },
    {
      type: 'toggle',
      key: 'hueco',
      label: `Sin mediciones entre ${GAP[0] + 1} y ${GAP[1]}`,
      default: gap0,
    },
  ];
  const parameters = useParameters(definitions);
  const q = Number(parameters.values.q);
  const r = Number(parameters.values.r);
  const gap = Boolean(parameters.values.hueco);
  const seed = useSeed(seed0);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    let level = 10;
    const truth: number[] = [];
    const y: number[][] = [];
    for (let t = 0; t < LENGTH; t += 1) {
      level += Math.sqrt(q) * random.normal();
      truth.push(level);
      const obs = level + Math.sqrt(r) * random.normal();
      y.push([gap && t >= GAP[0] && t < GAP[1] ? Number.NaN : obs]);
    }
    const model = localLevelModel(q, r);
    const run = kalmanFilter(model, y, [y[0]?.[0] ?? 10], [[r]]);
    const smooth = rtsSmoother(model, run);
    return { truth, y, run, smooth };
  }, [seed.seed, q, r, gap]);
  const { index, playback } = useStepTimeline({
    count: 2 * CHUNKS,
    labels: [
      ...Array.from({ length: CHUNKS + 1 }, (_, k) => `Filtro hasta t = ${(k * LENGTH) / CHUNKS}`),
      ...Array.from(
        { length: CHUNKS },
        (_, k) => `Suavizador desde t = ${LENGTH - ((k + 1) * LENGTH) / CHUNKS}`,
      ),
    ],
    rate: 2,
    resetKey: `${seed.seed}|${q}|${r}|${gap}`,
  });
  const forward = Math.min(LENGTH, (index * LENGTH) / CHUNKS);
  const backFrom = index > CHUNKS ? LENGTH - ((index - CHUNKS) * LENGTH) / CHUNKS : LENGTH;
  const fm = sim.run.steps.map((s) => s.filteredMean[0] ?? 0);
  const fv = sim.run.steps.map((s) => s.filteredCov[0]?.[0] ?? 0);
  const sm = sim.smooth.map((s) => s.mean[0] ?? 0);
  const sv = sim.smooth.map((s) => s.cov[0]?.[0] ?? 0);
  const pPred = (q + Math.sqrt(q * q + 4 * q * r)) / 2;
  const pFilt = (pPred * r) / (pPred + r);
  const j = pFilt / pPred;
  const pSmooth = (pFilt - j * j * pPred) / (1 - j * j);
  const g = (v: number, d = 3) => formatNumber(v, d);
  const mid = LENGTH / 2;
  const tex =
    index <= CHUNKS
      ? `P_{t|t} \\to ${g(pFilt)},\\quad P_{t+1|t} \\to ${g(pPred)}`
      : `J = \\frac{${g(pFilt)}}{${g(pPred)}} = ${g(j)},\\quad \\hat{x}_{t|n} = \\hat{x}_{t|t} + J(\\hat{x}_{t+1|n} - \\hat{x}_{t+1|t}),\\quad P_s \\to ${g(pSmooth)}`;
  const description =
    `Nivel local con Q = ${g(q, 2)} y R = ${g(r, 2)}. En estado estacionario la varianza filtrada es ${g(pFilt)}, la predicha ${g(pPred)}, la ganancia del suavizador ${g(j)} y la varianza suavizada ${g(pSmooth)}. ` +
    `En t = ${mid}: varianza filtrada ${g(fv[mid] ?? 0)} y suavizada ${g(sv[mid] ?? 0)}; al final ambas valen ${g(fv[LENGTH - 1] ?? 0)}.`;
  const band = (m: number[], v: number[], from: number, to: number, sign: number) =>
    m
      .slice(from, to)
      .map((x, i) => ({ x: from + i + 1, y: x + sign * 1.96 * Math.sqrt(v[from + i] ?? 0) }));
  const ys = sim.y.map((v) => v[0] ?? Number.NaN);
  const finite = [...ys.filter(Number.isFinite), ...sim.truth];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Varianza filtrada estacionaria', value: g(pFilt), color: DATA_COLORS.secondary },
        { label: 'Ganancia del suavizador J', value: g(j) },
        { label: 'Varianza suavizada estacionaria', value: g(pSmooth), color: DATA_COLORS.primary },
        {
          label: `Varianzas en t = ${mid} (filtro y suavizador)`,
          value: `${g(fv[mid] ?? 0)} y ${g(sv[mid] ?? 0)}`,
        },
      ]}
      legend={[
        { label: 'Mediciones', color: DATA_COLORS.muted, shape: 'circle' },
        { label: 'Nivel verdadero', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Filtrado y banda del 95 %', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Suavizado y banda del 95 %', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Filtrado y suavizado',
        columns: ['t', 'medición', 'filtrado', 'varianza', 'suavizado', 'varianza'],
        rows: fm.map((v, t) => [
          t + 1,
          Number.isFinite(ys[t] ?? Number.NaN) ? g(ys[t] ?? 0, 2) : 'falta',
          g(v, 2),
          g(fv[t] ?? 0),
          g(sm[t] ?? 0, 2),
          g(sv[t] ?? 0),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: sim.truth.map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.4,
          },
          {
            points: fm.slice(0, forward).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1.6,
          },
          {
            points: band(fm, fv, 0, forward, 1),
            color: DATA_COLORS.secondary,
            width: 1,
            dashed: true,
          },
          {
            points: band(fm, fv, 0, forward, -1),
            color: DATA_COLORS.secondary,
            width: 1,
            dashed: true,
          },
          ...(index > CHUNKS
            ? [
                {
                  points: sm.slice(backFrom).map((v, i) => ({ x: backFrom + i + 1, y: v })),
                  color: DATA_COLORS.primary,
                  width: 2.2,
                },
                {
                  points: band(sm, sv, backFrom, LENGTH, 1),
                  color: DATA_COLORS.primary,
                  width: 1.2,
                  dashed: true,
                },
                {
                  points: band(sm, sv, backFrom, LENGTH, -1),
                  color: DATA_COLORS.primary,
                  width: 1.2,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[Math.min(...finite) - 3, Math.max(...finite) + 3]}
        xLabel="tiempo t"
        yLabel="nivel"
        aspect={0.42}
      >
        {({ x, y }) => (
          <g>
            {ys.map((v, t) =>
              Number.isFinite(v) ? (
                <circle key={t} cx={x(t + 1)} cy={y(v)} r={2.2} fill={DATA_COLORS.muted} />
              ) : null,
            )}
          </g>
        )}
      </SeriesChart>
    </VizFrame>
  );
}
