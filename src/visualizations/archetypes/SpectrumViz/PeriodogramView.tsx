import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { armaSpectralDensity, periodogram, simulateArma } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';

const AR = [1.0, -0.6];
const CHI2_2_975 = 7.3778;
const CHI2_2_025 = 0.0506;
const STAGES = ['Serie', 'Periodograma crudo', 'Periodograma suavizado y densidad verdadera'];

export type PeriodogramSeries = 'ar2' | 'anual';

/**
 * Raw and smoothed periodogram on a log scale. For an AR(2) with a spectral
 * peak the true density is drawn too; for a monthly series with an annual
 * cycle the peak sits at k = n / 12. The readouts give the frequency and
 * period of the highest ordinate and its 95 % interval with 2 degrees of freedom.
 */
export function PeriodogramView({
  title,
  series: series0,
  length,
  span: span0,
  seed: seed0,
}: {
  title: string;
  series: PeriodogramSeries;
  length: number;
  span: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'n',
      label: 'Número de datos',
      min: 60,
      max: 1200,
      step: 60,
      default: length,
      symbol: 'n',
    },
    {
      type: 'number',
      key: 'm',
      label: 'Semiancho del suavizado',
      min: 0,
      max: 10,
      step: 1,
      default: span0,
      symbol: 'm',
    },
  ];
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const m = Number(parameters.values.m);
  const seed = useSeed(seed0);
  const x = useMemo(() => {
    const random = new Random(seed.seed);
    if (series0 === 'anual')
      return Array.from(
        { length: n },
        (_, t) => 2 * Math.cos((2 * Math.PI * t) / 12) + random.normal(),
      );
    return simulateArma({ ar: AR, ma: [], sigma: 1 }, n, random);
  }, [series0, n, seed.seed]);
  const per = periodogram(x);
  const raw = per.power;
  const smooth = raw.map((_, k) => {
    const lo = Math.max(1, k - m);
    const hi = Math.min(raw.length - 1, k + m);
    let s = 0;
    for (let j = lo; j <= hi; j += 1) s += raw[j] ?? 0;
    return s / (hi - lo + 1);
  });
  const peakK = raw.reduce((b, v, k) => (k > 0 && v > (raw[b] ?? 0) ? k : b), 1);
  const peakF = per.frequency[peakK] ?? 0;
  const peakI = raw[peakK] ?? 0;
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${n}|${m}|${seed.seed}|${series0}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const log = (v: number) => Math.log10(Math.max(1e-6, v));
  const tex = `k = ${peakK},\\quad \\omega_k = \\frac{${peakK}}{${n}} = ${g(peakF, 4)},\\quad I = ${g(peakI, 2)},\\quad \\left(\\frac{2I}{${CHI2_2_975}},\\ \\frac{2I}{${CHI2_2_025}}\\right) = (${g((2 * peakI) / CHI2_2_975, 1)},\\ ${g((2 * peakI) / CHI2_2_025, 0)})`;
  const description =
    `${series0 === 'anual' ? 'Serie mensual con un ciclo anual' : 'AR(2) con un pico espectral'} y ${n} datos. El periodograma alcanza su máximo en k = ${peakK}, frecuencia ${g(peakF, 4)} y periodo ${g(1 / peakF, 1)}; ` +
    `su intervalo del 95 % para la densidad va de ${g((2 * peakI) / CHI2_2_975, 1)} a ${g((2 * peakI) / CHI2_2_025, 0)}.`;
  const truth =
    series0 === 'ar2' ? per.frequency.map((f) => armaSpectralDensity(AR, [], 1, f)) : null;
  const allLog = raw.slice(1).map(log);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Ordenada máxima', value: `k = ${peakK}`, color: DATA_COLORS.primary },
        { label: 'Frecuencia y periodo', value: `${g(peakF, 4)}; ${g(1 / peakF, 1)} periodos` },
        { label: 'Valor del periodograma', value: g(peakI, 2) },
        {
          label: 'Intervalo del 95 % para la densidad',
          value: `${g((2 * peakI) / CHI2_2_975, 1)} a ${g((2 * peakI) / CHI2_2_025, 0)}`,
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Periodograma crudo', color: DATA_COLORS.muted, shape: 'line' },
        { label: 'Periodograma suavizado', color: DATA_COLORS.primary, shape: 'line' },
        ...(truth
          ? [
              {
                label: 'Densidad verdadera',
                color: DATA_COLORS.secondary,
                shape: 'dashed' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: 'Periodograma',
        columns: ['k', 'frecuencia', 'crudo', 'suavizado'],
        rows: raw
          .slice(0, 40)
          .map((v, k) => [k, g(per.frequency[k] ?? 0, 4), g(v), g(smooth[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie"
        series={[
          {
            points: x.slice(0, 240).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1,
          },
        ]}
        xDomain={[1, Math.min(240, n)]}
        yDomain={[Math.min(...x) - 0.3, Math.max(...x) + 0.3]}
        xLabel={n > 240 ? 'tiempo t (primeros 240 datos)' : 'tiempo t'}
        yLabel="valor"
        aspect={0.22}
        minHeight={130}
      />
      <p className={styles.panelTitle}>Periodograma en escala logarítmica</p>
      <SeriesChart
        label={description}
        series={[
          ...(index >= 1
            ? [
                {
                  points: raw.slice(1).map((v, k) => ({ x: per.frequency[k + 1] ?? 0, y: log(v) })),
                  color: DATA_COLORS.muted,
                  width: 1,
                },
              ]
            : []),
          ...(index >= 2
            ? [
                {
                  points: smooth
                    .slice(1)
                    .map((v, k) => ({ x: per.frequency[k + 1] ?? 0, y: log(v) })),
                  color: DATA_COLORS.primary,
                  width: 2.4,
                },
              ]
            : []),
          ...(index >= 2 && truth
            ? [
                {
                  points: truth
                    .slice(1)
                    .map((v, k) => ({ x: per.frequency[k + 1] ?? 0, y: log(v) })),
                  color: DATA_COLORS.secondary,
                  width: 2,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[0, 0.5]}
        yDomain={[Math.min(...allLog) - 0.2, Math.max(...allLog) + 0.3]}
        xLabel="frecuencia (ciclos por periodo)"
        yLabel="log₁₀ potencia"
        aspect={0.36}
      />
    </VizFrame>
  );
}
