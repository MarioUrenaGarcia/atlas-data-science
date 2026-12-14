import { scaleLinear, scaleLog } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { integratedSquaredError } from '../../../lib/inference/nonparametric.ts';
import { Random } from '../../../lib/random/index.ts';
import { kernelDensity, silvermanBandwidth, standardDeviation } from '../../../lib/stats/index.ts';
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
  SHAPE_OPTIONS,
  trueDensity,
  type DensityShape,
} from './shared.ts';
import styles from './SmoothingLab.module.css';

const SWEEP = 40;
const FACTOR_MIN = 0.12;
const FACTOR_MAX = 4;
const GRID = 201;

interface BandwidthViewProps {
  title: string;
  n: number;
  shape: DensityShape;
  seed: SeedState;
}

/**
 * The bandwidth sweeps from very small to very large. The upper panel shows
 * the gaussian estimate at the current h; the lower one the integrated squared
 * error against the true density for every h, with Silverman's rule and the
 * best h marked.
 */
export function BandwidthView({ title, n: n0, shape: s0, seed }: BandwidthViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Llamadas registradas',
        symbol: 'n',
        min: 10,
        max: 500,
        step: 10,
        default: n0,
      },
      { type: 'select', key: 'shape', label: 'Población', options: SHAPE_OPTIONS, default: s0 },
    ],
    [n0, s0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const shape = String(parameters.values.shape) as DensityShape;
  const truth = trueDensity(shape);
  const [lo, hi] = DURATION_RANGE;

  const data = useMemo(() => {
    const g = new Random(seed.seed);
    return Array.from({ length: n }, () => drawDuration(g, shape));
  }, [seed.seed, n, shape]);
  const hS = silvermanBandwidth(data);
  // Scott's rule uses the standard deviation alone; Silverman also looks at the IQR and uses 0.9.
  const hScott = 1.06 * standardDeviation(data) * n ** -0.2;
  const factors = useMemo(
    () =>
      Array.from(
        { length: SWEEP + 1 },
        (_, i) => FACTOR_MIN * (FACTOR_MAX / FACTOR_MIN) ** (i / SWEEP),
      ),
    [],
  );
  const curve = useMemo(
    () => factors.map((f) => integratedSquaredError(kernelDensity(data, f * hS), truth, lo, hi)),
    [factors, data, hS, truth, lo, hi],
  );
  const best = curve.indexOf(Math.min(...curve));
  const iseSilverman = integratedSquaredError(kernelDensity(data, hS), truth, lo, hi);

  const { index: shown, playback } = useStepTimeline({
    count: SWEEP,
    rate: 4,
    resetKey: `${seed.seed}|${n}|${shape}`,
  });
  const factor = factors[shown] as number;
  const h = factor * hS;
  const estimate = kernelDensity(data, h);
  const xs = Array.from({ length: GRID }, (_, i) => lo + ((hi - lo) * i) / (GRID - 1));
  const yMax = Math.max(...xs.map(truth), ...xs.map(estimate)) * 1.1;
  const regime =
    factor < 0.5
      ? 'subsuavizada (demasiados picos)'
      : factor > 2
        ? 'sobresuavizada (borra la estructura)'
        : 'razonable';

  const header = `h = ${formatNumber(h, 3)}\\ \\text{min} = ${formatNumber(factor, 2)}\\,h_S,\\quad \\text{ECI}(h) = \\int (\\hat{f}_h - f)^2\\,dx = ${formatNumber(curve[shown] as number, 4)}`;
  const description =
    `${n} llamadas; ancho de banda ${formatNumber(h, 3)} min, ${formatNumber(factor, 2)} veces la regla de Silverman (${formatNumber(hS, 3)} min): estimación ${regime}. ` +
    `Error cuadrático integrado ${formatNumber(curve[shown] as number, 4)}; con Silverman ${formatNumber(iseSilverman, 4)}; el menor de la rejilla, ${formatNumber(curve[best] as number, 4)}, con h = ${formatNumber((factors[best] as number) * hS, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Ancho de banda actual h',
          value: `${formatNumber(h, 3)} min`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Regla de Silverman h_S',
          value: `${formatNumber(hS, 3)} min`,
          color: DATA_COLORS.secondary,
        },
        { label: 'Regla de Scott (1.06 s n^(-1/5))', value: `${formatNumber(hScott, 3)} min` },
        {
          label: 'h con menor ECI',
          value: `${formatNumber((factors[best] as number) * hS, 3)} min`,
          color: DATA_COLORS.tertiary,
        },
        { label: 'ECI actual', value: formatNumber(curve[shown] as number, 4) },
        { label: 'ECI con Silverman', value: formatNumber(iseSilverman, 4) },
      ]}
      legend={[
        { label: 'Estimación con el h actual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Densidad verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Regla de Silverman', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'h actual', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Error cuadrático integrado según el ancho de banda',
        columns: ['h (min)', 'h / h_S', 'ECI'],
        rows: factors
          .filter((_, i) => i % 4 === 0)
          .map((f) => [
            formatNumber(f * hS, 3),
            formatNumber(f, 2),
            formatNumber(curve[factors.indexOf(f)] as number, 4),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label="Estimación con el ancho de banda actual"
        aspect={0.45}
        minHeight={220}
        maxHeight={340}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, yMax])
            .range([bottom - 12, box.inner.top])
            .clamp(true);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Densidad (por minuto)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={8}
                label="Duración de la llamada (min)"
              />
              <g aria-hidden="true">
                <polyline
                  points={xs.map((v) => `${x(v)},${y(truth(v))}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                <polyline
                  points={xs.map((v) => `${x(v)},${y(estimate(v))}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
                {data.slice(0, 300).map((v, k) => (
                  <line
                    key={k}
                    x1={x(v)}
                    x2={x(v)}
                    y1={bottom - 10}
                    y2={bottom - 2}
                    stroke={DATA_COLORS.text}
                    opacity={0.5}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label="Error cuadrático integrado contra el ancho de banda"
        aspect={0.35}
        minHeight={190}
        maxHeight={280}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLog()
            .domain([FACTOR_MIN * hS, FACTOR_MAX * hS])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, Math.max(...curve) * 1.08])
            .range([bottom, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="ECI"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                tickValues={[0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].filter(
                  (t) => t >= FACTOR_MIN * hS && t <= FACTOR_MAX * hS,
                )}
                format={(v) => formatNumber(v, v < 1 ? 2 : 0)}
                label="Ancho de banda h (min, escala logarítmica)"
              />
              <g aria-hidden="true">
                <polyline
                  points={factors.map((f, i) => `${x(f * hS)},${y(curve[i] as number)}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={2.5}
                />
                <line
                  x1={x(hS)}
                  x2={x(hS)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                <circle
                  cx={x((factors[best] as number) * hS)}
                  cy={y(curve[best] as number)}
                  r={6}
                  fill="none"
                  stroke={DATA_COLORS.tertiary}
                  strokeWidth={3}
                />
                <circle
                  cx={x(h)}
                  cy={y(curve[shown] as number)}
                  r={6}
                  fill={DATA_COLORS.highlight}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, la estimación (azul) con el ancho de banda del paso actual frente a la densidad
        verdadera (verde). Abajo, el error cuadrático integrado para cada ancho de banda: a la
        izquierda domina la varianza (picos espurios) y a la derecha el sesgo (curva aplanada). El
        círculo verde marca el mejor h de la rejilla y la línea naranja, la regla de Silverman.
      </p>
    </VizFrame>
  );
}
