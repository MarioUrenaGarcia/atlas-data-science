import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { proportionCoverage, type ProportionMethod } from '../../../lib/inference/intervals.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './IntervalCoverage.module.css';
import type { ModeSpec, Replicate, Values } from './modes.ts';

const MAX_REPLICATES = 500;
const SHOWN = 50;
const STEPS_PER_SECOND = 8;
const CURVE_POINTS = 99;

interface Sim {
  replicates: Replicate[];
  covered: number;
  widthTotal: number;
}

interface CoverageViewProps {
  title: string;
  spec: ModeSpec;
  /** Draw the exact coverage of a proportion method as a function of p. */
  proportionCurve: boolean;
  seed: SeedState;
}

/**
 * Intervals from repeated samples, stacked with the newest on top. Each one
 * either contains its target or not; the running share that do is the
 * coverage, which should approach the nominal level when the method's
 * assumptions hold.
 */
export function CoverageView({ title, spec, proportionCurve, seed }: CoverageViewProps) {
  const parameters = useParameters(spec.definitions);
  const values = parameters.values as Values;
  const key = JSON.stringify(values);
  const [run, setRun] = useState(0);
  const runKey = `${key}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    replicates: [],
    covered: 0,
    widthTotal: 0,
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const fresh: Replicate[] = [];
      let covered = prev.covered;
      let widthTotal = prev.widthTotal;
      for (let k = 0; k < count && prev.replicates.length + fresh.length < MAX_REPLICATES; k += 1) {
        const r = spec.replicate(values, g);
        fresh.push(r);
        if (r.covered) covered += 1;
        widthTotal += r.upper - r.lower;
      }
      return { replicates: [...prev.replicates, ...fresh], covered, widthTotal };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.replicates.length >= MAX_REPLICATES,
  });
  const total = sim.replicates.length;
  const coverage = total ? sim.covered / total : Number.NaN;
  const nominal = spec.nominal(values);
  const last = sim.replicates[total - 1];
  const recent = sim.replicates.slice(-SHOWN).reverse();
  const truth = spec.truth(values);
  const [lo, hi] = spec.domain(values);
  const header = last
    ? `${last.tex},\\quad \\text{cobertura} = \\frac{${sim.covered}}{${total}} = ${formatNumber(coverage, 3)}`
    : `\\text{cobertura nominal} = ${formatNumber(nominal, 2)}`;
  const description =
    `${total} ${spec.describe(values)}. ` +
    (total
      ? `Cubrieron su objetivo ${sim.covered}, una cobertura de ${formatNumber(100 * coverage, 1)} % frente al nominal de ${formatNumber(100 * nominal, 0)} %; ancho medio ${formatNumber(sim.widthTotal / total, 3)}.`
      : 'Todavía no hay intervalos.');
  const curveN = Number(values.n);
  const curveLevel = Number(values.level);
  const curveMethod = String(values.method) as ProportionMethod;
  const curve = useMemo(() => {
    if (!proportionCurve) return [];
    return Array.from({ length: CURVE_POINTS }, (_, i) => {
      const p = 0.01 + (0.98 * i) / (CURVE_POINTS - 1);
      return { p, c: proportionCoverage(p, curveN, curveLevel, curveMethod) };
    });
  }, [proportionCurve, curveN, curveLevel, curveMethod]);

  const stack = (
    <ChartSvg
      label={description}
      aspect={0.75}
      minHeight={260}
      maxHeight={440}
      margins={{ top: 12, right: 16, bottom: 46, left: 16 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain([lo, hi])
          .range([box.inner.left, box.inner.left + box.inner.width])
          .clamp(true);
        const rowH = box.inner.height / SHOWN;
        return (
          <g>
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={6}
              label={spec.axisLabel}
            />
            <g aria-hidden="true">
              {recent.map((r, i) => {
                const yy = box.inner.top + (i + 0.5) * rowH;
                const color = r.covered ? DATA_COLORS.primary : DATA_COLORS.negative;
                return (
                  <g key={total - i}>
                    <line
                      x1={x(r.lower)}
                      x2={x(r.upper)}
                      y1={yy}
                      y2={yy}
                      stroke={color}
                      strokeWidth={Math.max(1.5, rowH * 0.55)}
                      strokeOpacity={i === 0 ? 1 : 0.8}
                    />
                    <circle
                      cx={x(r.center)}
                      cy={yy}
                      r={Math.max(1.5, rowH * 0.35)}
                      fill={DATA_COLORS.text}
                    />
                    {truth === undefined && (
                      <circle
                        cx={x(r.target)}
                        cy={yy}
                        r={Math.max(2, rowH * 0.45)}
                        fill="none"
                        stroke={DATA_COLORS.highlight}
                        strokeWidth={1.5}
                      />
                    )}
                  </g>
                );
              })}
              {truth !== undefined && (
                <line
                  x1={x(truth)}
                  x2={x(truth)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                />
              )}
            </g>
          </g>
        );
      }}
    </ChartSvg>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Intervalos', value: String(total) },
        { label: 'Cubren su objetivo', value: String(sim.covered), color: DATA_COLORS.primary },
        { label: 'No lo cubren', value: String(total - sim.covered), color: DATA_COLORS.negative },
        {
          label: 'Cobertura observada',
          value: total ? `${formatNumber(100 * coverage, 1)} %` : 'no definido',
        },
        { label: 'Cobertura nominal', value: `${formatNumber(100 * nominal, 0)} %` },
        {
          label: 'Ancho medio',
          value: total ? formatNumber(sim.widthTotal / total, 3) : 'no definido',
        },
      ]}
      legend={[
        { label: 'Intervalo que cubre', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Intervalo que no cubre', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Estimación puntual', color: DATA_COLORS.text, shape: 'circle' },
        truth === undefined
          ? {
              label: 'Observación nueva que se busca cubrir',
              color: DATA_COLORS.highlight,
              shape: 'circle',
            }
          : { label: 'Valor verdadero', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {proportionCurve ? (
        <div className={styles.pair}>
          {stack}
          <ChartSvg
            label={`Cobertura exacta del método para cada proporción verdadera, con n = ${String(values.n)}.`}
            aspect={0.75}
            minHeight={260}
            maxHeight={440}
            margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
          >
            {(box) => {
              const x = scaleLinear()
                .domain([0, 1])
                .range([box.inner.left, box.inner.left + box.inner.width]);
              const y = scaleLinear()
                .domain([0.5, 1])
                .range([box.inner.top + box.inner.height, box.inner.top])
                .clamp(true);
              const p = Number(values.p);
              const here = curve.reduce(
                (best, q) => (Math.abs(q.p - p) < Math.abs(best.p - p) ? q : best),
                curve[0] ?? { p, c: 0 },
              );
              return (
                <g>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={box.inner.left}
                    gridLength={box.inner.width}
                    ticks={5}
                    label="Cobertura exacta"
                  />
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={box.inner.top + box.inner.height}
                    ticks={5}
                    label="Proporción verdadera p"
                  />
                  <g aria-hidden="true">
                    <line
                      x1={box.inner.left}
                      x2={box.inner.left + box.inner.width}
                      y1={y(nominal)}
                      y2={y(nominal)}
                      stroke={DATA_COLORS.muted}
                      strokeDasharray="5 4"
                    />
                    <polyline
                      points={curve.map((q) => `${x(q.p)},${y(q.c)}`).join(' ')}
                      fill="none"
                      stroke={DATA_COLORS.tertiary}
                      strokeWidth={1.5}
                    />
                    <circle cx={x(here.p)} cy={y(here.c)} r={6} fill={DATA_COLORS.highlight} />
                  </g>
                </g>
              );
            }}
          </ChartSvg>
        </div>
      ) : (
        stack
      )}
    </VizFrame>
  );
}
