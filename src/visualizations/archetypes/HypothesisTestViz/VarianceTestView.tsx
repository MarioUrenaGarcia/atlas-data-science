import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { bartlettTest, fTest, leveneTest } from '../../../lib/inference/tests.ts';
import type { Random } from '../../../lib/random/index.ts';
import { standardDeviation } from '../../../lib/stats/index.ts';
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

export type VarianceTest = 'f' | 'levene' | 'bartlett';

const MAX_STUDIES = 500;
const STEPS_PER_SECOND = 6;
const ALPHA = 0.05;
const TESTS: { id: VarianceTest; label: string }[] = [
  { id: 'f', label: 'F (primer y último grupo)' },
  { id: 'levene', label: 'Levene (Brown-Forsythe)' },
  { id: 'bartlett', label: 'Bartlett' },
];
const SHAPES = [
  { value: 'normal', label: 'Normal' },
  { value: 'colas-pesadas', label: 'Colas pesadas (t con 3 grados)' },
  { value: 'asimetrica', label: 'Asimétrica (exponencial)' },
];

function draw(g: Random, shape: string, sigma: number): number {
  if (shape === 'colas-pesadas')
    return (sigma * g.normal(0, 1)) / Math.sqrt(g.gamma(1.5, 0.5) / 3) / Math.sqrt(3);
  if (shape === 'asimetrica') return sigma * (g.exponential(1) - 1);
  return g.normal(0, sigma);
}

interface Sim {
  groups: number[][];
  studies: number;
  rejections: Record<VarianceTest, number>;
}

interface VarianceTestViewProps {
  title: string;
  groups: number;
  n: number;
  ratio: number;
  shape: string;
  highlight: VarianceTest;
  seed: SeedState;
}

/**
 * Groups with equal or different spreads are compared with the F test,
 * Levene's test and Bartlett's test. With normal data and equal variances
 * all three reject about 5 % of the time; with heavy tails or skewness the F
 * and Bartlett tests reject far too often, while Levene's test, based on
 * absolute deviations from the median, keeps close to its level.
 */
export function VarianceTestView({
  title,
  groups: k0,
  n: n0,
  ratio: r0,
  shape: s0,
  highlight,
  seed,
}: VarianceTestViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      { type: 'select', key: 'shape', label: 'Población', options: SHAPES, default: s0 },
      {
        type: 'number',
        key: 'ratio',
        label: 'Desviación del último grupo entre la de los demás',
        symbol: 'r',
        min: 1,
        max: 4,
        step: 0.1,
        default: r0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'k',
        label: 'Número de grupos',
        symbol: 'k',
        min: 2,
        max: 5,
        step: 1,
        default: k0,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de cada grupo',
        symbol: 'n',
        min: 5,
        max: 100,
        step: 1,
        default: n0,
      },
    ],
    [s0, r0, k0, n0],
  );
  const parameters = useParameters(definitions);
  const shape = String(parameters.values.shape);
  const ratio = Number(parameters.values.ratio);
  const k = Number(parameters.values.k);
  const n = Number(parameters.values.n);
  const [run, setRun] = useState(0);
  const runKey = `${shape}|${ratio}|${k}|${n}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    groups: [],
    studies: 0,
    rejections: { f: 0, levene: 0, bartlett: 0 },
  }));
  const step = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let c = 0; c < count && next.studies < MAX_STUDIES; c += 1) {
        // The last group carries the larger spread; the F test compares it with the first group.
        const groups = Array.from({ length: k }, (_, j) =>
          Array.from({ length: n }, () => draw(g, shape, j === k - 1 ? ratio : 1)),
        );
        const rejections = { ...next.rejections };
        if (fTest(groups[0] ?? [], groups[k - 1] ?? []).pValue < ALPHA) rejections.f += 1;
        if (leveneTest(groups).pValue < ALPHA) rejections.levene += 1;
        if (bartlettTest(groups).pValue < ALPHA) rejections.bartlett += 1;
        next = { groups, studies: next.studies + 1, rejections };
      }
      return next;
    });
  };
  const playback = usePlayback({
    step: () => step(1),
    stepMany: step,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.studies >= MAX_STUDIES,
  });
  const rate = (t: VarianceTest) => (sim.studies ? sim.rejections[t] / sim.studies : Number.NaN);
  const sds = sim.groups.map((g) => standardDeviation(g));
  const truthLabel = Math.abs(ratio - 1) < 1e-9 ? 'error tipo I' : 'potencia';
  const header = `\\text{desviaciones muestrales: } ${sds.length ? sds.map((s) => formatNumber(s, 2)).join(',\\ ') : '\\text{(ninguna)}'},\\quad \\text{rechazos al 5 \\%: F } ${formatNumber(rate('f'), 3)},\\ \\text{Levene } ${formatNumber(rate('levene'), 3)},\\ \\text{Bartlett } ${formatNumber(rate('bartlett'), 3)}`;
  const description =
    `${k} grupos de ${n} datos, población ${shape}, razón de desviaciones ${formatNumber(ratio, 1)}. Tras ${sim.studies} estudios, la proporción de rechazos (${truthLabel}) es ` +
    TESTS.map((t) => `${t.label} ${formatNumber(rate(t.id), 3)}`).join('; ') +
    '.';
  const values = sim.groups.flat();
  const lim = values.length ? Math.max(...values.map(Math.abs)) + 0.5 : 4;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Estudios', value: String(sim.studies) },
        ...TESTS.map((t, i) => ({
          label: `${t.label}: proporción de rechazos`,
          value: sim.studies ? formatNumber(rate(t.id), 3) : 'no definido',
          color: t.id === highlight ? DATA_COLORS.negative : seriesColor(i),
        })),
      ]}
      legend={[
        { label: 'Datos de cada grupo', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Proporción de rechazos por prueba', color: DATA_COLORS.secondary },
        { label: 'Nivel 0.05', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Datos del último estudio. ${description}`}
          aspect={0.85}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const y = scaleLinear()
              .domain([-lim, lim])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            const colW = box.inner.width / Math.max(1, k);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Valor"
                />
                <g aria-hidden="true">
                  {sim.groups.map((g, j) => (
                    <g key={j}>
                      {g.map((v, i) => (
                        <circle
                          key={i}
                          cx={box.inner.left + colW * (j + 0.5) + ((i % 9) - 4) * 2.5}
                          cy={y(v)}
                          r={2.5}
                          fill={seriesColor(j)}
                          fillOpacity={0.7}
                        />
                      ))}
                    </g>
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Proporción de rechazos al 5 % de cada prueba tras ${sim.studies} estudios.`}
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
            const w = (xb(1) - xb(0)) * 0.6;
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
                      {['F', 'Levene', 'Bartlett'][i]}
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
