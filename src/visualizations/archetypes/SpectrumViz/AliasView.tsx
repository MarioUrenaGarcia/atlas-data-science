import { formatNumber } from '../../../lib/format/number.ts';
import { aliasFrequency, nyquistFrequency } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';

const DURATION = 10;
const FINE = 800;
const STAGES = ['Señal continua', 'Muestras', 'Senoidal aparente'];

/**
 * Aliasing: a continuous cosine of frequency f sampled every 1 / fs. The
 * samples also fit the lowest-frequency cosine with the folded frequency,
 * which is what any analysis of the samples sees when f exceeds the Nyquist
 * frequency fs / 2.
 */
export function AliasView({
  title,
  frequency: frequency0,
  sampling: sampling0,
}: {
  title: string;
  frequency: number;
  sampling: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'f',
      label: 'Frecuencia de la señal',
      min: 0.05,
      max: 3,
      step: 0.05,
      default: frequency0,
      symbol: 'f',
      unit: 'ciclos por hora',
      digits: 2,
    },
    {
      type: 'number',
      key: 'fs',
      label: 'Frecuencia de muestreo',
      min: 0.5,
      max: 6,
      step: 0.5,
      default: sampling0,
      symbol: 'f_s',
      unit: 'muestras por hora',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const f = Number(parameters.values.f);
  const fs = Number(parameters.values.fs);
  const nyq = nyquistFrequency(fs);
  const alias = aliasFrequency(f, fs);
  const m = Math.round(f / fs);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${f}|${fs}`,
  });
  const g = (v: number, d = 2) => formatNumber(v, d);
  const ts = Array.from({ length: FINE + 1 }, (_, i) => (DURATION * i) / FINE);
  const samples = Array.from({ length: Math.floor(DURATION * fs) + 1 }, (_, i) => i / fs);
  const tex =
    f > nyq
      ? `f_N = \\frac{${g(fs, 1)}}{2} = ${g(nyq)},\\quad f_{\\text{alias}} = |${g(f)} - ${m} \\times ${g(fs, 1)}| = ${g(alias)},\\quad \\text{periodo } ${alias > 0 ? g(1 / alias) : '\\infty'}\\ \\text{h}`
      : `f_N = ${g(nyq)},\\quad f = ${g(f)} \\le f_N:\\ \\text{sin aliasing}`;
  const description =
    `Señal de ${g(f)} ciclos por hora muestreada ${g(fs, 1)} veces por hora; frecuencia de Nyquist ${g(nyq)}. ` +
    (f > nyq
      ? `Las muestras se ven como una senoidal de ${g(alias)} ciclos por hora${alias > 0 ? `, periodo de ${g(1 / alias)} horas` : ', constante'}.`
      : 'La frecuencia está por debajo de Nyquist y las muestras la representan sin ambigüedad.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Frecuencia de Nyquist', value: `${g(nyq)} ciclos por hora` },
        {
          label: 'Frecuencia aparente',
          value: `${g(alias)} ciclos por hora`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Periodo aparente',
          value: alias > 0 ? `${g(1 / alias)} horas` : 'infinito (constante)',
        },
        {
          label: 'Hay aliasing',
          value: f > nyq ? 'sí' : 'no',
          color: f > nyq ? DATA_COLORS.negative : DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Señal continua', color: DATA_COLORS.muted, shape: 'line' },
        { label: 'Muestras', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Senoidal aparente', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Muestras',
        columns: ['hora', 'valor'],
        rows: samples.map((t) => [g(t), g(Math.cos(2 * Math.PI * f * t), 3)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: ts.map((t) => ({ x: t, y: Math.cos(2 * Math.PI * f * t) })),
            color: DATA_COLORS.muted,
            width: 1.2,
          },
          ...(index >= 2
            ? [
                {
                  points: ts.map((t) => ({ x: t, y: Math.cos(2 * Math.PI * alias * t) })),
                  color: DATA_COLORS.highlight,
                  width: 2.2,
                  dashed: true,
                },
              ]
            : []),
        ]}
        xDomain={[0, DURATION]}
        yDomain={[-1.2, 1.2]}
        xLabel="tiempo (horas)"
        yLabel="señal"
        aspect={0.4}
      >
        {({ x, y }) =>
          index >= 1 ? (
            <g>
              {samples.map((t) => (
                <circle
                  key={t}
                  cx={x(t)}
                  cy={y(Math.cos(2 * Math.PI * f * t))}
                  r={4.5}
                  fill={DATA_COLORS.primary}
                />
              ))}
            </g>
          ) : null
        }
      </SeriesChart>
    </VizFrame>
  );
}
