import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { chiSquare } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { zCritical } from '../../../lib/inference/intervals.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const MAX_REPLICATES = 500;
const STEPS_PER_SECOND = 6;
const ELLIPSE_POINTS = 90;
const SHOWN_CENTERS = 150;

interface Center {
  x: number;
  y: number;
  inEllipse: boolean;
  inRectangle: boolean;
}

interface Sim {
  centers: Center[];
  ellipse: number;
  rectangle: number;
}

interface RegionViewProps {
  title: string;
  n: number;
  rho: number;
  level: number;
  seed: SeedState;
}

/**
 * Joint confidence region for the mean of a bivariate normal with known
 * unit variances and correlation rho. The ellipse based on the chi-square
 * with 2 degrees of freedom has the nominal joint coverage; the rectangle
 * formed by two separate intervals covers both means less often.
 */
export function RegionView({ title, n: n0, rho: r0, level: l0, seed }: RegionViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'rho',
        label: 'Correlación',
        symbol: 'ρ',
        min: -0.9,
        max: 0.9,
        step: 0.1,
        default: r0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 2,
        max: 200,
        step: 1,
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
    [n0, r0, l0],
  );
  const parameters = useParameters(definitions);
  const rho = Number(parameters.values.rho);
  const n = Number(parameters.values.n);
  const level = Number(parameters.values.level);
  const c = chiSquare(2).quantile(level);
  const z = zCritical(level);
  const se = 1 / Math.sqrt(n);
  const [run, setRun] = useState(0);
  const runKey = `${rho}|${n}|${level}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    centers: [],
    ellipse: 0,
    rectangle: 0,
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const fresh: Center[] = [];
      let e = prev.ellipse;
      let r = prev.rectangle;
      for (let k = 0; k < count && prev.centers.length + fresh.length < MAX_REPLICATES; k += 1) {
        // The mean of n pairs is bivariate normal with covariance Sigma / n.
        const u = g.normal(0, 1);
        const v = g.normal(0, 1);
        const x = se * u;
        const y = se * (rho * u + Math.sqrt(1 - rho * rho) * v);
        const q = (n * (x * x - 2 * rho * x * y + y * y)) / (1 - rho * rho);
        const inEllipse = q <= c;
        const inRectangle = Math.abs(x) <= z * se && Math.abs(y) <= z * se;
        fresh.push({ x, y, inEllipse, inRectangle });
        if (inEllipse) e += 1;
        if (inRectangle) r += 1;
      }
      return { centers: [...prev.centers, ...fresh], ellipse: e, rectangle: r };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.centers.length >= MAX_REPLICATES,
  });
  const total = sim.centers.length;
  const last = sim.centers[total - 1];
  const covE = total ? sim.ellipse / total : Number.NaN;
  const covR = total ? sim.rectangle / total : Number.NaN;
  const header = `n\\,(\\bar{\\mathbf{x}} - \\boldsymbol{\\mu})^\\top \\boldsymbol{\\Sigma}^{-1}(\\bar{\\mathbf{x}} - \\boldsymbol{\\mu}) \\le \\chi^2_{2,\\,${formatNumber(level, 2)}} = ${formatNumber(c, 3)},\\quad \\text{cobertura: elipse } ${formatNumber(covE, 3)},\\ \\text{rectángulo } ${formatNumber(covR, 3)}`;
  const description =
    `Medias de ${n} pares normales con correlación ${formatNumber(rho, 1)} y media verdadera en el origen. Tras ${total} muestras, ` +
    `la elipse de confianza conjunta cubrió el origen en ${formatNumber(100 * covE, 1)} % de los casos y el rectángulo de dos intervalos separados en ${formatNumber(100 * covR, 1)} %, frente al nominal de ${formatNumber(100 * level, 0)} %.`;
  const span = 4 * se;
  // A unit circle mapped by the Cholesky factor of Sigma and scaled by sqrt(c / n).
  const ellipseAround = (cx: number, cy: number) =>
    Array.from({ length: ELLIPSE_POINTS + 1 }, (_, i) => {
      const t = (2 * Math.PI * i) / ELLIPSE_POINTS;
      const a = Math.cos(t);
      const b = Math.sin(t);
      const k = Math.sqrt(c / n);
      return [cx + k * a, cy + k * (rho * a + Math.sqrt(1 - rho * rho) * b)] as const;
    });

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Muestras', value: String(total) },
        {
          label: 'Cobertura de la elipse',
          value: total ? `${formatNumber(100 * covE, 1)} %` : 'no definido',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Cobertura del rectángulo',
          value: total ? `${formatNumber(100 * covR, 1)} %` : 'no definido',
          color: DATA_COLORS.secondary,
        },
        { label: 'Cobertura nominal', value: `${formatNumber(100 * level, 0)} %` },
      ]}
      legend={[
        {
          label: 'Región elíptica de la última muestra',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Rectángulo de dos intervalos', color: DATA_COLORS.secondary, shape: 'dashed' },
        {
          label: 'Medias muestrales cuya elipse cubre el origen',
          color: DATA_COLORS.neutral,
          shape: 'circle',
        },
        { label: 'Medias cuya elipse no lo cubre', color: DATA_COLORS.negative, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.8}
        minHeight={280}
        maxHeight={460}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          const side = Math.min(box.inner.width, box.inner.height);
          const left = box.inner.left + (box.inner.width - side) / 2;
          const x = scaleLinear()
            .domain([-span, span])
            .range([left, left + side]);
          const y = scaleLinear()
            .domain([-span, span])
            .range([box.inner.top + side, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                gridLength={side}
                ticks={5}
                label="Media 2"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + side}
                ticks={5}
                label="Media 1"
              />
              <g aria-hidden="true">
                {sim.centers.slice(-SHOWN_CENTERS).map((p, i) => (
                  <circle
                    key={i}
                    cx={x(p.x)}
                    cy={y(p.y)}
                    r={2.5}
                    fill={p.inEllipse ? DATA_COLORS.neutral : DATA_COLORS.negative}
                    fillOpacity={0.7}
                  />
                ))}
                {last && (
                  <>
                    <polyline
                      points={ellipseAround(last.x, last.y)
                        .map(([a, b]) => `${x(a)},${y(b)}`)
                        .join(' ')}
                      fill="none"
                      stroke={DATA_COLORS.primary}
                      strokeWidth={2.5}
                    />
                    <rect
                      x={x(last.x - z * se)}
                      y={y(last.y + z * se)}
                      width={x(last.x + z * se) - x(last.x - z * se)}
                      height={y(last.y - z * se) - y(last.y + z * se)}
                      fill="none"
                      stroke={DATA_COLORS.secondary}
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                  </>
                )}
                <circle cx={x(0)} cy={y(0)} r={6} fill={DATA_COLORS.highlight} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
