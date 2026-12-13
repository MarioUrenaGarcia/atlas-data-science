import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { standardNormalCdf } from '../../../lib/distributions/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { variance } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './RankTestLab.module.css';
import type { U_KERNELS } from './schema.ts';
import { drawSample, SHAPE_OPTIONS, type Shape } from './shared.ts';

type UKernel = (typeof U_KERNELS)[number];

const CENTER = 0.5;
const CONTAMINATED_VARIANCE = 0.9 + 0.1 * 25;

const KERNELS: Record<
  UKernel,
  { label: string; tex: string; h: (a: number, b: number) => number; name: string }
> = {
  varianza: {
    label: 'h = (a - b)²/2: varianza',
    tex: '\\frac{(x_{i} - x_{j})^2}{2}',
    h: (a, b) => (a - b) ** 2 / 2,
    name: 'varianza',
  },
  gini: {
    label: 'h = |a - b|: diferencia media de Gini',
    tex: '|x_{i} - x_{j}|',
    h: (a, b) => Math.abs(a - b),
    name: 'diferencia media de Gini',
  },
  wilcoxon: {
    label: 'h = 1{a + b > 0}: probabilidad de Wilcoxon',
    tex: '\\mathbf{1}\\{x_{i} + x_{j} > 0\\}',
    h: (a, b) => (a + b > 0 ? 1 : 0),
    name: 'P(X₁ + X₂ > 0)',
  },
};

/** Population value of E[h(X1, X2)] when it has a closed form, otherwise null. */
function target(kernel: UKernel, shape: Shape): number | null {
  if (shape === 'cauchy') return null;
  switch (kernel) {
    case 'varianza':
      return shape === 'contaminada' ? CONTAMINATED_VARIANCE : 1;
    case 'gini':
      return shape === 'normal' ? 2 / Math.sqrt(Math.PI) : shape === 'exponencial' ? 1 : null;
    case 'wilcoxon':
      return shape === 'normal' ? standardNormalCdf((2 * CENTER) / Math.SQRT2) : null;
  }
}

interface UStatisticViewProps {
  title: string;
  n: number;
  kernel: UKernel;
  shape: Shape;
  seed: SeedState;
}

/**
 * A U-statistic of order 2 averages a symmetric kernel over every pair of
 * observations. The pair matrix fills cell by cell and the running average
 * settles on the statistic, which is unbiased for E[h(X1, X2)].
 */
export function UStatisticView({ title, n: n0, kernel: k0, shape: s0, seed }: UStatisticViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 4,
        max: 16,
        step: 1,
        default: n0,
      },
      {
        type: 'select',
        key: 'kernel',
        label: 'Núcleo',
        options: (Object.keys(KERNELS) as UKernel[]).map((k) => ({
          value: k,
          label: KERNELS[k].label,
        })),
        default: k0,
      },
      { type: 'select', key: 'shape', label: 'Población', options: SHAPE_OPTIONS, default: s0 },
    ],
    [n0, k0, s0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const kernel = String(parameters.values.kernel) as UKernel;
  const shape = String(parameters.values.shape) as Shape;
  const spec = KERNELS[kernel];

  const data = useMemo(
    () =>
      drawSample(new Random(seed.seed), n, shape, CENTER, 1).map((v) => Math.round(v * 100) / 100),
    [seed.seed, n, shape],
  );
  const pairs = useMemo(() => {
    const out: { i: number; j: number; h: number }[] = [];
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        out.push({ i, j, h: spec.h(data[i] as number, data[j] as number) });
      }
    }
    return out;
  }, [data, n, spec]);
  const total = pairs.length;
  const running = useMemo(() => {
    let s = 0;
    return pairs.map((p, k) => {
      s += p.h;
      return s / (k + 1);
    });
  }, [pairs]);
  const { index: shown, playback } = useStepTimeline({
    count: total,
    rate: Math.max(4, total / 8),
    resetKey: `${seed.seed}|${n}|${kernel}|${shape}`,
  });
  const current = shown > 0 ? (pairs[shown - 1] as { i: number; j: number; h: number }) : null;
  const u = running[total - 1] as number;
  const partial = shown > 0 ? (running[shown - 1] as number) : NaN;
  const truth = target(kernel, shape);
  const finished = shown >= total;
  const hMax = Math.max(...pairs.map((p) => p.h), 1e-9);

  const header = current
    ? `h(x_{${current.i + 1}}, x_{${current.j + 1}}) = ${spec.tex.replace('{i}', `{${current.i + 1}}`).replace('{j}', `{${current.j + 1}}`)} = ${formatNumber(current.h, 3)},\\quad \\text{promedio de ${shown} pares} = ${formatNumber(partial, 3)}`
    : `U_n = \\binom{n}{2}^{-1} \\sum_{i < j} h(x_i, x_j),\\quad h(x_i, x_j) = ${spec.tex}`;
  const description =
    `Muestra de ${n} valores de una población ${shape}; ${shown} de ${total} pares evaluados con el núcleo de ${spec.name}. ` +
    `Promedio parcial ${shown ? formatNumber(partial, 3) : 'pendiente'}; estadístico U completo ${formatNumber(u, 3)}` +
    (truth === null ? '.' : `; valor poblacional ${formatNumber(truth, 3)}.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Pares evaluados', value: `${shown} de ${total}` },
        {
          label: 'Promedio de h hasta ahora',
          value: shown ? formatNumber(partial, 3) : 'pendiente',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Estadístico U con todos los pares',
          value: finished ? formatNumber(u, 3) : 'pendiente',
        },
        ...(kernel === 'varianza'
          ? [
              {
                label: 'Varianza muestral s² (divide entre n - 1)',
                value: formatNumber(variance(data), 3),
                color: DATA_COLORS.quaternary,
              },
              {
                label: 'Varianza que divide entre n',
                value: formatNumber(variance(data, true), 3),
              },
            ]
          : []),
        {
          label: `Valor poblacional E[h(X₁, X₂)]`,
          value:
            truth === null
              ? shape === 'cauchy' && kernel !== 'wilcoxon'
                ? 'no existe'
                : 'sin forma cerrada'
              : formatNumber(truth, 3),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        {
          label: 'Valor de h en el par (más oscuro, mayor)',
          color: DATA_COLORS.primary,
          shape: 'square',
        },
        { label: 'Par que se evalúa ahora', color: DATA_COLORS.highlight, shape: 'ring' },
        { label: 'Promedio acumulado', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Valor poblacional', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Valores del núcleo en cada par',
        columns: ['i', 'j', 'x_i', 'x_j', 'h(x_i, x_j)'],
        rows: pairs
          .slice(0, shown)
          .map((p) => [
            p.i + 1,
            p.j + 1,
            formatNumber(data[p.i] as number, 2),
            formatNumber(data[p.j] as number, 2),
            formatNumber(p.h, 3),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Matriz de pares de ${n} observaciones`}
          aspect={1}
          minHeight={240}
          maxHeight={380}
          margins={{ top: 30, right: 8, bottom: 8, left: 46 }}
        >
          {(box) => {
            const size = Math.min(box.inner.width, box.inner.height);
            const band = scaleBand<number>()
              .domain(Array.from({ length: n }, (_, i) => i))
              .range([0, size])
              .padding(0.06);
            const ox = box.inner.left;
            const oy = box.inner.top;
            return (
              <g>
                {data.map((v, i) => (
                  <g key={i}>
                    <text
                      x={ox - 6}
                      y={oy + (band(i) ?? 0) + band.bandwidth() / 2}
                      dy="0.35em"
                      textAnchor="end"
                      className={styles.valueLabel}
                      fontSize={Math.min(11, band.bandwidth())}
                    >
                      {formatNumber(v, 1)}
                    </text>
                    <text
                      x={ox + (band(i) ?? 0) + band.bandwidth() / 2}
                      y={oy - 8}
                      textAnchor="middle"
                      className={styles.chartLabel}
                      fontSize={Math.min(11, band.bandwidth())}
                    >
                      {i + 1}
                    </text>
                  </g>
                ))}
                <g aria-hidden="true">
                  {pairs.map((p, k) => (
                    <rect
                      key={k}
                      x={ox + (band(p.j) ?? 0)}
                      y={oy + (band(p.i) ?? 0)}
                      width={band.bandwidth()}
                      height={band.bandwidth()}
                      rx={2}
                      fill={k < shown ? DATA_COLORS.primary : DATA_COLORS.grid}
                      opacity={k < shown ? 0.15 + 0.85 * (p.h / hMax) : 0.35}
                      stroke={k === shown - 1 ? DATA_COLORS.highlight : 'none'}
                      strokeWidth={3}
                    />
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label="Promedio acumulado del núcleo"
          aspect={0.9}
          minHeight={240}
          maxHeight={380}
          margins={{ top: 16, right: 14, bottom: 46, left: 56 }}
        >
          {(box) => {
            const bottom = box.inner.top + box.inner.height;
            const values = [...running, ...(truth === null ? [] : [truth])];
            const lo = Math.min(0, ...values);
            const hi = Math.max(...values) * 1.1 || 1;
            const x = scaleLinear()
              .domain([1, Math.max(2, total)])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear().domain([lo, hi]).range([bottom, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Promedio de h"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={bottom}
                  ticks={4}
                  format={(v) => formatNumber(v, 0)}
                  label="Pares evaluados"
                />
                <g aria-hidden="true">
                  {truth !== null && (
                    <line
                      x1={box.inner.left}
                      x2={box.inner.left + box.inner.width}
                      y1={y(truth)}
                      y2={y(truth)}
                      stroke={DATA_COLORS.tertiary}
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                  )}
                  <polyline
                    points={running
                      .slice(0, shown)
                      .map((v, k) => `${x(k + 1)},${y(v)}`)
                      .join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2.5}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
      <p className={styles.note}>
        Izquierda: cada casilla es un par de observaciones (fila i, columna j, con i menor que j);
        su intensidad es el valor del núcleo h en ese par, y los números de la izquierda son los
        datos. Derecha: promedio de los valores de h calculados hasta el momento; con todos los
        pares es el estadístico U.
      </p>
    </VizFrame>
  );
}
