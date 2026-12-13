import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { acf, armaResiduals, fitArma, simulateArma } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const GRID = 39;
const LIMIT = 0.95;
const STAGES = [
  'Superficie de la suma de cuadrados condicional',
  'Parámetros verdaderos',
  'Yule-Walker de un AR(1), que ignora la parte MA',
  'Hannan-Rissanen',
  'Mínimo de la suma de cuadrados',
];

/**
 * Conditional sum of squares of an ARMA(1,1) over a grid of (phi, theta),
 * drawn as shades, with the true parameters and three estimates appearing
 * one per step: Yule-Walker of an AR(1), Hannan-Rissanen and the grid minimum.
 */
export function EstimationView({
  title,
  phi: phi0,
  theta: theta0,
  length,
  seed: seed0,
}: {
  title: string;
  phi: number;
  theta: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi',
      label: 'φ verdadero',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'theta',
      label: 'θ verdadero',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: theta0,
      symbol: 'θ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de la serie',
      min: 50,
      max: 2000,
      step: 50,
      default: length,
      symbol: 'n',
    },
  ];
  const parameters = useParameters(definitions);
  const phi = Number(parameters.values.phi);
  const theta = Number(parameters.values.theta);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => simulateArma({ ar: [phi], ma: [theta], sigma: 1 }, n, new Random(seed.seed)),
    [phi, theta, n, seed.seed],
  );
  const surface = useMemo(() => {
    const mean = series.reduce((a, b) => a + b, 0) / series.length;
    const values: number[][] = [];
    let min = { phi: 0, theta: 0, value: Infinity };
    for (let i = 0; i < GRID; i += 1) {
      const row: number[] = [];
      const ph = -LIMIT + (2 * LIMIT * i) / (GRID - 1);
      for (let j = 0; j < GRID; j += 1) {
        const th = -LIMIT + (2 * LIMIT * j) / (GRID - 1);
        const e = armaResiduals(series, [ph], [th], mean * (1 - ph));
        const css = e.reduce((a, x) => a + x * x, 0);
        row.push(css);
        if (css < min.value) min = { phi: ph, theta: th, value: css };
      }
      values.push(row);
    }
    return { values, min };
  }, [series]);
  const yw = acf(series, 1)[1] ?? 0;
  const hr = useMemo(() => fitArma(series, 1, 1), [series]);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${seed.seed}|${phi}|${theta}|${n}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const all = surface.values.flat();
  const lo = Math.log(Math.min(...all));
  const hi = Math.log(Math.max(...all));
  const points = [
    { stage: 1, phi, theta, label: 'verdadero', color: DATA_COLORS.text },
    { stage: 2, phi: yw, theta: 0, label: 'Yule-Walker AR(1)', color: DATA_COLORS.tertiary },
    {
      stage: 3,
      phi: hr?.ar[0] ?? 0,
      theta: hr?.ma[0] ?? 0,
      label: 'Hannan-Rissanen',
      color: DATA_COLORS.secondary,
    },
    {
      stage: 4,
      phi: surface.min.phi,
      theta: surface.min.theta,
      label: 'mínimo de la suma',
      color: DATA_COLORS.highlight,
    },
  ];
  const current = points.find((p) => p.stage === index);
  const tex = current
    ? `\\text{${current.label}}:\\ \\hat{\\phi} = ${g(current.phi)},\\ \\hat{\\theta} = ${g(current.theta)}`
    : '\\text{SC}(\\phi, \\theta) = \\sum_t \\big(y_t - \\hat{y}_{t|t-1}(\\phi, \\theta)\\big)^2';
  const description =
    `ARMA(1,1) con φ = ${g(phi)} y θ = ${g(theta)}, n = ${n}. Yule-Walker de un AR(1): φ = ${g(yw)}. ` +
    `Hannan-Rissanen: φ = ${g(hr?.ar[0] ?? NaN)}, θ = ${g(hr?.ma[0] ?? NaN)}. Mínimo de la suma de cuadrados en la rejilla: φ = ${g(surface.min.phi)}, θ = ${g(surface.min.theta)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={points.map((p) => ({
        label: p.label,
        value: index >= p.stage ? `φ = ${g(p.phi)}, θ = ${g(p.theta)}` : 'aún no',
        color: p.color,
      }))}
      legend={[
        { label: 'Suma de cuadrados baja', color: DATA_COLORS.primary, shape: 'square' },
        ...points.map((p) => ({ label: p.label, color: p.color, shape: 'circle' as const })),
      ]}
      description={description}
      dataTable={{
        caption: 'Estimaciones',
        columns: ['método', 'φ', 'θ'],
        rows: points.map((p) => [p.label, g(p.phi), g(p.theta)]),
      }}
    >
      <FormulaLine tex={tex} />
      <ChartSvg
        label={description}
        aspect={0.9}
        minHeight={280}
        maxHeight={460}
        margins={{ left: 56, bottom: 46 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const side = Math.min(width, height);
          const x0 = left + (width - side) / 2;
          const x = scaleLinear()
            .domain([-1, 1])
            .range([x0, x0 + side]);
          const y = scaleLinear()
            .domain([-1, 1])
            .range([top + side, top]);
          const cell = side / GRID;
          return (
            <>
              {surface.values.map((row, i) =>
                row.map((v, j) => {
                  const ph = -LIMIT + (2 * LIMIT * i) / (GRID - 1);
                  const th = -LIMIT + (2 * LIMIT * j) / (GRID - 1);
                  const shade = 1 - (Math.log(v) - lo) / (hi - lo || 1);
                  return (
                    <rect
                      key={`${i}-${j}`}
                      x={x(ph) - cell / 2}
                      y={y(th) - cell / 2}
                      width={cell + 0.5}
                      height={cell + 0.5}
                      fill={DATA_COLORS.primary}
                      opacity={0.08 + 0.85 * shade ** 3}
                    />
                  );
                }),
              )}
              <Axis
                scale={y}
                orientation="left"
                position={x0}
                ticks={5}
                label="θ (coeficiente MA)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={top + side}
                ticks={5}
                label="φ (coeficiente AR)"
              />
              {points
                .filter((p) => index >= p.stage)
                .map((p) => (
                  <g key={p.label}>
                    <circle
                      cx={x(p.phi)}
                      cy={y(p.theta)}
                      r={7}
                      fill={p.color}
                      stroke="var(--color-surface)"
                      strokeWidth={2}
                    />
                    <title>{`${p.label}: φ = ${g(p.phi)}, θ = ${g(p.theta)}`}</title>
                  </g>
                ))}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
