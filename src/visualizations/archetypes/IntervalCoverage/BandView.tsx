import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { proportionInterval } from '../../../lib/inference/intervals.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const MAX_REPLICATES = 400;
const STEPS_PER_SECOND = 4;
const X_LIMIT = 3.5;

interface Sim {
  sample: number[];
  replicates: number;
  pointwise: number;
  simultaneous: number;
}

interface BandViewProps {
  title: string;
  n: number;
  level: number;
  seed: SeedState;
}

const standard = normal(0, 1);

type Bounds = (f: number) => readonly [number, number];

/** Whether the true CDF stays inside the band around F-hat at every jump of the ECDF. */
function inside(sorted: readonly number[], bounds: Bounds): boolean {
  const n = sorted.length;
  for (let i = 0; i < n; i += 1) {
    const value = sorted[i] ?? 0;
    const truth = standard.cdf(value);
    // Just before and at each jump the empirical CDF takes the values i/n and (i+1)/n.
    for (const f of [i / n, (i + 1) / n]) {
      const [lo, hi] = bounds(f);
      if (truth < lo || truth > hi) return false;
    }
  }
  return true;
}

/**
 * Empirical CDF of a normal sample with two bands. The pointwise band covers
 * the true CDF at each fixed x with the nominal probability, but the whole
 * curve escapes it often; the Dvoretzky-Kiefer-Wolfowitz band is wider and
 * contains the entire true CDF with at least the nominal probability.
 */
export function BandView({ title, n: n0, level: l0, seed }: BandViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 5,
        max: 500,
        step: 5,
        default: n0,
      },
      {
        type: 'number',
        key: 'level',
        label: 'Nivel de confianza',
        symbol: '1 - α',
        min: 0.5,
        max: 0.99,
        step: 0.01,
        default: l0,
        digits: 2,
      },
    ],
    [n0, l0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const level = Number(parameters.values.level);
  const eps = Math.sqrt(Math.log(2 / (1 - level)) / (2 * n));
  // Wilson intervals do not collapse to a point when F-hat is 0 or 1, unlike Wald intervals.
  const pointBounds: Bounds = (f) => {
    const iv = proportionInterval(Math.round(f * n), n, level, 'wilson');
    return [iv.lower, iv.upper];
  };
  const dkwBounds: Bounds = (f) => [f - eps, f + eps];
  const [run, setRun] = useState(0);
  const runKey = `${n}|${level}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    sample: [],
    replicates: 0,
    pointwise: 0,
    simultaneous: 0,
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let k = 0; k < count && next.replicates < MAX_REPLICATES; k += 1) {
        const sample = Array.from({ length: n }, () => g.normal(0, 1)).sort((a, b) => a - b);
        next = {
          sample,
          replicates: next.replicates + 1,
          pointwise: next.pointwise + (inside(sample, pointBounds) ? 1 : 0),
          simultaneous: next.simultaneous + (inside(sample, dkwBounds) ? 1 : 0),
        };
      }
      return next;
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.replicates >= MAX_REPLICATES,
  });
  const total = sim.replicates;
  const covP = total ? sim.pointwise / total : Number.NaN;
  const covS = total ? sim.simultaneous / total : Number.NaN;
  const header = `\\hat{F}_n(x) \\pm \\varepsilon,\\ \\varepsilon = \\sqrt{\\tfrac{\\log(2/\\alpha)}{2n}} = ${formatNumber(eps, 3)},\\quad \\text{curva completa dentro: } ${formatNumber(covS, 3)}\\ \\text{(simultánea)},\\ ${formatNumber(covP, 3)}\\ \\text{(puntual)}`;
  const description =
    `Función de distribución empírica de ${n} datos normales. Tras ${total} muestras, la banda simultánea de ancho ${formatNumber(eps, 3)} contuvo toda la curva verdadera en ${formatNumber(100 * covS, 1)} % de los casos ` +
    `y la banda puntual en ${formatNumber(100 * covP, 1)} %, frente al nominal de ${formatNumber(100 * level, 0)} %.`;
  const steps = sim.sample;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Muestras', value: String(total) },
        {
          label: 'Curva completa dentro de la banda simultánea',
          value: total ? `${formatNumber(100 * covS, 1)} %` : 'no definido',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Curva completa dentro de la banda puntual',
          value: total ? `${formatNumber(100 * covP, 1)} %` : 'no definido',
          color: DATA_COLORS.secondary,
        },
        { label: 'Semiancho de la banda simultánea', value: formatNumber(eps, 3) },
      ]}
      legend={[
        { label: 'Función de distribución empírica', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Función de distribución verdadera',
          color: DATA_COLORS.highlight,
          shape: 'dashed',
        },
        { label: 'Banda simultánea (DKW)', color: DATA_COLORS.primary },
        { label: 'Banda puntual', color: DATA_COLORS.secondary },
      ]}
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
          const x = scaleLinear()
            .domain([-X_LIMIT, X_LIMIT])
            .range([box.inner.left, box.inner.left + box.inner.width])
            .clamp(true);
          const y = scaleLinear()
            .domain([0, 1])
            .range([box.inner.top + box.inner.height, box.inner.top])
            .clamp(true);
          const knots = [-X_LIMIT, ...steps, X_LIMIT];
          const levels = knots.map((_, i) =>
            Math.min(1, Math.max(0, (i === 0 ? 0 : i) / Math.max(1, steps.length))),
          );
          const band = (bounds: Bounds) => {
            const top: string[] = [];
            const bottom: string[] = [];
            for (let i = 0; i < knots.length - 1; i += 1) {
              const f = i === 0 ? 0 : (levels[i] ?? 0);
              const a = knots[i] ?? 0;
              const b = knots[i + 1] ?? 0;
              const [lo, hi] = bounds(f);
              top.push(`${x(a)},${y(hi)}`, `${x(b)},${y(hi)}`);
              bottom.unshift(`${x(b)},${y(lo)}`, `${x(a)},${y(lo)}`);
            }
            return [...top, ...bottom].join(' ');
          };
          const stepLine = knots
            .slice(0, -1)
            .flatMap((a, i) => {
              const f = i === 0 ? 0 : (levels[i] ?? 0);
              return [`${x(a)},${y(f)}`, `${x(knots[i + 1] ?? a)},${y(f)}`];
            })
            .join(' ');
          const truth = Array.from({ length: 121 }, (_, i) => {
            const v = -X_LIMIT + (2 * X_LIMIT * i) / 120;
            return `${x(v)},${y(standard.cdf(v))}`;
          }).join(' ');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="F(x)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={7}
                label="x"
              />
              <g aria-hidden="true">
                {steps.length > 0 && (
                  <>
                    <polygon points={band(dkwBounds)} fill={DATA_COLORS.primary} opacity={0.18} />
                    <polygon
                      points={band(pointBounds)}
                      fill={DATA_COLORS.secondary}
                      opacity={0.3}
                    />
                    <polyline
                      points={stepLine}
                      fill="none"
                      stroke={DATA_COLORS.text}
                      strokeWidth={2}
                    />
                  </>
                )}
                <polyline
                  points={truth}
                  fill="none"
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
