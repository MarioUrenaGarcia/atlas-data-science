import { formatNumber } from '../../../lib/format/number.ts';
import { windowWeights, type WindowName } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';
import { decibels, magnitudes, sumOfWaves } from './spectrumHelpers.ts';

const LENGTH = 64;
const STRONG = 10.5;
const STAGES = ['Señal', 'Señal multiplicada por la ventana', 'Espectro en decibeles'];

/**
 * Spectral leakage: a strong wave with a non-integer number of cycles (10.5
 * in 64 data) and a weak nearby wave. The chosen window tapers the signal;
 * the spectrum in decibels shows how far the strong wave leaks and whether
 * the weak one stands out above that leakage.
 */
export function WindowView({
  title,
  window: window0,
  weakCycles: weakCycles0,
  weakAmplitude: weakAmplitude0,
}: {
  title: string;
  window: WindowName;
  weakCycles: number;
  weakAmplitude: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'ventana',
      label: 'Ventana',
      options: [
        { value: 'rectangular', label: 'rectangular' },
        { value: 'hann', label: 'Hann' },
        { value: 'hamming', label: 'Hamming' },
      ],
      default: window0,
    },
    {
      type: 'number',
      key: 'k',
      label: 'Ciclos de la onda débil',
      min: 12,
      max: 30,
      step: 1,
      default: weakCycles0,
      symbol: 'k₂',
    },
    {
      type: 'number',
      key: 'a',
      label: 'Amplitud de la onda débil',
      min: 0,
      max: 0.5,
      step: 0.005,
      default: weakAmplitude0,
      symbol: 'a₂',
      digits: 3,
    },
  ];
  const parameters = useParameters(definitions);
  const win = parameters.values.ventana as WindowName;
  const weakK = Number(parameters.values.k);
  const weakA = Number(parameters.values.a);
  const x = sumOfWaves(LENGTH, [
    { cycles: STRONG, amplitude: 1 },
    { cycles: weakK, amplitude: weakA },
  ]);
  const w = windowWeights(win, LENGTH);
  const xw = x.map((v, t) => v * (w[t] ?? 1));
  const strongOnly = sumOfWaves(LENGTH, [{ cycles: STRONG, amplitude: 1 }]).map(
    (v, t) => v * (w[t] ?? 1),
  );
  const mag = magnitudes(xw).slice(0, LENGTH / 2 + 1);
  const power = mag.map((m) => m * m);
  const db = decibels(power);
  const leak = decibels(
    magnitudes(strongOnly)
      .slice(0, LENGTH / 2 + 1)
      .map((m) => m * m),
  );
  const weakDb = db[weakK] ?? -80;
  const leakAtWeak = leak[weakK] ?? -80;
  const visible = weakA > 0 && weakDb - leakAtWeak > 3;
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${win}|${weakK}|${weakA}`,
  });
  const g = (v: number, d = 1) => formatNumber(v, d);
  const tex = `|X_{10}| = ${g(mag[10] ?? 0, 2)},\\quad |X_{11}| = ${g(mag[11] ?? 0, 2)},\\quad \\text{fuga en } k = ${weakK}:\\ ${g(leakAtWeak)}\\ \\text{dB}`;
  const name = win === 'rectangular' ? 'rectangular' : win === 'hann' ? 'de Hann' : 'de Hamming';
  const description =
    `Ventana ${name}: la onda fuerte de 10.5 ciclos da |X₁₀| = ${g(mag[10] ?? 0, 2)} y |X₁₁| = ${g(mag[11] ?? 0, 2)}, y su fuga llega a ${g(leakAtWeak)} dB en k = ${weakK}. ` +
    `La onda débil, de amplitud ${g(weakA, 3)}, ${visible ? 'sobresale de la fuga' : 'queda tapada por la fuga'} (${g(weakDb)} dB en su frecuencia).`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: '|X₁₀| y |X₁₁|', value: `${g(mag[10] ?? 0, 2)} y ${g(mag[11] ?? 0, 2)}` },
        {
          label: `Fuga de la onda fuerte en k = ${weakK}`,
          value: `${g(leakAtWeak)} dB`,
          color: DATA_COLORS.negative,
        },
        { label: `Espectro en k = ${weakK}`, value: `${g(weakDb)} dB`, color: DATA_COLORS.primary },
        { label: 'Onda débil visible', value: visible ? 'sí' : 'no', color: DATA_COLORS.highlight },
      ]}
      legend={[
        { label: 'Señal', color: DATA_COLORS.muted, shape: 'line' },
        { label: 'Señal por la ventana', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Espectro', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Fuga de la onda fuerte sola', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Espectro en decibeles',
        columns: ['k', 'con las dos ondas', 'solo la onda fuerte'],
        rows: db.map((v, k) => [k, g(v), g(leak[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Señal y señal por la ventana"
        series={[
          { points: x.map((v, t) => ({ x: t, y: v })), color: DATA_COLORS.muted, width: 1.2 },
          ...(index >= 1
            ? [{ points: xw.map((v, t) => ({ x: t, y: v })), color: DATA_COLORS.text, width: 1.8 }]
            : []),
        ]}
        xDomain={[0, LENGTH - 1]}
        yDomain={[-1.6, 1.6]}
        xLabel="tiempo t"
        yLabel="señal"
        aspect={0.26}
        minHeight={140}
      />
      <p className={styles.panelTitle}>Espectro en decibeles respecto del máximo</p>
      <SeriesChart
        label={description}
        series={
          index >= 2
            ? [
                {
                  points: leak.map((v, k) => ({ x: k, y: v })),
                  color: DATA_COLORS.negative,
                  width: 1.4,
                  dashed: true,
                },
                {
                  points: db.map((v, k) => ({ x: k, y: v })),
                  color: DATA_COLORS.primary,
                  width: 2.2,
                },
              ]
            : []
        }
        xDomain={[0, LENGTH / 2]}
        yDomain={[-80, 5]}
        xLabel="frecuencia k (ciclos en 64 datos)"
        yLabel="potencia (dB)"
        aspect={0.34}
      />
    </VizFrame>
  );
}
