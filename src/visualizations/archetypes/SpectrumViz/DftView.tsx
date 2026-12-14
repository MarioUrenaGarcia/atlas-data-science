import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { dft, inverseDft } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';
import { sumOfWaves } from './spectrumHelpers.ts';

const LENGTH = 64;
const MAX_TERMS = 6;

/**
 * Discrete Fourier transform of a sum of up to three cosines plus noise (or
 * of given data): the signal, the magnitudes |X_k| for every k, and a
 * reconstruction that adds one frequency pair at a time, strongest first.
 */
export function DftView({
  title,
  waves,
  noise: noise0,
  data,
  seed: seed0,
}: {
  title: string;
  waves: readonly { cycles: number; amplitude: number }[];
  noise: number;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    ...[0, 1, 2].flatMap((i): ParameterDefinition[] => [
      {
        type: 'number',
        key: `f${i}`,
        label: `Ciclos de la onda ${i + 1}`,
        min: 0,
        max: 31,
        step: 1,
        default: waves[i]?.cycles ?? 0,
        symbol: `k${['₁', '₂', '₃'][i]}`,
      },
      {
        type: 'number',
        key: `a${i}`,
        label: `Amplitud de la onda ${i + 1}`,
        min: 0,
        max: 2,
        step: 0.1,
        default: waves[i]?.amplitude ?? 0,
        symbol: `a${['₁', '₂', '₃'][i]}`,
        digits: 1,
      },
    ]),
    {
      type: 'number',
      key: 'ruido',
      label: 'Desviación del ruido',
      min: 0,
      max: 1,
      step: 0.05,
      default: noise0,
      symbol: 'σ',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const v = parameters.values;
  const key = [0, 1, 2].map((i) => `${Number(v[`f${i}`])}:${Number(v[`a${i}`])}`).join(',');
  const noise = Number(v.ruido);
  const seed = useSeed(seed0);
  const dataKey = data ? data.join(',') : '';
  const x = useMemo(() => {
    if (dataKey) return dataKey.split(',').map(Number);
    const ws = key.split(',').map((p) => {
      const [c = 0, a = 0] = p.split(':').map(Number);
      return { cycles: c, amplitude: a };
    });
    const random = new Random(seed.seed);
    return sumOfWaves(LENGTH, ws).map((s) => s + noise * random.normal());
  }, [dataKey, key, noise, seed.seed]);
  const n = x.length;
  const spec = dft(x);
  const mag = spec.re.map((re, k) => Math.hypot(re, spec.im[k] ?? 0));
  const half = Math.floor(n / 2);
  const order = Array.from({ length: half + 1 }, (_, k) => k).sort(
    (a, b) => (mag[b] ?? 0) - (mag[a] ?? 0),
  );
  const terms = Math.min(MAX_TERMS, half + 1);
  const { index, playback } = useStepTimeline({
    count: terms,
    labels: [
      'Señal y espectro',
      ...order
        .slice(0, terms)
        .map((k, i) => `Reconstrucción con ${i + 1} frecuencia${i ? 's' : ''} (k = ${k})`),
    ],
    rate: 1,
    resetKey: `${key}|${noise}|${seed.seed}|${dataKey}`,
  });
  const kept = new Set(order.slice(0, index));
  const recon = inverseDft({
    re: spec.re.map((r, k) => (kept.has(Math.min(k, n - k)) ? r : 0)),
    im: spec.im.map((i, k) => (kept.has(Math.min(k, n - k)) ? i : 0)),
  });
  const g = (val: number, d = 2) => formatNumber(val, d);
  const cplx = (k: number) => {
    const re = spec.re[k] ?? 0;
    const im = spec.im[k] ?? 0;
    const r = Math.abs(re) < 5e-10 ? 0 : re;
    const i = Math.abs(im) < 5e-10 ? 0 : im;
    return i === 0 ? g(r) : `${g(r)} ${i < 0 ? '-' : '+'} ${g(Math.abs(i))}i`;
  };
  const tex =
    n <= 8
      ? `X = (${mag.map((_, k) => cplx(k)).join(',\\ ')})`
      : index === 0
        ? `X_k = \\sum_{t=0}^{${n - 1}} x_t\\,e^{-2\\pi i k t/${n}}`
        : `|X_{${order[index - 1]}}| = ${g(mag[order[index - 1] ?? 0] ?? 0)}`;
  const top = order.slice(0, 3).filter((k) => (mag[k] ?? 0) > 1e-9);
  const description =
    `Señal de ${n} datos. Las frecuencias con mayor magnitud son ${top.map((k) => `k = ${k} (|X| = ${g(mag[k] ?? 0)})`).join(', ')}; ` +
    `cada una tiene su espejo en n - k. La reconstrucción usa ${index} frecuencia${index === 1 ? '' : 's'}.`;
  const lim = Math.max(1, ...x.map((val) => Math.abs(val))) * 1.15;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={dataKey ? undefined : seed}
      parameters={dataKey ? undefined : parameters}
      readouts={[
        {
          label: 'Frecuencia más intensa',
          value: top[0] !== undefined ? `k = ${top[0]}, |X| = ${g(mag[top[0]] ?? 0)}` : 'ninguna',
          color: DATA_COLORS.primary,
        },
        { label: 'X₀ (n veces la media)', value: cplx(0) },
        {
          label: 'Frecuencias en la reconstrucción',
          value: String(index),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Señal', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Reconstrucción', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Magnitud |Xₖ|', color: DATA_COLORS.primary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Coeficientes de Fourier',
        columns: ['k', 'Xₖ', '|Xₖ|'],
        rows: mag.slice(0, Math.min(n, 33)).map((m, k) => [k, cplx(k), g(m)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <SeriesChart
          label="Señal y reconstrucción"
          series={[
            { points: x.map((val, t) => ({ x: t, y: val })), color: DATA_COLORS.text, width: 1.2 },
            ...(index > 0
              ? [
                  {
                    points: recon.map((val, t) => ({ x: t, y: val })),
                    color: DATA_COLORS.highlight,
                    width: 2.2,
                  },
                ]
              : []),
          ]}
          xDomain={[0, n - 1]}
          yDomain={[-lim, lim]}
          xLabel="tiempo t"
          yLabel="xₜ"
          aspect={0.7}
        />
        <ChartSvg
          label="Magnitudes de la transformada"
          aspect={0.7}
          minHeight={200}
          maxHeight={320}
          margins={{ left: 52, bottom: 46 }}
        >
          {(box) => {
            const { left, top: tp, width, height } = box.inner;
            const xs = scaleLinear()
              .domain([-0.5, n - 0.5])
              .range([left, left + width]);
            const ys = scaleLinear()
              .domain([0, Math.max(1, ...mag) * 1.1])
              .range([tp + height, tp]);
            const w = Math.max(1.5, (width / n) * 0.7);
            return (
              <>
                <Axis
                  scale={ys}
                  orientation="left"
                  position={left}
                  gridLength={width}
                  ticks={4}
                  label="|Xₖ|"
                />
                <Axis
                  scale={xs}
                  orientation="bottom"
                  position={tp + height}
                  ticks={n <= 8 ? n : 8}
                  label="frecuencia k"
                />
                {mag.map((m, k) => (
                  <rect
                    key={k}
                    x={xs(k) - w / 2}
                    width={w}
                    y={ys(m)}
                    height={tp + height - ys(m)}
                    fill={
                      kept.has(Math.min(k, n - k)) ? DATA_COLORS.highlight : DATA_COLORS.primary
                    }
                  />
                ))}
              </>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
