import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  acf,
  armaSpectralDensity,
  isCausal,
  simulateArma,
  theoreticalAcf,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';

const LENGTH = 200;
const LAGS = 30;
const POINTS = 201;
const STAGES = ['Serie', 'Autocorrelación', 'Densidad espectral'];

/**
 * Spectral density of an AR(2) linked to its series and its ACF: low
 * frequencies dominate a persistent series, high frequencies an alternating
 * one, and complex roots produce a peak at the frequency of the cycle.
 */
export function PsdView({
  title,
  ar,
  seed: seed0,
}: {
  title: string;
  ar: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi1',
      label: 'Coeficiente de rezago 1',
      min: -1.9,
      max: 1.9,
      step: 0.05,
      default: ar[0] ?? 0,
      symbol: 'φ₁',
      digits: 2,
    },
    {
      type: 'number',
      key: 'phi2',
      label: 'Coeficiente de rezago 2',
      min: -0.95,
      max: 0.95,
      step: 0.05,
      default: ar[1] ?? 0,
      symbol: 'φ₂',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const p1 = Number(parameters.values.phi1);
  const p2 = Number(parameters.values.phi2);
  const causal = isCausal([p1, p2]);
  const seed = useSeed(seed0);
  const series = useMemo(
    () =>
      isCausal([p1, p2])
        ? simulateArma({ ar: [p1, p2], ma: [], sigma: 1 }, LENGTH, new Random(seed.seed))
        : [],
    [p1, p2, seed.seed],
  );
  const freqs = Array.from({ length: POINTS }, (_, i) => (0.5 * i) / (POINTS - 1));
  const density = freqs.map((f) => armaSpectralDensity([p1, p2], [], 1, f));
  const peakIndex = density.reduce((b, v, i) => (v > (density[b] ?? 0) ? i : b), 0);
  const peak = freqs[peakIndex] ?? 0;
  const theory = causal ? theoreticalAcf([p1, p2], [], LAGS).slice(1) : [];
  const sample = series.length ? acf(series, LAGS).slice(1) : [];
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${p1}|${p2}|${seed.seed}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const f0 = armaSpectralDensity([p1, p2], [], 1, 0);
  const fHalf = armaSpectralDensity([p1, p2], [], 1, 0.5);
  const tex = `f(\\omega) = \\frac{1}{|1 - ${g(p1, 2)}e^{-2\\pi i\\omega} ${p2 < 0 ? '+' : '-'} ${g(Math.abs(p2), 2)}e^{-4\\pi i\\omega}|^2},\\quad f(0) = ${g(f0)},\\quad f(0.5) = ${g(fHalf)}`;
  const description = causal
    ? `AR(2) con φ₁ = ${g(p1, 2)} y φ₂ = ${g(p2, 2)}: densidad ${g(f0)} en la frecuencia 0 y ${g(fHalf)} en 0.5; máximo en ${g(peak)} ciclos por periodo${peak > 0.0025 && peak < 0.4975 ? `, un ciclo de ${g(1 / peak, 1)} periodos` : ''}.`
    : 'Con estos coeficientes el AR(2) no es estacionario y no tiene densidad espectral.';
  const lim = Math.max(1, ...series.map((v) => Math.abs(v))) * 1.1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'f(0)', value: causal ? g(f0) : 'no existe', color: DATA_COLORS.primary },
        { label: 'f(0.5)', value: causal ? g(fHalf) : 'no existe' },
        {
          label: 'Frecuencia del máximo',
          value: causal ? g(peak) : 'no existe',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Periodo del máximo',
          value: causal && peak > 0.0025 ? `${g(1 / peak, 1)} periodos` : 'sin ciclo interior',
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.text, shape: 'line' },
        { label: 'ACF muestral', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'ACF teórica', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Densidad espectral', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Densidad espectral',
        columns: ['frecuencia', 'f(ω)'],
        rows: freqs
          .filter((_, i) => i % 20 === 0)
          .map((f, i) => [g(f, 2), g(density[i * 20] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      {causal ? (
        <SeriesChart
          label="Serie"
          series={[
            {
              points: series.map((v, t) => ({ x: t + 1, y: v })),
              color: DATA_COLORS.text,
              width: 1,
            },
          ]}
          xDomain={[1, LENGTH]}
          yDomain={[-lim, lim]}
          xLabel="tiempo t"
          yLabel="valor"
          aspect={0.24}
          minHeight={140}
        />
      ) : (
        <p className={styles.panelTitle}>{description}</p>
      )}
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Autocorrelación</p>
          <Correlogram
            values={index >= 1 ? sample : []}
            theory={index >= 1 ? theory : undefined}
            label="ACF"
            aspect={0.6}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Densidad espectral</p>
          <SeriesChart
            label="Densidad espectral teórica"
            series={
              index >= 2 && causal
                ? [
                    {
                      points: freqs.map((f, i) => ({ x: f, y: density[i] ?? 0 })),
                      color: DATA_COLORS.primary,
                      width: 2.4,
                    },
                  ]
                : []
            }
            xDomain={[0, 0.5]}
            yDomain={[0, Math.max(1, ...density.filter(Number.isFinite)) * 1.1]}
            xLabel="frecuencia ω (ciclos por periodo)"
            yLabel="f(ω)"
            aspect={0.6}
          />
        </div>
      </div>
    </VizFrame>
  );
}
