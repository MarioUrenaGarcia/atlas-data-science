import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { idealFilter } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';

const LENGTH = 256;
const CYCLE = 20;
const POINTS = 201;
const STAGES = ['Respuesta en frecuencia', 'Serie filtrada'];

export type SpectralFilter = 'pasa-bajas' | 'pasa-altas' | 'pasa-banda' | 'promedio-movil';

/** Gain of a centered moving average of odd length m: (1/m)(1 + 2 sum_{j=1}^{(m-1)/2} cos 2 pi w j). */
function movingAverageGain(m: number, w: number): number {
  let s = 1;
  for (let j = 1; j <= (m - 1) / 2; j += 1) s += 2 * Math.cos(2 * Math.PI * w * j);
  return s / m;
}

/**
 * A signal with a trend, a cycle of 20 periods and fast noise, passed
 * through an ideal low-pass, high-pass or band-pass filter or through a
 * centered moving average. The frequency response comes first, then the
 * filtered series over the original.
 */
export function FilterView({
  title,
  kind: kind0,
  low: low0,
  high: high0,
  length: length0,
  seed: seed0,
}: {
  title: string;
  kind: SpectralFilter;
  low: number;
  high: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'tipo',
      label: 'Filtro',
      options: [
        { value: 'pasa-bajas', label: 'pasa bajas ideal' },
        { value: 'pasa-altas', label: 'pasa altas ideal' },
        { value: 'pasa-banda', label: 'pasa banda ideal' },
        { value: 'promedio-movil', label: 'promedio móvil centrado' },
      ],
      default: kind0,
    },
    {
      type: 'number',
      key: 'bajo',
      label: 'Corte inferior (o único corte)',
      min: 0,
      max: 0.5,
      step: 0.005,
      default: low0,
      symbol: 'ω₁',
      digits: 3,
    },
    {
      type: 'number',
      key: 'alto',
      label: 'Frecuencia de corte superior',
      min: 0,
      max: 0.5,
      step: 0.005,
      default: high0,
      symbol: 'ω₂',
      digits: 3,
    },
    {
      type: 'number',
      key: 'm',
      label: 'Términos del promedio móvil',
      min: 3,
      max: 21,
      step: 2,
      default: length0,
      symbol: 'm',
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.tipo as SpectralFilter;
  const low = Number(parameters.values.bajo);
  const high = Number(parameters.values.alto);
  const m = Number(parameters.values.m);
  const seed = useSeed(seed0);
  const x = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from(
      { length: LENGTH },
      (_, t) => 0.02 * t + Math.sin((2 * Math.PI * t) / CYCLE) + 0.6 * random.normal(),
    );
  }, [seed.seed]);
  const gain = (w: number) =>
    kind === 'promedio-movil'
      ? movingAverageGain(m, w)
      : kind === 'pasa-bajas'
        ? w <= low
          ? 1
          : 0
        : kind === 'pasa-altas'
          ? w >= low
            ? 1
            : 0
          : w >= low && w <= high
            ? 1
            : 0;
  const filtered = useMemo(() => {
    if (kind === 'promedio-movil') {
      const h = (m - 1) / 2;
      return x.map((_, t) =>
        t < h || t >= LENGTH - h
          ? Number.NaN
          : x.slice(t - h, t + h + 1).reduce((a, b) => a + b, 0) / m,
      );
    }
    return idealFilter(x, kind, low, high);
  }, [x, kind, low, high, m]);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${kind}|${low}|${high}|${m}|${seed.seed}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const freqs = Array.from({ length: POINTS }, (_, i) => (0.5 * i) / (POINTS - 1));
  const response = freqs.map(gain);
  const tex =
    kind === 'promedio-movil'
      ? `A(\\omega) = \\tfrac{1}{${m}}\\left(1 + 2\\textstyle\\sum_{j=1}^{${(m - 1) / 2}}\\cos 2\\pi\\omega j\\right):\\ A(0) = ${g(gain(0))},\\ A(\\tfrac{1}{3}) = ${g(gain(1 / 3))},\\ A(\\tfrac{1}{2}) = ${g(gain(0.5))}`
      : `A(\\omega) = ${kind === 'pasa-bajas' ? `\\mathbf{1}\\{\\omega \\le ${g(low)}\\}` : kind === 'pasa-altas' ? `\\mathbf{1}\\{\\omega \\ge ${g(low)}\\}` : `\\mathbf{1}\\{${g(low)} \\le \\omega \\le ${g(high)}\\}`},\\quad \\text{ciclo en } \\omega = ${g(1 / CYCLE)}`;
  const description =
    `Filtro ${kind === 'promedio-movil' ? `de promedio móvil de ${m} términos` : kind.replace('-', ' ')}: ganancia ${g(gain(0))} en la frecuencia 0 (tendencia), ${g(gain(1 / CYCLE))} en ${g(1 / CYCLE)} (el ciclo de ${CYCLE} periodos), ` +
    `${g(gain(1 / 3))} en 1/3 y ${g(gain(0.5))} en 0.5.`;
  const finite = [...x, ...filtered.filter(Number.isFinite)];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Ganancia en ω = 0', value: g(gain(0)) },
        {
          label: `Ganancia en el ciclo (ω = ${g(1 / CYCLE, 2)})`,
          value: g(gain(1 / CYCLE)),
          color: DATA_COLORS.highlight,
        },
        { label: 'Ganancia en ω = 1/3', value: g(gain(1 / 3)) },
        { label: 'Ganancia en ω = 1/2', value: g(gain(0.5)) },
      ]}
      legend={[
        { label: 'Respuesta en frecuencia', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Serie original', color: DATA_COLORS.muted, shape: 'line' },
        { label: 'Serie filtrada', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Respuesta en frecuencia',
        columns: ['frecuencia', 'ganancia'],
        rows: freqs.filter((_, i) => i % 20 === 0).map((f) => [g(f, 2), g(gain(f))]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Respuesta en frecuencia"
        series={[
          {
            points: freqs.map((f, i) => ({ x: f, y: response[i] ?? 0 })),
            color: DATA_COLORS.primary,
            width: 2.4,
          },
          {
            points: [
              { x: 0, y: 0 },
              { x: 0.5, y: 0 },
            ],
            color: DATA_COLORS.muted,
            width: 1,
          },
        ]}
        xDomain={[0, 0.5]}
        yDomain={[-0.5, 1.15]}
        xLabel="frecuencia ω (ciclos por periodo)"
        yLabel="ganancia A(ω)"
        aspect={0.28}
        minHeight={150}
      />
      <p className={styles.panelTitle}>Serie original y filtrada</p>
      <SeriesChart
        label="Serie original y filtrada"
        series={[
          { points: x.map((v, t) => ({ x: t + 1, y: v })), color: DATA_COLORS.muted, width: 1 },
          ...(index >= 1
            ? [
                {
                  points: filtered.map((v, t) => ({ x: t + 1, y: v })),
                  color: DATA_COLORS.highlight,
                  width: 2.2,
                },
              ]
            : []),
        ]}
        xDomain={[1, LENGTH]}
        yDomain={[Math.min(...finite) - 0.3, Math.max(...finite) + 0.3]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.32}
      />
    </VizFrame>
  );
}
