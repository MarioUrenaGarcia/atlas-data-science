import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  andersonDarlingNormal,
  jarqueBera,
  ksTest,
  lillieforsStatistic,
  shapiroWilk,
} from '../../../lib/inference/normality.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, quantile, sorted, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './HypothesisTestViz.module.css';

export type NormalityTest =
  'shapiro-wilk' | 'kolmogorov-smirnov' | 'lilliefors' | 'anderson-darling' | 'jarque-bera';
export type ShapeId = 'normal' | 'colas-pesadas' | 'asimetrica' | 'uniforme' | 'bimodal';

const MAX_STUDIES = 300;
const STEPS_PER_SECOND = 4;
const ALPHA = 0.05;
const NULL_SIMULATIONS = 800;
const TESTS: { id: NormalityTest; label: string }[] = [
  { id: 'shapiro-wilk', label: 'Shapiro-Wilk' },
  { id: 'kolmogorov-smirnov', label: 'Kolmogorov-Smirnov (parámetros conocidos)' },
  { id: 'lilliefors', label: 'Lilliefors' },
  { id: 'anderson-darling', label: 'Anderson-Darling' },
  { id: 'jarque-bera', label: 'Jarque-Bera' },
];
const SHAPES = [
  { value: 'normal', label: 'Normal' },
  { value: 'colas-pesadas', label: 'Colas pesadas (t con 3 grados)' },
  { value: 'asimetrica', label: 'Asimétrica (exponencial)' },
  { value: 'uniforme', label: 'Uniforme' },
  { value: 'bimodal', label: 'Bimodal (mezcla)' },
];

const standard = normal(0, 1);

/** One draw with mean 0 and variance 1 from the chosen shape. */
function drawShape(g: Random, shape: ShapeId): number {
  switch (shape) {
    case 'normal':
      return g.normal(0, 1);
    case 'colas-pesadas':
      return g.normal(0, 1) / Math.sqrt(g.gamma(1.5, 0.5) / 3) / Math.sqrt(3);
    case 'asimetrica':
      return g.exponential(1) - 1;
    case 'uniforme':
      return (g.uniform(0, 1) - 0.5) * Math.sqrt(12);
    case 'bimodal':
      // Two normals at plus and minus 0.9 with deviation sqrt(1 - 0.81) keep variance 1.
      return (g.uniform(0, 1) < 0.5 ? -0.9 : 0.9) + g.normal(0, Math.sqrt(1 - 0.81));
  }
}

interface Sim {
  last: number[];
  studies: number;
  rejections: Record<NormalityTest, number>;
  lastP: Record<NormalityTest, number>;
}

const zeros = (): Record<NormalityTest, number> => ({
  'shapiro-wilk': 0,
  'kolmogorov-smirnov': 0,
  lilliefors: 0,
  'anderson-darling': 0,
  'jarque-bera': 0,
});

interface NormalityViewProps {
  title: string;
  shape: ShapeId;
  n: number;
  highlight: NormalityTest;
  seed: SeedState;
}

/**
 * Samples from a chosen population are checked with five normality tests.
 * The quantile-quantile plot of the latest sample shows the departure from
 * a straight line, and the running rejection rates compare the tests: about
 * 5 % for every test when the population is normal, and different powers
 * against heavy tails, skewness, flat or bimodal shapes.
 */
export function NormalityView({ title, shape: s0, n: n0, highlight, seed }: NormalityViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      { type: 'select', key: 'shape', label: 'Población', options: SHAPES, default: s0 },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 5,
        max: 300,
        step: 1,
        default: n0,
      },
    ],
    [s0, n0],
  );
  const parameters = useParameters(definitions);
  const shape = String(parameters.values.shape) as ShapeId;
  const n = Number(parameters.values.n);
  // Critical value of the Lilliefors distance for this n, simulated once under the null.
  const lillieforsCritical = useMemo(() => {
    const r = new Random(seed.seed + 17);
    const stats = Array.from({ length: NULL_SIMULATIONS }, () =>
      lillieforsStatistic(Array.from({ length: n }, () => r.normal(0, 1))),
    );
    return quantile(stats, 1 - ALPHA);
  }, [seed.seed, n]);
  const [run, setRun] = useState(0);
  const runKey = `${shape}|${n}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    last: [],
    studies: 0,
    rejections: zeros(),
    lastP: zeros(),
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let c = 0; c < count && next.studies < MAX_STUDIES; c += 1) {
        const sample = Array.from({ length: n }, () => drawShape(g, shape));
        const d = lillieforsStatistic(sample);
        const ps: Record<NormalityTest, number> = {
          'shapiro-wilk': shapiroWilk(sample).pValue,
          'kolmogorov-smirnov': ksTest(sample, (x) => standard.cdf(x)).pValue,
          lilliefors: d > lillieforsCritical ? 0 : 1,
          'anderson-darling': andersonDarlingNormal(sample).pValue,
          'jarque-bera': jarqueBera(sample).pValue,
        };
        const rejections = { ...next.rejections };
        for (const t of TESTS) if ((ps[t.id] ?? 1) < ALPHA) rejections[t.id] += 1;
        next = { last: sample, studies: next.studies + 1, rejections, lastP: ps };
      }
      return next;
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.studies >= MAX_STUDIES,
  });
  const x = sorted(sim.last);
  const m = x.length ? mean(x) : 0;
  const s = x.length > 1 ? standardDeviation(x) : 1;
  const theoretical = x.map((_, i) => standard.quantile((i + 1 - 0.375) / (x.length + 0.25)));
  const sw = x.length >= 3 ? shapiroWilk(x).statistic : Number.NaN;
  const rate = (t: NormalityTest) => (sim.studies ? sim.rejections[t] / sim.studies : Number.NaN);
  const header = `W = \\frac{(\\sum a_i x_{(i)})^2}{\\sum (x_i - \\bar{x})^2}${x.length ? ` = ${formatNumber(sw, 4)}` : ''},\\quad \\text{rechazos al 5 \\%: } ${TESTS.map((t) => `${formatNumber(rate(t.id), 2)}`).join(',\\ ')}`;
  const description =
    `Muestras de ${n} datos de una población ${SHAPES.find((o) => o.value === shape)?.label.toLowerCase()} con media 0 y varianza 1. ` +
    `Tras ${sim.studies} muestras, proporción de rechazos al 5 %: ` +
    TESTS.map((t) => `${t.label} ${formatNumber(rate(t.id), 3)}`).join('; ') +
    '.';
  const lim = Math.max(3, ...x.map(Math.abs)) + 0.2;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Muestras', value: String(sim.studies) },
        ...TESTS.map((t, i) => ({
          label: `${t.label}: rechazos${t.id === 'lilliefors' ? '' : '; último p'}`,
          value: sim.studies
            ? `${formatNumber(rate(t.id), 3)}${t.id === 'lilliefors' ? '' : `; ${formatNumber(sim.lastP[t.id], 3)}`}`
            : 'no definido',
          color: t.id === highlight ? DATA_COLORS.negative : seriesColor(i),
        })),
      ]}
      legend={[
        {
          label: 'Cuantiles de la muestra frente a los normales',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
        {
          label: 'Recta de normalidad con media y desviación muestrales',
          color: DATA_COLORS.text,
          shape: 'line',
        },
        { label: 'Proporción de rechazos por prueba', color: DATA_COLORS.secondary },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Gráfica cuantil-cuantil de la última muestra. ${description}`}
          aspect={0.85}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const xs = scaleLinear()
              .domain([-3.2, 3.2])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const ys = scaleLinear()
              .domain([-lim, lim])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            return (
              <g>
                <Axis
                  scale={ys}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Cuantil muestral"
                />
                <Axis
                  scale={xs}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={6}
                  label="Cuantil normal teórico"
                />
                <g aria-hidden="true">
                  <line
                    x1={xs(-3.2)}
                    x2={xs(3.2)}
                    y1={ys(m - 3.2 * s)}
                    y2={ys(m + 3.2 * s)}
                    stroke={DATA_COLORS.text}
                    strokeWidth={2}
                  />
                  {x.map((v, i) => (
                    <circle
                      key={i}
                      cx={xs(theoretical[i] ?? 0)}
                      cy={ys(v)}
                      r={3}
                      fill={DATA_COLORS.primary}
                      fillOpacity={0.75}
                    />
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Proporción de rechazos al 5 % de cada prueba tras ${sim.studies} muestras.`}
          aspect={0.85}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const xb = scaleLinear()
              .domain([0, TESTS.length])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const w = (xb(1) - xb(0)) * 0.7;
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Proporción de rechazos"
                />
                <g aria-hidden="true">
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(ALPHA)}
                    y2={y(ALPHA)}
                    stroke={DATA_COLORS.negative}
                    strokeDasharray="5 4"
                  />
                  {TESTS.map((t, i) => {
                    const r = Number.isFinite(rate(t.id)) ? rate(t.id) : 0;
                    return (
                      <rect
                        key={t.id}
                        x={xb(i) + (xb(1) - xb(0) - w) / 2}
                        width={w}
                        y={y(r)}
                        height={y(0) - y(r)}
                        fill={t.id === highlight ? DATA_COLORS.negative : seriesColor(i)}
                        opacity={0.85}
                      />
                    );
                  })}
                  {TESTS.map((t, i) => (
                    <text
                      key={t.id}
                      x={xb(i + 0.5)}
                      y={box.inner.top + box.inner.height + 16}
                      textAnchor="middle"
                      className={styles.chartLabel}
                    >
                      {['SW', 'KS', 'Lill', 'AD', 'JB'][i]}
                    </text>
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
