import { scaleLinear } from 'd3-scale';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './SpectrumViz.module.css';

interface Complex {
  re: number;
  im: number;
}

const bitReverse = (i: number, bits: number) => {
  let r = 0;
  for (let b = 0; b < bits; b += 1) r = (r << 1) | ((i >> b) & 1);
  return r;
};

/** Values after each stage of the iterative radix-2 FFT, starting with the bit-reversed input. */
function stages(x: readonly number[]): Complex[][] {
  const n = x.length;
  const bits = Math.log2(n);
  let cur: Complex[] = x.map((_, i) => ({ re: x[bitReverse(i, bits)] ?? 0, im: 0 }));
  const out = [cur];
  for (let size = 2; size <= n; size *= 2) {
    const next = cur.map((c) => ({ ...c }));
    for (let start = 0; start < n; start += size) {
      for (let j = 0; j < size / 2; j += 1) {
        const angle = (-2 * Math.PI * j) / size;
        const w = { re: Math.cos(angle), im: Math.sin(angle) };
        const a = cur[start + j] ?? { re: 0, im: 0 };
        const b = cur[start + j + size / 2] ?? { re: 0, im: 0 };
        const wb = { re: w.re * b.re - w.im * b.im, im: w.re * b.im + w.im * b.re };
        next[start + j] = { re: a.re + wb.re, im: a.im + wb.im };
        next[start + j + size / 2] = { re: a.re - wb.re, im: a.im - wb.im };
      }
    }
    out.push(next);
    cur = next;
  }
  return out;
}

/**
 * Butterfly diagram of the radix-2 FFT: the data enter in bit-reversed order
 * and are combined in log2 n stages, one per step, with the intermediate
 * values written on each node. A second panel compares the operation counts
 * n^2 and n log2 n.
 */
export function FftView({
  title,
  data,
  exponent: exponent0,
}: {
  title: string;
  data: readonly number[];
  exponent: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'e',
      label: 'Exponente del tamaño en el conteo',
      min: 3,
      max: 20,
      step: 1,
      default: exponent0,
      symbol: 'log₂ n',
    },
  ];
  const parameters = useParameters(definitions);
  const e = Number(parameters.values.e);
  const n = data.length;
  const bits = Math.log2(n);
  const all = stages(data);
  const { index, playback } = useStepTimeline({
    count: bits,
    labels: [
      'Datos en orden de bits invertidos',
      ...Array.from(
        { length: bits },
        (_, s) => `Etapa ${s + 1}: mariposas de tamaño ${2 ** (s + 1)}`,
      ),
    ],
    rate: 0.7,
    resetKey: data.join(','),
  });
  const g = (v: number) => formatNumber(Math.abs(v) < 5e-10 ? 0 : v, 2);
  const c = (z: Complex) =>
    Math.abs(z.im) < 5e-10 ? g(z.re) : `${g(z.re)}${z.im < 0 ? '-' : '+'}${g(Math.abs(z.im))}i`;
  const final = all[bits] ?? [];
  const tex =
    index === 0
      ? `(${data.map((_, i) => `x_{${bitReverse(i, bits)}}`).join(',\\ ')})`
      : `X = (${(all[index] ?? []).map((z) => c(z)).join(',\\ ')})`;
  const nn = 2 ** e;
  const description =
    `FFT de ${n} datos en ${bits} etapas. Resultado: ${final.map(c).join(', ')}. ` +
    `Con n = 2^${e} la DFT directa necesita unos ${formatNumber(nn * nn, 0)} productos y la FFT unos ${formatNumber((nn / 2) * e, 0)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Etapa', value: `${index} de ${bits}` },
        {
          label: `Productos de la DFT directa (n = 2^${e})`,
          value: formatNumber(nn * nn, 0),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Productos de la FFT',
          value: formatNumber((nn / 2) * e, 0),
          color: DATA_COLORS.primary,
        },
        { label: 'Cociente', value: `${formatNumber((nn * nn) / ((nn / 2) * e), 0)} veces` },
      ]}
      legend={[
        { label: 'Valor intermedio', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Mariposa de la etapa actual', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Productos de la DFT directa', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Productos de la FFT', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Valores por etapa',
        columns: ['posición', ...all.map((_, s) => (s === 0 ? 'entrada' : `etapa ${s}`))],
        rows: data.map((_, i) => [i, ...all.map((st) => c(st[i] ?? { re: 0, im: 0 }))]),
      }}
    >
      <FormulaLine tex={tex} />
      <ChartSvg
        label="Diagrama de mariposas"
        aspect={0.6}
        minHeight={240}
        maxHeight={420}
        margins={{ left: 12, right: 12, top: 12, bottom: 12 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const x = (s: number) => left + 40 + ((width - 80) * s) / bits;
          const y = (i: number) => top + 10 + ((height - 20) * i) / Math.max(1, n - 1);
          return (
            <>
              {Array.from({ length: bits }, (_, s) => {
                const size = 2 ** (s + 1);
                const active = s + 1 === index;
                return Array.from({ length: n }, (_, i) => {
                  const pos = i % size;
                  const partner = pos < size / 2 ? i + size / 2 : i - size / 2;
                  return (
                    <g
                      key={`${s}-${i}`}
                      stroke={active ? DATA_COLORS.highlight : DATA_COLORS.muted}
                      strokeWidth={active ? 1.8 : 0.8}
                      opacity={s + 1 <= index ? 1 : 0.35}
                    >
                      <line x1={x(s)} y1={y(i)} x2={x(s + 1)} y2={y(i)} />
                      <line x1={x(s)} y1={y(partner)} x2={x(s + 1)} y2={y(i)} />
                    </g>
                  );
                });
              })}
              {all.map((st, s) =>
                st.map((z, i) => (
                  <g key={`n${s}-${i}`} opacity={s <= index ? 1 : 0.3}>
                    <circle cx={x(s)} cy={y(i)} r={4} fill={DATA_COLORS.primary} />
                    {s <= index && (
                      <text
                        x={x(s)}
                        y={y(i) - 7}
                        textAnchor="middle"
                        fontSize={11}
                        fill={DATA_COLORS.text}
                      >
                        {c(z)}
                      </text>
                    )}
                  </g>
                )),
              )}
            </>
          );
        }}
      </ChartSvg>
      <p className={styles.panelTitle}>Número de productos según n</p>
      <ChartSvg
        label="Productos de la DFT directa y de la FFT"
        aspect={0.35}
        minHeight={170}
        maxHeight={260}
        margins={{ left: 60, bottom: 46 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const xs = scaleLinear()
            .domain([3, 20])
            .range([left, left + width]);
          const ys = scaleLinear()
            .domain([0, 13])
            .range([top + height, top]);
          const pts = Array.from({ length: 18 }, (_, i) => i + 3);
          return (
            <>
              <Axis
                scale={ys}
                orientation="left"
                position={left}
                gridLength={width}
                tickValues={[0, 3, 6, 9, 12]}
                label="log₁₀ productos"
              />
              <Axis
                scale={xs}
                orientation="bottom"
                position={top + height}
                ticks={6}
                label="log₂ n"
              />
              <CurvePath
                points={pts.map((p) => ({ x: p, y: Math.log10(4 ** p) }))}
                xScale={xs}
                yScale={ys}
                color={DATA_COLORS.negative}
                animate={false}
              />
              <CurvePath
                points={pts.map((p) => ({ x: p, y: Math.log10((2 ** p / 2) * p) }))}
                xScale={xs}
                yScale={ys}
                color={DATA_COLORS.primary}
                animate={false}
              />
              <line
                x1={xs(e)}
                x2={xs(e)}
                y1={top}
                y2={top + height}
                stroke={DATA_COLORS.highlight}
                strokeDasharray="4 3"
              />
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
