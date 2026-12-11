import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { cohenD } from '../../../lib/inference/tests.ts';
import { mean } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './HypothesisTestViz.module.css';

const MAX_STUDIES = 600;
const STEPS_PER_SECOND = 8;
const BINS = 30;
const CURVE_POINTS = 200;

const standard = normal(0, 1);

interface Sim {
  ds: number[];
  gs: number[];
}

interface EffectViewProps {
  title: string;
  d: number;
  n: number;
  seed: SeedState;
}

/**
 * Two normal groups whose means differ by d standard deviations, with the
 * usual translations of d into overlap and probability of superiority.
 * Repeated small studies estimate d; Cohen's d is biased upward in size with
 * small samples and Hedges' g removes most of that bias.
 */
export function EffectView({ title, d: d0, n: n0, seed }: EffectViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'd',
        label: 'Efecto verdadero',
        symbol: 'd',
        min: 0,
        max: 3,
        step: 0.05,
        default: d0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de cada grupo',
        symbol: 'n',
        min: 3,
        max: 200,
        step: 1,
        default: n0,
      },
    ],
    [d0, n0],
  );
  const parameters = useParameters(definitions);
  const d = Number(parameters.values.d);
  const n = Number(parameters.values.n);
  const overlap = 2 * standard.cdf(-Math.abs(d) / 2);
  const superiority = standard.cdf(d / Math.SQRT2);
  const u3 = standard.cdf(d);
  const [run, setRun] = useState(0);
  const runKey = `${d}|${n}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    ds: [],
    gs: [],
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const ds: number[] = [];
      const gs: number[] = [];
      for (let k = 0; k < count && prev.ds.length + ds.length < MAX_STUDIES; k += 1) {
        const x = Array.from({ length: n }, () => g.normal(d, 1));
        const y = Array.from({ length: n }, () => g.normal(0, 1));
        const r = cohenD(x, y);
        ds.push(r.d);
        gs.push(r.g);
      }
      return { ds: [...prev.ds, ...ds], gs: [...prev.gs, ...gs] };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.ds.length >= MAX_STUDIES,
  });
  const total = sim.ds.length;
  const meanD = total ? mean(sim.ds) : Number.NaN;
  const meanG = total ? mean(sim.gs) : Number.NaN;
  const lastD = sim.ds[total - 1];
  const header = `d = \\frac{\\bar{x}_1 - \\bar{x}_2}{s_p}${lastD === undefined ? '' : ` = ${formatNumber(lastD, 3)}`},\\quad g = d\\Big(1 - \\frac{3}{4(n_1 + n_2) - 9}\\Big),\\quad \\text{traslape} = 2\\Phi(-|d|/2) = ${formatNumber(overlap, 3)},\\quad P(X_1 > X_2) = \\Phi(d/\\sqrt{2}) = ${formatNumber(superiority, 3)}`;
  const description =
    `Dos grupos normales separados por ${formatNumber(d, 2)} desviaciones: traslape ${formatNumber(overlap, 3)}, probabilidad de superioridad ${formatNumber(superiority, 3)}. ` +
    `Con ${total} estudios de ${n} por grupo, la media de d estimada es ${formatNumber(meanD, 3)} y la de g, ${formatNumber(meanG, 3)}.`;
  const xs = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => -4 + ((d + 8) * i) / CURVE_POINTS);
  const dLo = Math.min(-0.5, d - 2.5);
  const dHi = d + 2.5;
  const counts = Array.from({ length: BINS }, () => 0);
  for (const v of sim.ds) {
    const i = Math.floor(((v - dLo) / (dHi - dLo)) * BINS);
    if (i >= 0 && i < BINS) counts[i] = (counts[i] ?? 0) + 1;
  }
  const maxCount = Math.max(1, ...counts);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Traslape de las distribuciones', value: formatNumber(overlap, 3) },
        { label: 'Probabilidad de superioridad', value: formatNumber(superiority, 3) },
        { label: 'U3 de Cohen', value: formatNumber(u3, 3) },
        {
          label: 'Media de d estimada',
          value: formatNumber(meanD, 3),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Media de g de Hedges',
          value: formatNumber(meanG, 3),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Grupo de control', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Grupo tratado', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Histograma de d estimada', color: DATA_COLORS.secondary },
        { label: 'Efecto verdadero', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Dos distribuciones con efecto ${formatNumber(d, 2)}.`}
          aspect={0.75}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 12, right: 16, bottom: 46, left: 20 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([-4, d + 4])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 0.45])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const base = y(0);
            const minCurve = xs.map(
              (v) => `${x(v)},${y(Math.min(standard.pdf(v), standard.pdf(v - d)))}`,
            );
            return (
              <g>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={6}
                  label="Valor estandarizado"
                />
                <g aria-hidden="true">
                  <polygon
                    points={[
                      `${x(xs[0] ?? -4)},${base}`,
                      ...minCurve,
                      `${x(xs[xs.length - 1] ?? d + 4)},${base}`,
                    ].join(' ')}
                    fill={DATA_COLORS.neutral}
                    opacity={0.4}
                  />
                  <polyline
                    points={xs.map((v) => `${x(v)},${y(standard.pdf(v))}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={2.5}
                  />
                  <polyline
                    points={xs.map((v) => `${x(v)},${y(standard.pdf(v - d))}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={2.5}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Histograma de ${total} estimaciones de d con grupos de ${n}.`}
          aspect={0.75}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 12, right: 16, bottom: 46, left: 44 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([dLo, dHi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, maxCount * 1.1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const w = (dHi - dLo) / BINS;
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="Estudios"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="d estimada"
                />
                <g aria-hidden="true">
                  {counts.map((c, i) => (
                    <rect
                      key={i}
                      x={x(dLo + i * w) + 0.5}
                      width={Math.max(0, x(dLo + w) - x(dLo) - 1)}
                      y={y(c)}
                      height={y(0) - y(c)}
                      fill={DATA_COLORS.secondary}
                      opacity={0.75}
                    />
                  ))}
                  <line
                    x1={x(d)}
                    x2={x(d)}
                    y1={box.inner.top}
                    y2={box.inner.top + box.inner.height}
                    stroke={DATA_COLORS.highlight}
                    strokeDasharray="5 3"
                    strokeWidth={2}
                  />
                  {total > 0 && (
                    <line
                      x1={x(meanG)}
                      x2={x(meanG)}
                      y1={box.inner.top}
                      y2={box.inner.top + box.inner.height}
                      stroke={DATA_COLORS.tertiary}
                      strokeWidth={2}
                    />
                  )}
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
