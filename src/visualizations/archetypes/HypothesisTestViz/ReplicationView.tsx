import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { cohenD, tTestOne, tTestTwo } from '../../../lib/inference/tests.ts';
import type { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

export type ReplicationMode = 'p-hacking' | 'senderos' | 'replicacion';

const MAX_STUDIES = 600;
/** Few studies get published when true hypotheses are rare, so the replication scenario runs many more. */
const MAX_REPLICATION_STUDIES = 4000;
const REPLICATION_BATCH = 25;
const STEPS_PER_SECOND = 6;
const ALPHA = 0.05;
const START_N = 10;
const BATCH = 5;
const OUTLIER_Z = 2;
const SHOWN_POINTS = 250;

interface Point {
  x: number;
  y: number;
  flagged: boolean;
}

interface Sim {
  studies: number;
  positives: number;
  points: Point[];
  trajectory: { n: number; p: number }[];
  /** For replication: published originals, true among them, replicated. */
  published: number;
  publishedTrue: number;
  replicated: number;
  publishedEffect: number;
}

const empty = (): Sim => ({
  studies: 0,
  positives: 0,
  points: [],
  trajectory: [],
  published: 0,
  publishedTrue: 0,
  replicated: 0,
  publishedEffect: 0,
});

/** p-value of a one-sample t test on the first n values of each outcome; the smallest is kept. */
function bestP(outcomes: readonly number[][], n: number): number {
  return Math.min(...outcomes.map((o) => tTestOne(o.slice(0, n), 0).pValue));
}

/**
 * Eight defensible analyses of the same null data: with or without removing
 * points beyond two deviations, raw or signed square-root scale, and the
 * whole sample or the first half (a "subgroup"). The smallest p-value
 * among them is what a flexible analysis would report.
 */
function forkingP(x: readonly number[]): number {
  let best = 1;
  for (const trim of [false, true])
    for (const transform of [false, true])
      for (const half of [false, true]) {
        let d = half ? x.slice(0, Math.floor(x.length / 2)) : [...x];
        if (trim) {
          const m = mean(d);
          const s = standardDeviation(d);
          d = d.filter((v) => Math.abs(v - m) <= OUTLIER_Z * s);
        }
        if (transform) d = d.map((v) => Math.sign(v) * Math.sqrt(Math.abs(v)));
        if (d.length >= 3) best = Math.min(best, tTestOne(d, 0).pValue);
      }
  return best;
}

interface ReplicationViewProps {
  title: string;
  mode: ReplicationMode;
  outcomes: number;
  nMax: number;
  optionalStopping: boolean;
  priorTrue: number;
  effect: number;
  n: number;
  seed: SeedState;
}

/**
 * Three ways in which published significance misleads. With p-hacking, a
 * researcher measuring several outcomes and adding data until p < 0.05
 * turns true nulls into false positives far more often than 5 %. In the
 * garden of forking paths no deliberate fishing happens, yet choosing among
 * reasonable analyses after seeing the data has a similar effect. With low
 * power and few true effects, many published findings fail to replicate and
 * their effects are exaggerated.
 */
export function ReplicationView({
  title,
  mode,
  outcomes: o0,
  nMax: m0,
  optionalStopping: s0,
  priorTrue: t0,
  effect: e0,
  n: n0,
  seed,
}: ReplicationViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(() => {
    if (mode === 'p-hacking')
      return [
        {
          type: 'number',
          key: 'outcomes',
          label: 'Variables de resultado medidas',
          symbol: 'k',
          min: 1,
          max: 10,
          step: 1,
          default: o0,
        },
        { type: 'toggle', key: 'stopping', label: 'Agregar datos hasta que p < 0.05', default: s0 },
        {
          type: 'number',
          key: 'nMax',
          label: 'Tamaño máximo de muestra',
          symbol: 'n',
          min: 10,
          max: 200,
          step: 5,
          default: m0,
        },
      ];
    if (mode === 'senderos')
      return [
        {
          type: 'number',
          key: 'n',
          label: 'Tamaño de muestra',
          symbol: 'n',
          min: 10,
          max: 200,
          step: 5,
          default: n0,
        },
      ];
    return [
      {
        type: 'number',
        key: 'prior',
        label: 'Proporción de hipótesis verdaderas',
        symbol: 'π',
        min: 0.05,
        max: 0.9,
        step: 0.05,
        default: t0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Efecto cuando es verdadera',
        symbol: 'd',
        min: 0.1,
        max: 1.5,
        step: 0.05,
        default: e0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de cada grupo',
        symbol: 'n',
        min: 5,
        max: 200,
        step: 5,
        default: n0,
      },
    ];
  }, [mode, o0, s0, m0, t0, e0, n0]);
  const parameters = useParameters(definitions);
  const v = parameters.values;
  const key = JSON.stringify(v);
  const maxStudies = mode === 'replicacion' ? MAX_REPLICATION_STUDIES : MAX_STUDIES;
  const [run, setRun] = useState(0);
  const runKey = `${mode}|${key}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, empty);
  const study = (g: Random, prev: Sim): Sim => {
    if (mode === 'p-hacking') {
      const k = Number(v.outcomes);
      const max = Number(v.nMax);
      const stopping = Boolean(v.stopping);
      const outs = Array.from({ length: k }, () =>
        Array.from({ length: max }, () => g.normal(0, 1)),
      );
      const trajectory: { n: number; p: number }[] = [];
      let n = stopping ? START_N : max;
      let p = bestP(outs, n);
      trajectory.push({ n, p });
      while (stopping && p >= ALPHA && n + BATCH <= max) {
        n += BATCH;
        p = bestP(outs, n);
        trajectory.push({ n, p });
      }
      return {
        ...prev,
        studies: prev.studies + 1,
        positives: prev.positives + (p < ALPHA ? 1 : 0),
        trajectory,
      };
    }
    if (mode === 'senderos') {
      const n = Number(v.n);
      const x = Array.from({ length: n }, () => g.normal(0, 1));
      const honest = tTestOne(x, 0).pValue;
      const flexible = forkingP(x);
      const points = [...prev.points, { x: honest, y: flexible, flagged: flexible < ALPHA }].slice(
        -SHOWN_POINTS,
      );
      return {
        ...prev,
        studies: prev.studies + 1,
        positives: prev.positives + (flexible < ALPHA ? 1 : 0),
        points,
      };
    }
    const prior = Number(v.prior);
    const effect = Number(v.effect);
    const n = Number(v.n);
    const isTrue = g.uniform(0, 1) < prior;
    const d = isTrue ? effect : 0;
    const run1 = () => {
      const a = Array.from({ length: n }, () => g.normal(d, 1));
      const b = Array.from({ length: n }, () => g.normal(0, 1));
      return { p: tTestTwo(a, b).pValue, d: cohenD(a, b).d };
    };
    const original = run1();
    if (!(original.p < ALPHA)) return { ...prev, studies: prev.studies + 1 };
    const replication = run1();
    const replicated = replication.p < ALPHA && Math.sign(replication.d) === Math.sign(original.d);
    const points = [...prev.points, { x: original.d, y: replication.d, flagged: isTrue }].slice(
      -SHOWN_POINTS,
    );
    return {
      ...prev,
      studies: prev.studies + 1,
      published: prev.published + 1,
      publishedTrue: prev.publishedTrue + (isTrue ? 1 : 0),
      replicated: prev.replicated + (replicated ? 1 : 0),
      publishedEffect: prev.publishedEffect + Math.abs(original.d),
      points,
    };
  };
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let c = 0; c < count && next.studies < maxStudies; c += 1) next = study(g, next);
      return next;
    });
  };
  const playback = usePlayback({
    step: () => draw(mode === 'replicacion' ? REPLICATION_BATCH : 1),
    stepMany: draw,
    reset: () => setRun((x) => x + 1),
    rate: STEPS_PER_SECOND,
    done: sim.studies >= maxStudies,
  });
  const rate = sim.studies ? sim.positives / sim.studies : Number.NaN;
  const ppv = sim.published ? sim.publishedTrue / sim.published : Number.NaN;
  const repRate = sim.published ? sim.replicated / sim.published : Number.NaN;
  const meanPublished = sim.published ? sim.publishedEffect / sim.published : Number.NaN;
  const k = Number(v.outcomes ?? 1);
  let header: string;
  let description: string;
  if (mode === 'p-hacking') {
    header = `P(\\text{al menos un } p < 0.05) = 1 - 0.95^{${k}} = ${formatNumber(1 - 0.95 ** k, 3)}\\ \\text{sin parada opcional},\\quad \\text{observado: } ${sim.positives}/${sim.studies} = ${formatNumber(rate, 3)}`;
    description = `Estudios con efecto nulo, ${k} variables de resultado${v.stopping ? ' y datos añadidos hasta lograr p < 0.05' : ''}. Se declaró un hallazgo en ${sim.positives} de ${sim.studies} estudios, una tasa de falsos positivos de ${formatNumber(rate, 3)} frente al 0.05 nominal.`;
  } else if (mode === 'senderos') {
    header = `\\min_{8\\ \\text{análisis}} p < 0.05:\\ ${sim.positives}/${sim.studies} = ${formatNumber(rate, 3)}\\quad \\text{frente a } 0.05 \\text{ con un análisis fijado de antemano}`;
    description = `Datos sin efecto analizados de 8 maneras razonables. El análisis más favorable dio p < 0.05 en ${sim.positives} de ${sim.studies} estudios (${formatNumber(rate, 3)}).`;
  } else {
    header = `\\text{VPP} = \\frac{\\pi(1 - \\beta)}{\\pi(1 - \\beta) + (1 - \\pi)\\alpha}\\ \\approx ${formatNumber(ppv, 3)},\\quad \\text{replican: } ${formatNumber(repRate, 3)},\\quad \\bar{d}_{\\text{publicado}} = ${formatNumber(meanPublished, 3)}\\ \\text{vs}\\ d = ${formatNumber(Number(v.effect), 2)}`;
    description = `${sim.published} estudios publicados de ${sim.studies}; ${formatNumber(100 * ppv, 1)} % corresponden a efectos verdaderos, ${formatNumber(100 * repRate, 1)} % se replican y el tamaño medio del efecto publicado, en valor absoluto, es ${formatNumber(meanPublished, 3)} frente al verdadero ${formatNumber(Number(v.effect), 2)}.`;
  }
  const traj = sim.trajectory;
  const maxN = Number(v.nMax ?? 100);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={
        mode === 'replicacion'
          ? [
              { label: 'Estudios realizados', value: String(sim.studies) },
              { label: 'Publicados (p < 0.05)', value: String(sim.published) },
              {
                label: 'Publicados que son verdaderos',
                value: Number.isFinite(ppv) ? formatNumber(ppv, 3) : 'no definido',
                color: DATA_COLORS.tertiary,
              },
              {
                label: 'Proporción que se replica',
                value: Number.isFinite(repRate) ? formatNumber(repRate, 3) : 'no definido',
              },
              {
                label: 'Tamaño medio del efecto publicado',
                value: Number.isFinite(meanPublished)
                  ? formatNumber(meanPublished, 3)
                  : 'no definido',
              },
            ]
          : [
              { label: 'Estudios con efecto nulo', value: String(sim.studies) },
              {
                label: 'Hallazgos falsos (p < 0.05)',
                value: String(sim.positives),
                color: DATA_COLORS.negative,
              },
              {
                label: 'Tasa de falsos positivos',
                value: Number.isFinite(rate) ? formatNumber(rate, 3) : 'no definido',
              },
              { label: 'Tasa nominal', value: '0.050' },
            ]
      }
      legend={
        mode === 'replicacion'
          ? [
              { label: 'Hipótesis verdadera', color: DATA_COLORS.tertiary, shape: 'circle' },
              {
                label: 'Hipótesis falsa (falso positivo publicado)',
                color: DATA_COLORS.negative,
                shape: 'circle',
              },
              { label: 'Efecto verdadero', color: DATA_COLORS.highlight, shape: 'dashed' },
            ]
          : mode === 'senderos'
            ? [
                {
                  label: 'Estudio: p del análisis fijo frente al mínimo de 8 análisis',
                  color: DATA_COLORS.primary,
                  shape: 'circle',
                },
                {
                  label: 'Falso hallazgo con análisis flexible',
                  color: DATA_COLORS.negative,
                  shape: 'circle',
                },
              ]
            : [
                {
                  label: 'Valor p del último estudio al crecer n',
                  color: DATA_COLORS.primary,
                  shape: 'line',
                },
                { label: 'Umbral 0.05', color: DATA_COLORS.negative, shape: 'dashed' },
              ]
      }
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          if (mode === 'p-hacking') {
            const x = scaleLinear()
              .domain([0, maxN])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Menor valor p"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={6}
                  label="Tamaño de muestra acumulado"
                />
                <g aria-hidden="true">
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(ALPHA)}
                    y2={y(ALPHA)}
                    stroke={DATA_COLORS.negative}
                    strokeDasharray="5 4"
                    strokeWidth={2}
                  />
                  <polyline
                    points={traj.map((t) => `${x(t.n)},${y(t.p)}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={2.5}
                  />
                  {traj.map((t, i) => (
                    <circle
                      key={i}
                      cx={x(t.n)}
                      cy={y(t.p)}
                      r={4}
                      fill={t.p < ALPHA ? DATA_COLORS.negative : DATA_COLORS.primary}
                    />
                  ))}
                </g>
              </g>
            );
          }
          if (mode === 'senderos') {
            const x = scaleLinear()
              .domain([0, 1])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Menor p de 8 análisis"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="p del análisis fijado de antemano"
                />
                <g aria-hidden="true">
                  <line
                    x1={x(0)}
                    y1={y(0)}
                    x2={x(1)}
                    y2={y(1)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(ALPHA)}
                    y2={y(ALPHA)}
                    stroke={DATA_COLORS.negative}
                    strokeDasharray="5 4"
                  />
                  {sim.points.map((p, i) => (
                    <circle
                      key={i}
                      cx={x(p.x)}
                      cy={y(p.y)}
                      r={3}
                      fill={p.flagged ? DATA_COLORS.negative : DATA_COLORS.primary}
                      fillOpacity={0.7}
                    />
                  ))}
                </g>
              </g>
            );
          }
          const all = sim.points.flatMap((p) => [p.x, p.y]);
          const hi = Math.max(1.5, ...all) + 0.1;
          const lo = Math.min(-0.5, ...all) - 0.1;
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const eff = Number(v.effect);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Efecto en la réplica"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label="Efecto publicado en el original"
              />
              <g aria-hidden="true">
                <line
                  x1={x(lo)}
                  y1={y(lo)}
                  x2={x(hi)}
                  y2={y(hi)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 4"
                />
                <line
                  x1={x(eff)}
                  x2={x(eff)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="5 3"
                />
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(eff)}
                  y2={y(eff)}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="5 3"
                />
                {sim.points.map((p, i) => (
                  <circle
                    key={i}
                    cx={x(p.x)}
                    cy={y(p.y)}
                    r={3}
                    fill={p.flagged ? DATA_COLORS.tertiary : DATA_COLORS.negative}
                    fillOpacity={0.7}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
