import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { spectrogram } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';
import { HeatGrid } from './HeatGrid.tsx';

const FS = 8000;
const MAX_ROWS = 96;
const CHUNKS = 10;
const ZOOM_HZ = 1000;

export type SpectrogramSignal = 'barrido' | 'tonos';

/**
 * Short-time Fourier analysis of one second of audio sampled at 8000 Hz:
 * either a sweep from 200 to 3000 Hz with a 10 ms pulse at 0.5 s, or two
 * tones of 440 and 460 Hz. The spectrogram is built column by column; the
 * window length L and the hop R set the time and frequency resolution.
 */
export function SpectrogramView({
  title,
  signal: signal0,
  window: window0,
  hop: hop0,
  seed: seed0,
}: {
  title: string;
  signal: SpectrogramSignal;
  window: number;
  hop: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'senal',
      label: 'Señal',
      options: [
        { value: 'barrido', label: 'barrido con un pulso' },
        { value: 'tonos', label: 'dos tonos de 440 y 460 Hz' },
      ],
      default: signal0,
    },
    {
      type: 'select',
      key: 'L',
      label: 'Longitud de la ventana',
      options: [64, 128, 256, 512, 1024].map((v) => ({ value: String(v), label: `${v} datos` })),
      default: String(window0),
    },
    {
      type: 'select',
      key: 'R',
      label: 'Salto entre ventanas',
      options: [64, 128, 256, 512].map((v) => ({ value: String(v), label: `${v} datos` })),
      default: String(hop0),
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.senal as SpectrogramSignal;
  const L = Number(parameters.values.L);
  const R = Number(parameters.values.R);
  const seed = useSeed(seed0);
  const x = useMemo(() => {
    const random = new Random(seed.seed);
    if (kind === 'tonos')
      return Array.from(
        { length: FS },
        (_, t) =>
          Math.sin((2 * Math.PI * 440 * t) / FS) +
          Math.sin((2 * Math.PI * 460 * t) / FS) +
          0.05 * random.normal(),
      );
    return Array.from({ length: FS }, (_, t) => {
      const s = t / FS;
      const sweep = Math.sin(2 * Math.PI * (200 * s + (2800 * s * s) / 2));
      const pulse = s >= 0.5 && s < 0.51 ? 2 * Math.sin(2 * Math.PI * 3500 * s) : 0;
      return sweep + pulse + 0.05 * random.normal();
    });
  }, [kind, seed.seed]);
  const spec = useMemo(() => spectrogram(x, L, R), [x, L, R]);
  const maxHz = kind === 'tonos' ? ZOOM_HZ : FS / 2;
  const bins = spec.frequency.map((f) => f * FS);
  const usable = bins.filter((hz) => hz <= maxHz).length;
  const group = Math.max(1, Math.ceil(usable / MAX_ROWS));
  const rows = Math.ceil(usable / group);
  const max = Math.max(1e-12, ...spec.power.flat());
  const grid = spec.power.map((col) =>
    Array.from({ length: rows }, (_, r) => {
      let m = 0;
      for (let j = r * group; j < Math.min(usable, (r + 1) * group); j += 1)
        m = Math.max(m, col[j] ?? 0);
      return Math.sqrt(m / max);
    }),
  );
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from(
      { length: CHUNKS + 1 },
      (_, k) => `Columnas hasta ${formatNumber(k / CHUNKS, 1)} s`,
    ),
    rate: 2,
    resetKey: `${kind}|${L}|${R}|${seed.seed}`,
  });
  const shownCols = Math.round((index * grid.length) / CHUNKS);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const duration = (L / FS) * 1000;
  const resolution = FS / L;
  const perSecond = FS / R;
  // The Hann main lobe spans about two bins, so two tones separate when they are two resolutions apart.
  const separated = 2 * resolution <= 20;
  const tex = `\\frac{L}{f_s} = \\frac{${L}}{${FS}} = ${g(duration, 1)}\\ \\text{ms},\\quad \\frac{f_s}{L} = ${g(resolution)}\\ \\text{Hz},\\quad \\frac{f_s}{R} = ${g(perSecond, 1)}\\ \\text{columnas/s}`;
  const description =
    `Ventana de ${L} datos (${g(duration, 1)} ms) con salto de ${R}: resolución de ${g(resolution)} Hz y ${g(perSecond, 1)} columnas por segundo. ` +
    (kind === 'tonos'
      ? `Los tonos de 440 y 460 Hz están separados por 20 Hz: ${separated ? 'la resolución alcanza para verlos como dos líneas' : 'la resolución no alcanza y se funden en una banda'}.`
      : 'El barrido traza una línea que sube de 200 a 3000 Hz y el pulso aparece como una mancha breve en 3500 Hz a los 0.5 s.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Duración de la ventana', value: `${g(duration, 1)} ms` },
        {
          label: 'Resolución en frecuencia',
          value: `${g(resolution)} Hz`,
          color: DATA_COLORS.primary,
        },
        { label: 'Columnas por segundo', value: g(perSecond, 1) },
        ...(kind === 'tonos'
          ? [
              {
                label: 'Tonos separados',
                value: separated ? 'sí' : 'no',
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Señal', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Potencia (más oscuro, mayor)', color: DATA_COLORS.primary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Parámetros del espectrograma',
        columns: ['cantidad', 'valor'],
        rows: [
          ['muestreo', `${FS} Hz`],
          ['ventana', `${L} datos`],
          ['salto', `${R} datos`],
          ['resolución', `${g(resolution)} Hz`],
          ['columnas', spec.times.length],
        ],
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Primeros 40 milisegundos de la señal"
        series={[
          {
            points: x.slice(0, 320).map((v, t) => ({ x: (t / FS) * 1000, y: v })),
            color: DATA_COLORS.text,
            width: 1,
          },
        ]}
        xDomain={[0, 40]}
        yDomain={[-2.5, 2.5]}
        xLabel="tiempo (ms, primeros 40)"
        yLabel="señal"
        aspect={0.2}
        minHeight={120}
      />
      <p className={styles.panelTitle}>
        Espectrograma{kind === 'tonos' ? ` hasta ${ZOOM_HZ} Hz` : ''}
      </p>
      <HeatGrid
        label={description}
        values={grid}
        columns={shownCols}
        xDomain={[0, 1]}
        yDomain={[0, maxHz]}
        xLabel="tiempo (s)"
        yLabel="frecuencia (Hz)"
      />
    </VizFrame>
  );
}
