import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  jamesStein,
  jamesSteinRisk,
  mleRisk,
  squaredError,
} from '../../../lib/inference/shrinkage.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const NORM_MAX = 8;
const GRID = 24;
const REPLICATIONS = 2000;
const STEPS_PER_SECOND = 4;

interface RiskPoint {
  norm: number;
  plain: number;
  positive: number;
}

interface RiskViewProps {
  title: string;
  p: number;
  seed: SeedState;
}

/**
 * Risk, the expected total squared error, as a function of the distance of
 * the true mean vector from the origin. The observation X has risk p for
 * every mean vector; the James-Stein estimate has smaller risk everywhere
 * when p is at least 3, so X is inadmissible. The gain is largest near the
 * shrinkage target and fades far from it.
 */
export function RiskView({ title, p: p0, seed }: RiskViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'p',
        label: 'Número de medias',
        symbol: 'p',
        min: 3,
        max: 30,
        step: 1,
        default: p0,
      },
    ],
    [p0],
  );
  const parameters = useParameters(definitions);
  const p = Number(parameters.values.p);
  const points = useMemo<RiskPoint[]>(() => {
    const random = new Random(seed.seed);
    // The same noise vectors are reused at every distance (common random numbers), so the
    // simulated curve is smooth and its comparisons between distances are not blurred by noise.
    const noise = Array.from({ length: REPLICATIONS }, () =>
      Array.from({ length: p }, () => random.normal(0, 1)),
    );
    return Array.from({ length: GRID + 1 }, (_, g) => {
      const norm = (NORM_MAX * g) / GRID;
      // Risk depends only on the length of the mean vector, so it can point along the first axis.
      const truth = Array.from({ length: p }, (_, i) => (i === 0 ? norm : 0));
      // Only the gain of the positive part over plain James-Stein is simulated, with the same
      // noise for both, and it is subtracted from the exact plain risk. The difference has far
      // less Monte Carlo error than either risk alone, so the curves do not cross by noise.
      let gain = 0;
      for (const z of noise) {
        const x = truth.map((t, i) => t + (z[i] ?? 0));
        gain +=
          squaredError(jamesStein(x, 1, 0, false).estimate, truth) -
          squaredError(jamesStein(x, 1, 0, true).estimate, truth);
      }
      const plain = jamesSteinRisk(p, norm);
      return { norm, plain, positive: plain - gain / REPLICATIONS };
    });
  }, [seed.seed, p]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, setShown] = useResettableState<number>(`${seed.seed}|${p}|${run}`, () =>
    reducedMotion ? points.length : 1,
  );
  const playback = usePlayback({
    step: () => setShown((v) => Math.min(points.length, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: shown >= points.length,
  });
  const current = points[shown - 1] ?? points[0];
  const norm = current?.norm ?? 0;
  const base = mleRisk(p);
  // At the origin the James-Stein risk is exactly 2 for any p of at least 3.
  const header = `\\|\\boldsymbol{\\theta}\\| = ${formatNumber(norm, 2)}:\\quad R(\\boldsymbol{\\theta}, \\mathbf{X}) = p = ${p},\\quad R(\\boldsymbol{\\theta}, \\hat{\\boldsymbol{\\theta}}^{\\text{JS}}) = p - (p - 2)^2\\,\\mathbb{E}\\big[1/\\chi^2_p(\\|\\boldsymbol{\\theta}\\|^2)\\big] = ${formatNumber(current?.plain ?? 0, 2)},\\quad R(\\boldsymbol{\\theta}, \\hat{\\boldsymbol{\\theta}}^{\\text{JS+}}) \\approx ${formatNumber(current?.positive ?? 0, 2)}`;
  const description =
    `Riesgo para ${p} medias en función de la distancia de las medias verdaderas al origen; el de James-Stein se calcula con su fórmula exacta y el de la parte positiva le resta la ganancia simulada de recortar el factor en 0. ` +
    `En distancia ${formatNumber(norm, 2)}, el riesgo de X es ${p}, el de James-Stein ${formatNumber(current?.plain ?? 0, 2)} y el de su parte positiva ${formatNumber(current?.positive ?? 0, 2)}.`;
  const visible = points.slice(0, shown);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Distancia al origen', value: formatNumber(norm, 2) },
        { label: 'Riesgo de X', value: formatNumber(base, 2), color: DATA_COLORS.neutral },
        {
          label: 'Riesgo de James-Stein',
          value: formatNumber(current?.plain ?? 0, 2),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Riesgo de la parte positiva',
          value: formatNumber(current?.positive ?? 0, 2),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Observaciones X (riesgo p)', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'James-Stein', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'James-Stein de parte positiva', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, NORM_MAX])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, base * 1.15])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const line = (key: 'plain' | 'positive') =>
            visible.map((q) => `${x(q.norm)},${y(q[key])}`).join(' ');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Riesgo"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="Distancia ‖θ‖ de las medias verdaderas al origen"
              />
              <g aria-hidden="true">
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(base)}
                  y2={y(base)}
                  stroke={DATA_COLORS.neutral}
                  strokeWidth={3}
                />
                <polyline
                  points={line('plain')}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={2.5}
                />
                <polyline
                  points={line('positive')}
                  fill="none"
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2.5}
                  strokeDasharray="6 3"
                />
                {current && (
                  <circle cx={x(norm)} cy={y(current.plain)} r={6} fill={DATA_COLORS.primary} />
                )}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
