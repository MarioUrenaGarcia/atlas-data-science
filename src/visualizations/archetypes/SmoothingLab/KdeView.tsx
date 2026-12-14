import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { integratedSquaredError } from '../../../lib/inference/nonparametric.ts';
import { Random } from '../../../lib/random/index.ts';
import { kernelValue, silvermanBandwidth, type Kernel } from '../../../lib/stats/index.ts';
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
  drawDuration,
  DURATION_RANGE,
  KERNEL_NAMES,
  KERNEL_OPTIONS,
  SHAPE_OPTIONS,
  trueDensity,
  type DensityShape,
} from './shared.ts';
import styles from './SmoothingLab.module.css';

const GRID = 241;
const MAX_BUMPS_DRAWN = 40;

interface KdeViewProps {
  title: string;
  n: number;
  kernel: Kernel;
  factor: number;
  shape: DensityShape;
  showTruth: boolean;
  seed: SeedState;
}

/**
 * Kernel density estimate built one call at a time: every observation adds a
 * small bump K((x - x_i)/h)/(nh) and the estimate is their sum. The bandwidth
 * is a multiple of Silverman's rule.
 */
export function KdeView({
  title,
  n: n0,
  kernel: k0,
  factor: f0,
  shape: s0,
  showTruth: t0,
  seed,
}: KdeViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Llamadas registradas',
        symbol: 'n',
        min: 5,
        max: 200,
        step: 1,
        default: n0,
      },
      { type: 'select', key: 'kernel', label: 'Núcleo', options: KERNEL_OPTIONS, default: k0 },
      {
        type: 'number',
        key: 'factor',
        label: 'Ancho de banda, en múltiplos de la regla de Silverman',
        symbol: 'h/h_S',
        min: 0.1,
        max: 4,
        step: 0.05,
        default: f0,
        digits: 2,
      },
      { type: 'select', key: 'shape', label: 'Población', options: SHAPE_OPTIONS, default: s0 },
      { type: 'toggle', key: 'truth', label: 'Densidad verdadera', default: t0 },
    ],
    [n0, k0, f0, s0, t0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const kernel = String(parameters.values.kernel) as Kernel;
  const factor = Number(parameters.values.factor);
  const shape = String(parameters.values.shape) as DensityShape;
  const showTruth = Boolean(parameters.values.truth);

  const data = useMemo(() => {
    const g = new Random(seed.seed);
    return Array.from({ length: n }, () => Math.round(drawDuration(g, shape) * 100) / 100);
  }, [seed.seed, n, shape]);
  const hS = silvermanBandwidth(data);
  const h = factor * hS;
  const truth = trueDensity(shape);
  const [lo, hi] = DURATION_RANGE;
  const xs = useMemo(
    () => Array.from({ length: GRID }, (_, i) => lo + ((hi - lo) * i) / (GRID - 1)),
    [lo, hi],
  );
  const bump = (xi: number) => xs.map((x) => kernelValue(kernel, (x - xi) / h) / (n * h));

  const { index: shown, playback } = useStepTimeline({
    count: n,
    rate: Math.max(3, n / 10),
    resetKey: `${seed.seed}|${n}|${kernel}|${factor}|${shape}`,
  });
  const partial = useMemo(() => {
    const out = new Array<number>(GRID).fill(0);
    for (let k = 0; k < shown; k += 1) {
      const xi = data[k] as number;
      xs.forEach((x, i) => {
        out[i] = (out[i] as number) + kernelValue(kernel, (x - xi) / h) / (n * h);
      });
    }
    return out;
  }, [shown, data, xs, kernel, h, n]);
  const finished = shown >= n;
  const estimate = (x: number) =>
    data.reduce((s, xi) => s + kernelValue(kernel, (x - xi) / h), 0) / (n * h);
  const ise = finished ? integratedSquaredError(estimate, truth, lo, hi) : NaN;
  const currentX = shown ? (data[shown - 1] as number) : null;
  const yMax = Math.max(0.3, ...xs.map(truth)) * 1.15;

  const header =
    currentX !== null && !finished
      ? `\\hat{f}_h(x) = \\frac{1}{nh}\\sum_{i=1}^{${shown}} K\\Big(\\frac{x - x_i}{h}\\Big),\\quad x_{${shown}} = ${formatNumber(currentX, 2)}\\ \\text{min},\\ h = ${formatNumber(h, 3)}`
      : `\\hat{f}_h(x) = \\frac{1}{nh}\\sum_{i=1}^{n} K\\Big(\\frac{x - x_i}{h}\\Big),\\quad n = ${n},\\ h = ${formatNumber(h, 3)}\\ \\text{min}` +
        (finished ? `,\\ \\text{ECI} = ${formatNumber(ise, 4)}` : '');
  const description =
    `${n} duraciones de llamadas; núcleo ${KERNEL_NAMES[kernel]}, ancho de banda ${formatNumber(h, 3)} min (${formatNumber(factor, 2)} veces la regla de Silverman, ${formatNumber(hS, 3)}). ` +
    `${shown} de ${n} núcleos sumados.` +
    (finished
      ? ` Error cuadrático integrado contra la densidad verdadera: ${formatNumber(ise, 4)}.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Núcleos sumados', value: `${shown} de ${n}` },
        {
          label: 'Ancho de banda h',
          value: `${formatNumber(h, 3)} min`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Regla de Silverman h_S', value: `${formatNumber(hS, 3)} min` },
        {
          label: 'Área bajo la estimación hasta ahora',
          value: formatNumber(shown / n, 2),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Error cuadrático integrado (ECI)',
          value: finished ? formatNumber(ise, 4) : 'pendiente',
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        {
          label: 'Núcleo de cada llamada, dividido entre nh',
          color: DATA_COLORS.neutral,
          shape: 'line',
        },
        {
          label: 'Núcleo de la llamada que se agrega',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
        { label: 'Suma: estimación de la densidad', color: DATA_COLORS.primary, shape: 'line' },
        ...(showTruth
          ? [{ label: 'Densidad verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' as const }]
          : []),
        { label: 'Duración de cada llamada', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Estimación de la densidad en puntos de la rejilla',
        columns: ['Duración (min)', 'Estimación hasta ahora', 'Densidad verdadera'],
        rows: xs
          .filter((_, i) => i % 20 === 0)
          .map((x) => [
            formatNumber(x, 1),
            formatNumber(partial[xs.indexOf(x)] as number, 4),
            formatNumber(truth(x), 4),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, yMax])
            .range([bottom - 14, box.inner.top])
            .clamp(true);
          const line = (values: readonly number[]) =>
            values.map((v, i) => `${x(xs[i] as number)},${y(v)}`).join(' ');
          const drawBumps = n <= MAX_BUMPS_DRAWN;
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Densidad (por minuto)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={Math.max(3, Math.round(box.inner.width / 60))}
                label="Duración de la llamada (min)"
              />
              <g aria-hidden="true">
                {drawBumps &&
                  data
                    .slice(0, shown)
                    .map((xi, k) => (
                      <polyline
                        key={k}
                        points={line(bump(xi))}
                        fill="none"
                        stroke={
                          k === shown - 1 && !finished ? DATA_COLORS.highlight : DATA_COLORS.neutral
                        }
                        strokeWidth={k === shown - 1 && !finished ? 2.5 : 1}
                        opacity={k === shown - 1 && !finished ? 1 : 0.6}
                      />
                    ))}
                {showTruth && (
                  <polyline
                    points={line(xs.map(truth))}
                    fill="none"
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                )}
                <polyline
                  points={line(partial)}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
                {data.slice(0, shown).map((xi, k) => (
                  <line
                    key={`r${k}`}
                    x1={x(xi)}
                    x2={x(xi)}
                    y1={bottom - 12}
                    y2={bottom - 2}
                    stroke={k === shown - 1 && !finished ? DATA_COLORS.highlight : DATA_COLORS.text}
                    strokeWidth={k === shown - 1 && !finished ? 3 : 1}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Eje vertical: densidad, en probabilidad por minuto; el área bajo la estimación completa vale
        1. Las rayitas sobre el eje son las duraciones observadas. Cada curva gris es el núcleo de
        una llamada {n > MAX_BUMPS_DRAWN ? '(se dibujan solo con 40 llamadas o menos)' : ''} y la
        curva azul su suma.
      </p>
    </VizFrame>
  );
}
