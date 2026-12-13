import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { nadarayaWatson, nadarayaWatsonWeights } from '../../../lib/inference/nonparametric.ts';
import { Random } from '../../../lib/random/index.ts';
import type { Kernel } from '../../../lib/stats/index.ts';
import { loessAt } from '../../../lib/timeseries/decomposition.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import {
  consumptionMean,
  drawConsumption,
  KERNEL_NAMES,
  KERNEL_OPTIONS,
  TEMPERATURE_RANGE,
} from './shared.ts';
import styles from './SmoothingLab.module.css';

const POSITIONS = 48;
const Y_RANGE: [number, number] = [6, 32];

type Method = 'nadaraya-watson' | 'loess';

interface LocalRegressionViewProps {
  title: string;
  method: Method;
  n: number;
  h: number;
  kernel: Kernel;
  span: number;
  compare: boolean;
  seed: SeedState;
}

/** Tricube weights of loess at x0 with the q nearest points, normalized to add up to 1. */
function loessWeights(xs: readonly number[], x0: number, q: number): number[] {
  const distances = xs.map((v) => Math.abs(v - x0));
  const radius = [...distances].sort((a, b) => a - b)[Math.min(xs.length, q) - 1] ?? 1;
  const raw = distances.map((d) => (d < radius ? (1 - (d / radius) ** 3) ** 3 : 0));
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => (total > 0 ? w / total : 0));
}

/**
 * Home electricity use against outdoor temperature. A target point x0 sweeps
 * the temperature axis: Nadaraya-Watson takes a weighted average of the
 * nearby consumptions, loess fits a weighted line through them. The point
 * sizes are the weights at x0 and the traced curve is the estimate.
 */
export function LocalRegressionView({
  title,
  method,
  n: n0,
  h: h0,
  kernel: k0,
  span: s0,
  compare: c0,
  seed,
}: LocalRegressionViewProps) {
  const isLoess = method === 'loess';
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Días observados',
        symbol: 'n',
        min: 10,
        max: 150,
        step: 5,
        default: n0,
      },
      ...(isLoess
        ? [
            {
              type: 'number' as const,
              key: 'span',
              label: 'Fracción de puntos en cada vecindad',
              symbol: 'α',
              min: 0.1,
              max: 1,
              step: 0.05,
              default: s0,
              digits: 2,
            },
            {
              type: 'toggle' as const,
              key: 'compare',
              label: 'Comparar con Nadaraya-Watson',
              default: c0,
            },
          ]
        : [
            {
              type: 'number' as const,
              key: 'h',
              label: 'Ancho de banda',
              symbol: 'h',
              unit: '°C',
              min: 0.3,
              max: 15,
              step: 0.1,
              default: h0,
              digits: 1,
            },
            {
              type: 'select' as const,
              key: 'kernel',
              label: 'Núcleo',
              options: KERNEL_OPTIONS,
              default: k0,
            },
          ]),
    ],
    [isLoess, n0, h0, k0, s0, c0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const h = Number(parameters.values.h ?? h0);
  const kernel = String(parameters.values.kernel ?? k0) as Kernel;
  const span = Number(parameters.values.span ?? s0);
  const compare = Boolean(parameters.values.compare ?? false);
  const q = Math.max(3, Math.round(span * n));
  // For the comparison, a gaussian bandwidth whose window holds about the same share of the range.
  const hCompare = (span * (TEMPERATURE_RANGE[1] - TEMPERATURE_RANGE[0])) / 4;

  const { x, y } = useMemo(() => drawConsumption(new Random(seed.seed), n), [seed.seed, n]);
  const grid = useMemo(
    () =>
      Array.from(
        { length: POSITIONS + 1 },
        (_, i) =>
          TEMPERATURE_RANGE[0] + ((TEMPERATURE_RANGE[1] - TEMPERATURE_RANGE[0]) * i) / POSITIONS,
      ),
    [],
  );
  const fit = (x0: number) =>
    isLoess ? loessAt(x, y, x0, q) : nadarayaWatson(x, y, x0, h, kernel);
  const curve = grid.map(fit);
  const compareCurve =
    isLoess && compare ? grid.map((x0) => nadarayaWatson(x, y, x0, hCompare, 'gaussian')) : [];

  const { index: shown, playback } = useStepTimeline({
    count: POSITIONS,
    rate: 4,
    resetKey: `${seed.seed}|${method}|${n}|${h}|${kernel}|${span}`,
  });
  const x0 = grid[shown] as number;
  const weights = isLoess ? loessWeights(x, x0, q) : nadarayaWatsonWeights(x, x0, h, kernel);
  const estimate = curve[shown] as number;
  const effective = 1 / weights.reduce((s, w) => s + w * w, 0);
  const mse =
    curve.reduce((s, v, i) => s + (v - consumptionMean(grid[i] as number)) ** 2, 0) / curve.length;
  const edgeError = Math.abs((curve[0] as number) - consumptionMean(grid[0] as number));

  // Local weighted line for loess at x0, drawn over the neighborhood.
  let localLine: [number, number, number, number] | null = null;
  if (isLoess) {
    let sw = 0,
      sx = 0,
      sy = 0,
      sxx = 0,
      sxy = 0;
    weights.forEach((w, i) => {
      const xi = x[i] as number;
      const yi = y[i] as number;
      sw += w;
      sx += w * xi;
      sy += w * yi;
      sxx += w * xi * xi;
      sxy += w * xi * yi;
    });
    const mx = sx / sw;
    const my = sy / sw;
    const vxx = sxx / sw - mx * mx;
    const slope = vxx > 1e-12 ? (sxy / sw - mx * my) / vxx : 0;
    const support = x.filter((_, i) => (weights[i] as number) > 0);
    const a = Math.min(...support);
    const b = Math.max(...support);
    localLine = [a, my + slope * (a - mx), b, my + slope * (b - mx)];
  }

  const header = isLoess
    ? `\\hat{m}(x_0) = \\hat{\\beta}_0 + \\hat{\\beta}_1 x_0 \\text{ con pesos tricúbicos},\\quad x_0 = ${formatNumber(x0, 1)}\\ {}^{\\circ}\\text{C},\\ \\hat{m}(x_0) = ${formatNumber(estimate, 2)}\\ \\text{kWh}`
    : `\\hat{m}(x_0) = \\frac{\\sum_i K\\big(\\frac{x_0 - x_i}{h}\\big) y_i}{\\sum_i K\\big(\\frac{x_0 - x_i}{h}\\big)},\\quad x_0 = ${formatNumber(x0, 1)}\\ {}^{\\circ}\\text{C},\\ \\hat{m}(x_0) = ${formatNumber(estimate, 2)}\\ \\text{kWh}`;
  const description =
    `${n} días de consumo eléctrico contra temperatura. ${isLoess ? `Loess con ${q} vecinos (fracción ${formatNumber(span, 2)})` : `Nadaraya-Watson con núcleo ${KERNEL_NAMES[kernel]} y h = ${formatNumber(h, 1)} °C`}. ` +
    `En ${formatNumber(x0, 1)} °C la estimación es ${formatNumber(estimate, 2)} kWh contra ${formatNumber(consumptionMean(x0), 2)} de la media verdadera; ${formatNumber(effective, 1)} puntos efectivos. ` +
    `Error cuadrático medio de la curva ${formatNumber(mse, 3)}; error en 0 °C ${formatNumber(edgeError, 2)} kWh.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Temperatura x₀', value: `${formatNumber(x0, 1)} °C` },
        {
          label: 'Estimación en x₀',
          value: `${formatNumber(estimate, 2)} kWh`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Media verdadera en x₀',
          value: `${formatNumber(consumptionMean(x0), 2)} kWh`,
          color: DATA_COLORS.tertiary,
        },
        { label: 'Puntos efectivos 1/Σw²', value: formatNumber(effective, 1) },
        {
          label: 'Error cuadrático medio de toda la curva',
          value: formatNumber(mse, 3),
          color: DATA_COLORS.primary,
        },
        { label: 'Error en el borde (0 °C)', value: `${formatNumber(edgeError, 2)} kWh` },
      ]}
      legend={[
        {
          label: 'Día observado (tamaño: peso en x₀)',
          color: DATA_COLORS.neutral,
          shape: 'circle',
        },
        {
          label: isLoess ? 'Curva loess' : 'Curva de Nadaraya-Watson',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        ...(isLoess
          ? [
              {
                label: 'Recta local ponderada en x₀',
                color: DATA_COLORS.highlight,
                shape: 'line' as const,
              },
            ]
          : []),
        ...(compareCurve.length
          ? [
              {
                label: 'Nadaraya-Watson gaussiano comparable',
                color: DATA_COLORS.quaternary,
                shape: 'line' as const,
              },
            ]
          : []),
        { label: 'Media verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Curva estimada y media verdadera',
        columns: ['Temperatura (°C)', 'Estimación (kWh)', 'Media verdadera (kWh)'],
        rows: grid
          .filter((_, i) => i % 4 === 0)
          .map((t) => [
            formatNumber(t, 1),
            formatNumber(fit(t), 2),
            formatNumber(consumptionMean(t), 2),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.62}
        minHeight={280}
        maxHeight={440}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const weightBand = 40;
          const sx = scaleLinear()
            .domain(TEMPERATURE_RANGE)
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const sy = scaleLinear()
            .domain(Y_RANGE)
            .range([bottom - weightBand - 6, box.inner.top])
            .clamp(true);
          const maxW = Math.max(...weights, 1e-9);
          const truthPath = grid.map((t) => `${sx(t)},${sy(consumptionMean(t))}`).join(' ');
          const traced = curve
            .slice(0, shown + 1)
            .map((v, i) => `${sx(grid[i] as number)},${sy(v)}`)
            .join(' ');
          return (
            <g>
              <Axis
                scale={sy}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Consumo diario (kWh)"
              />
              <Axis
                scale={sx}
                orientation="bottom"
                position={bottom}
                ticks={Math.max(3, Math.round(box.inner.width / 60))}
                label="Temperatura exterior (°C)"
              />
              <text
                x={box.inner.left + 4}
                y={bottom - weightBand + 2}
                className={styles.chartLabel}
              >
                pesos en x₀
              </text>
              <g aria-hidden="true">
                <polyline
                  points={truthPath}
                  fill="none"
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                {x.map((xi, i) => {
                  const w = (weights[i] as number) / maxW;
                  return (
                    <g key={i}>
                      <circle
                        cx={sx(xi)}
                        cy={sy(y[i] as number)}
                        r={2 + 5 * Math.sqrt(w)}
                        fill={w > 0.01 ? DATA_COLORS.secondary : DATA_COLORS.neutral}
                        opacity={0.35 + 0.6 * w}
                      />
                      <line
                        x1={sx(xi)}
                        x2={sx(xi)}
                        y1={bottom - 4}
                        y2={bottom - 4 - (weightBand - 10) * w}
                        stroke={DATA_COLORS.secondary}
                        strokeWidth={2}
                      />
                    </g>
                  );
                })}
                {compareCurve.length > 0 && (
                  <polyline
                    points={compareCurve
                      .map((v, i) => `${sx(grid[i] as number)},${sy(v)}`)
                      .join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.quaternary}
                    strokeWidth={2}
                  />
                )}
                <polyline
                  points={traced}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
                {localLine && (
                  <line
                    x1={sx(localLine[0])}
                    y1={sy(localLine[1])}
                    x2={sx(localLine[2])}
                    y2={sy(localLine[3])}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2.5}
                  />
                )}
                <line
                  x1={sx(x0)}
                  x2={sx(x0)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                <circle cx={sx(x0)} cy={sy(estimate)} r={6} fill={DATA_COLORS.highlight} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada punto es un día: temperatura exterior y consumo eléctrico del hogar. La línea vertical
        marca el punto x₀ donde se estima; el tamaño de cada punto y las barras del fondo son sus
        pesos en x₀. La curva azul se va trazando con las estimaciones y la verde punteada es la
        media verdadera.
      </p>
    </VizFrame>
  );
}
