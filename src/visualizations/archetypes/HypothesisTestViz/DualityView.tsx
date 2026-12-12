import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber, texExponents } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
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

const SWEEP = 60;
const STEPS_PER_SECOND = 6;
const CURVE_POINTS = 200;
const SPAN_SE = 5;

const standard = normal(0, 1);

interface DualityViewProps {
  title: string;
  n: number;
  mu: number;
  sigma: number;
  level: number;
  seed: SeedState;
}

/**
 * One fixed sample and a sweep over hypothesized means mu0. For each mu0 the
 * null distribution of the sample mean is drawn with its rejection region;
 * the test rejects exactly when mu0 falls outside the confidence interval,
 * so the interval is the set of mu0 that are not rejected.
 */
export function DualityView({ title, n: n0, mu, sigma, level: l0, seed }: DualityViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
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
    [n0, l0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const level = Number(parameters.values.level);
  const alpha = 1 - level;
  const xbar = useMemo(() => {
    const random = new Random(seed.seed);
    return mean(Array.from({ length: n }, () => random.normal(mu, sigma)));
  }, [seed.seed, n, mu, sigma]);
  const se = sigma / Math.sqrt(n);
  const z = standard.quantile(1 - alpha / 2);
  const ciLo = xbar - z * se;
  const ciHi = xbar + z * se;
  const lo = xbar - SPAN_SE * se;
  const hi = xbar + SPAN_SE * se;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${seed.seed}|${n}|${level}|${run}`, () =>
    reducedMotion ? SWEEP : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP,
  });
  const mu0 = lo + ((hi - lo) * step) / SWEEP;
  const zObs = (xbar - mu0) / se;
  const p = 2 * (1 - standard.cdf(Math.abs(zObs)));
  const rejected = p < alpha;
  const inside = mu0 >= ciLo && mu0 <= ciHi;
  const header = `\\mu_0 = ${formatNumber(mu0, 2)}:\\quad z = \\frac{${formatNumber(xbar, 2)} - ${formatNumber(mu0, 2)}}{${formatNumber(se, 3)}} = ${formatNumber(zObs, 2)},\\ p = ${formatNumber(p, 4)}\\ ${rejected ? '<' : '\\ge'}\\ \\alpha = ${formatNumber(alpha, 2)}\\quad\\Longleftrightarrow\\quad \\mu_0 ${inside ? '\\in' : '\\notin'} (${formatNumber(ciLo, 2)},\\ ${formatNumber(ciHi, 2)})`;
  const description =
    `Muestra de ${n} datos con media ${formatNumber(xbar, 2)} e intervalo al ${formatNumber(100 * level, 0)} % de ${formatNumber(ciLo, 2)} a ${formatNumber(ciHi, 2)}. ` +
    `Para mu0 = ${formatNumber(mu0, 2)} el valor p es ${formatNumber(p, 4)}: la prueba ${rejected ? 'rechaza' : 'no rechaza'} y mu0 está ${inside ? 'dentro' : 'fuera'} del intervalo.`;
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Media muestral', value: formatNumber(xbar, 3) },
        {
          label: 'Intervalo de confianza',
          value: `${formatNumber(ciLo, 2)} a ${formatNumber(ciHi, 2)}`,
          color: DATA_COLORS.tertiary,
        },
        { label: 'μ₀ probada', value: formatNumber(mu0, 2) },
        {
          label: 'Valor p',
          value: formatNumber(p, 4),
          color: rejected ? DATA_COLORS.negative : undefined,
        },
        { label: 'Decisión', value: rejected ? 'rechazar H₀' : 'no rechazar H₀' },
      ]}
      legend={[
        {
          label: 'Distribución de la media bajo H₀: μ = μ₀',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Región de rechazo', color: DATA_COLORS.negative },
        { label: 'Media muestral', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Intervalo de confianza', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={texExponents(header)} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 30, right: 20, bottom: 46, left: 20 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width])
            .clamp(true);
          const y = scaleLinear()
            .domain([0, 0.45 / se])
            .range([box.inner.top + box.inner.height, box.inner.top + 20]);
          const dens = (v: number) => standard.pdf((v - mu0) / se) / se;
          const base = y(0);
          const tail = (keep: (v: number) => boolean) => {
            const pts = xs.filter(keep);
            if (pts.length < 2) return '';
            return [
              `${x(pts[0] ?? 0)},${base}`,
              ...pts.map((v) => `${x(v)},${y(dens(v))}`),
              `${x(pts[pts.length - 1] ?? 0)},${base}`,
            ].join(' ');
          };
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={7}
                label="Media"
              />
              <g aria-hidden="true">
                <polygon
                  points={tail((v) => v <= mu0 - z * se)}
                  fill={DATA_COLORS.negative}
                  opacity={0.5}
                />
                <polygon
                  points={tail((v) => v >= mu0 + z * se)}
                  fill={DATA_COLORS.negative}
                  opacity={0.5}
                />
                <polyline
                  points={xs.map((v) => `${x(v)},${y(dens(v))}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={2.5}
                />
                <line
                  x1={x(xbar)}
                  x2={x(xbar)}
                  y1={box.inner.top + 14}
                  y2={base}
                  stroke={DATA_COLORS.text}
                  strokeWidth={2}
                />
                <line
                  x1={x(ciLo)}
                  x2={x(ciHi)}
                  y1={box.inner.top + 4}
                  y2={box.inner.top + 4}
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={6}
                />
                <circle
                  cx={x(mu0)}
                  cy={box.inner.top + 4}
                  r={7}
                  fill={inside ? DATA_COLORS.tertiary : DATA_COLORS.negative}
                  stroke={DATA_COLORS.text}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
