import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { seriesColor, DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const SWEEP = 50;
const STEPS_PER_SECOND = 6;
const ALPHA_MAX = 0.3;
const CURVE_POINTS = 200;
/** Asymptotic efficiency of the median relative to the mean for normal data. */
const MEDIAN_EFFICIENCY = 2 / Math.PI;

const standard = normal(0, 1);

interface Competitor {
  label: string;
  power: (alpha: number, shift: number, delta: number) => number;
}

const COMPETITORS: Competitor[] = [
  {
    label: 'Razón de verosimilitudes (media, una cola)',
    power: (a, s) => 1 - standard.cdf(standard.quantile(1 - a) - s),
  },
  {
    label: 'Media, dos colas',
    power: (a, s) => {
      const z = standard.quantile(1 - a / 2);
      return 1 - standard.cdf(z - s) + standard.cdf(-z - s);
    },
  },
  {
    label: 'Mediana, una cola (aproximada)',
    power: (a, s) => 1 - standard.cdf(standard.quantile(1 - a) - s * Math.sqrt(MEDIAN_EFFICIENCY)),
  },
  {
    label: 'Solo la primera observación',
    power: (a, _s, d) => 1 - standard.cdf(standard.quantile(1 - a) - d),
  },
];

interface NeymanPearsonViewProps {
  title: string;
  delta: number;
  n: number;
}

/**
 * Power as a function of the significance level for testing mu = 0 against
 * the single alternative mu = delta with normal data. The likelihood ratio
 * test, which rejects for large sample means, has the highest power at every
 * level, as the Neyman-Pearson lemma guarantees; any other test at the same
 * level lies below it.
 */
export function NeymanPearsonView({ title, delta: d0, n: n0 }: NeymanPearsonViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'delta',
        label: 'Media bajo H₁',
        symbol: 'δ',
        min: 0.05,
        max: 2,
        step: 0.05,
        default: d0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 1,
        max: 100,
        step: 1,
        default: n0,
      },
    ],
    [d0, n0],
  );
  const parameters = useParameters(definitions);
  const delta = Number(parameters.values.delta);
  const n = Number(parameters.values.n);
  const shift = delta * Math.sqrt(n);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${delta}|${n}|${run}`, () =>
    reducedMotion ? SWEEP : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP,
  });
  const alpha = 0.005 + ((ALPHA_MAX - 0.005) * step) / SWEEP;
  const powers = COMPETITORS.map((c) => c.power(alpha, shift, delta));
  const c = standard.quantile(1 - alpha) / Math.sqrt(n);
  const header = `\\Lambda(\\mathbf{x}) = \\frac{L(\\delta)}{L(0)} = e^{n\\delta\\bar{x} - n\\delta^2/2} > k \\iff \\bar{x} > c = \\frac{z_{1-\\alpha}}{\\sqrt{n}} = ${formatNumber(c, 3)},\\quad \\alpha = ${formatNumber(alpha, 3)},\\quad 1 - \\beta = ${formatNumber(powers[0] ?? 0, 3)}`;
  const description =
    `Prueba de mu = 0 contra mu = ${formatNumber(delta, 2)} con ${n} observaciones normales. Con alfa ${formatNumber(alpha, 3)}, ` +
    COMPETITORS.map(
      (t, i) => `${t.label.toLowerCase()}: potencia ${formatNumber(powers[i] ?? 0, 3)}`,
    ).join('; ') +
    '.';
  const alphas = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => 0.001 + ((ALPHA_MAX - 0.001) * i) / CURVE_POINTS,
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Nivel α', value: formatNumber(alpha, 3) },
        ...COMPETITORS.map((t, i) => ({
          label: t.label,
          value: formatNumber(powers[i] ?? 0, 3),
          color: seriesColor(i),
        })),
      ]}
      legend={COMPETITORS.map((t, i) => ({
        label: t.label,
        color: seriesColor(i),
        shape: 'line' as const,
      }))}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 20, bottom: 46, left: 52 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, ALPHA_MAX])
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
                label="Potencia"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label="Nivel de significancia α"
              />
              <g aria-hidden="true">
                <line
                  x1={x(0)}
                  y1={y(0)}
                  x2={x(ALPHA_MAX)}
                  y2={y(ALPHA_MAX)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 4"
                />
                {COMPETITORS.map((t, i) => (
                  <polyline
                    key={t.label}
                    points={alphas.map((a) => `${x(a)},${y(t.power(a, shift, delta))}`).join(' ')}
                    fill="none"
                    stroke={seriesColor(i)}
                    strokeWidth={i === 0 ? 3.5 : 2}
                  />
                ))}
                <line
                  x1={x(alpha)}
                  x2={x(alpha)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="4 3"
                />
                {powers.map((p, i) => (
                  <circle key={i} cx={x(alpha)} cy={y(p)} r={5} fill={seriesColor(i)} />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
