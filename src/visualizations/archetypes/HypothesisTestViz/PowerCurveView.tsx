import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { zPower, type Alternative } from '../../../lib/inference/tests.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ALTERNATIVE_OPTIONS } from './shared.ts';

const EFFECT_LIMIT = 1.5;
const SWEEP = 60;
const STEPS_PER_SECOND = 8;
const CURVE_POINTS = 200;
const MULTIPLIERS = [1, 2, 4];
const TARGET_POWER = 0.8;

const standard = normal(0, 1);

interface PowerCurveViewProps {
  title: string;
  n: number;
  alpha: number;
  alternative: Alternative;
}

/**
 * Power of a z test as a function of the true standardized effect, for a
 * sample size and for twice and four times as many observations. Every
 * curve passes through alpha at zero effect; larger samples make the curve
 * rise faster toward 1.
 */
export function PowerCurveView({ title, n: n0, alpha: a0, alternative: t0 }: PowerCurveViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra base',
        symbol: 'n',
        min: 2,
        max: 200,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'alpha',
        label: 'Nivel de significancia',
        symbol: 'α',
        min: 0.005,
        max: 0.2,
        step: 0.005,
        default: a0,
        digits: 3,
      },
      {
        type: 'select',
        key: 'tails',
        label: 'Hipótesis alternativa',
        options: ALTERNATIVE_OPTIONS,
        default: t0,
      },
    ],
    [n0, a0, t0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const alpha = Number(parameters.values.alpha);
  const tails = String(parameters.values.tails) as Alternative;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${n}|${alpha}|${tails}|${run}`, () =>
    reducedMotion ? SWEEP : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP,
  });
  const effect = -EFFECT_LIMIT + (2 * EFFECT_LIMIT * step) / SWEEP;
  const sizes = MULTIPLIERS.map((m) => m * n);
  const powers = sizes.map((m) => zPower(effect, m, alpha, tails));
  const zAlpha = standard.quantile(1 - (tails === 'dos-colas' ? alpha / 2 : alpha));
  const zBeta = standard.quantile(TARGET_POWER);
  const needed =
    Math.abs(effect) > 1e-9
      ? Math.ceil(((zAlpha + zBeta) / Math.abs(effect)) ** 2)
      : Number.POSITIVE_INFINITY;
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => -EFFECT_LIMIT + (2 * EFFECT_LIMIT * i) / CURVE_POINTS,
  );
  const header = `\\delta = ${formatNumber(effect, 2)}:\\quad 1 - \\beta(\\delta) = ${sizes.map((m, i) => `${formatNumber(powers[i] ?? 0, 3)}\\ (n = ${m})`).join(',\\ ')},\\quad n_{80\\%} = \\Big(\\frac{z_{1-\\alpha${tails === 'dos-colas' ? '/2' : ''}} + z_{0.8}}{\\delta}\\Big)^2 = ${Number.isFinite(needed) ? needed : '\\infty'}`;
  const description =
    `Curvas de potencia de una prueba z con alfa ${formatNumber(alpha, 3)} para n = ${sizes.join(', ')}. ` +
    `Con efecto ${formatNumber(effect, 2)} la potencia es ${powers.map((p) => formatNumber(p, 3)).join(', ')}; para 80 % de potencia hacen falta ${Number.isFinite(needed) ? needed : 'infinitas'} observaciones.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Efecto δ', value: formatNumber(effect, 2) },
        ...sizes.map((m, i) => ({
          label: `Potencia con n = ${m}`,
          value: formatNumber(powers[i] ?? 0, 3),
          color: seriesColor(i),
        })),
        { label: 'n para 80 % de potencia', value: Number.isFinite(needed) ? String(needed) : '∞' },
      ]}
      legend={[
        ...sizes.map((m, i) => ({
          label: `n = ${m}`,
          color: seriesColor(i),
          shape: 'line' as const,
        })),
        { label: 'Nivel α', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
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
            .domain([-EFFECT_LIMIT, EFFECT_LIMIT])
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
                ticks={7}
                label="Efecto verdadero δ"
              />
              <g aria-hidden="true">
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(alpha)}
                  y2={y(alpha)}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="5 4"
                />
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(TARGET_POWER)}
                  y2={y(TARGET_POWER)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="2 4"
                />
                {sizes.map((m, i) => (
                  <polyline
                    key={m}
                    points={xs.map((d) => `${x(d)},${y(zPower(d, m, alpha, tails))}`).join(' ')}
                    fill="none"
                    stroke={seriesColor(i)}
                    strokeWidth={2.5}
                  />
                ))}
                <line
                  x1={x(effect)}
                  x2={x(effect)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="4 3"
                />
                {sizes.map((m, i) => (
                  <circle
                    key={m}
                    cx={x(effect)}
                    cy={y(powers[i] ?? 0)}
                    r={5}
                    fill={seriesColor(i)}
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
