import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { buildComponents, MONTHS, range, toPoints, type Components } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const MONTHS_SHOWN = 96;
/** July of the fourth year, the month whose components are read out. */
const READ_MONTH = 42;
const STEPS_PER_SECOND = 0.7;

type Key = keyof Omit<Components, 'total'>;

const PARTS: readonly { key: Key; name: string; color: string; symbol: string }[] = [
  { key: 'trend', name: 'Tendencia', color: DATA_COLORS.primary, symbol: 'T_t' },
  { key: 'seasonal', name: 'Estacionalidad', color: DATA_COLORS.secondary, symbol: 'S_t' },
  { key: 'cycle', name: 'Ciclo', color: DATA_COLORS.tertiary, symbol: 'C_t' },
  { key: 'noise', name: 'Ruido', color: DATA_COLORS.neutral, symbol: 'R_t' },
];

/**
 * Monthly tourists built as the sum of trend, seasonal pattern, cycle and
 * noise. The playback adds the enabled components one at a time and the
 * readouts decompose the value of one July.
 */
export function ComponentsView({
  title,
  initial,
  seed: seed0,
}: {
  title: string;
  initial: {
    trend: boolean;
    seasonal: boolean;
    cycle: boolean;
    noise: boolean;
    slope: number;
    amplitude: number;
    cycleMonths: number;
    noiseSd: number;
  };
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    { type: 'toggle', key: 'trend', label: 'Tendencia', default: initial.trend },
    { type: 'toggle', key: 'seasonal', label: 'Estacionalidad', default: initial.seasonal },
    { type: 'toggle', key: 'cycle', label: 'Ciclo', default: initial.cycle },
    { type: 'toggle', key: 'noise', label: 'Ruido', default: initial.noise },
    {
      type: 'number',
      key: 'slope',
      label: 'Pendiente de la tendencia',
      min: 0,
      max: 2,
      step: 0.05,
      default: initial.slope,
      unit: 'mil por mes',
      digits: 2,
    },
    {
      type: 'number',
      key: 'amplitude',
      label: 'Amplitud estacional',
      min: 0,
      max: 60,
      step: 1,
      default: initial.amplitude,
      unit: 'mil',
    },
    {
      type: 'number',
      key: 'cycleMonths',
      label: 'Duración del ciclo',
      min: 18,
      max: 96,
      step: 1,
      default: initial.cycleMonths,
      unit: 'meses',
    },
    {
      type: 'number',
      key: 'noiseSd',
      label: 'Desviación del ruido',
      min: 0,
      max: 15,
      step: 0.5,
      default: initial.noiseSd,
      unit: 'mil',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const v = parameters.values;
  const trend = Boolean(v.trend);
  const seasonal = Boolean(v.seasonal);
  const cycle = Boolean(v.cycle);
  const noise = Boolean(v.noise);
  const slope = Number(v.slope);
  const amplitude = Number(v.amplitude);
  const cycleMonths = Number(v.cycleMonths);
  const noiseSd = Number(v.noiseSd);
  const settings = { trend, seasonal, cycle, noise, slope, amplitude, cycleMonths, noiseSd };
  const seed = useSeed(seed0);
  const parts = useMemo(
    () =>
      buildComponents(
        MONTHS_SHOWN,
        { trend, seasonal, cycle, noise, slope, amplitude, cycleMonths, noiseSd },
        seed.seed,
      ),
    [trend, seasonal, cycle, noise, slope, amplitude, cycleMonths, noiseSd, seed.seed],
  );
  const settingsKey = JSON.stringify(settings);
  const enabled = PARTS.filter((p) => settings[p.key]);
  const labels = [
    'Nivel base de 100 mil turistas',
    ...enabled.map((p) => `Se suma: ${p.name.toLowerCase()}`),
  ];
  const { index, playback } = useStepTimeline({
    count: enabled.length,
    labels,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${settingsKey}`,
  });
  const added = enabled.slice(0, index);
  const partial = parts.trend.map((_, t) =>
    added.reduce(
      (sum, p) => sum + (p.key === 'trend' ? (parts.trend[t] ?? 0) - 100 : (parts[p.key][t] ?? 0)),
      100,
    ),
  );
  const g = (value: number) => formatNumber(value, 1);
  const at = (key: Key) => parts[key][READ_MONTH] ?? 0;
  const terms = added.map((p) => (p.key === 'trend' ? at('trend') : at(p.key)));
  const valueAt = partial[READ_MONTH] ?? 0;
  const termTex = added.length
    ? added
        .map((p, i) => {
          const value = terms[i] ?? 0;
          if (i === 0 && p.key === 'trend') return g(value);
          return `${value < 0 ? '-' : '+'} ${g(Math.abs(value))}`;
        })
        .join(' ')
    : '100';
  const prefix = added.length && added[0]?.key !== 'trend' ? '100 ' : '';
  const tex = `y_{\\text{jul}} = ${prefix}${termTex} = ${g(valueAt)}`;
  const monthName = `${MONTHS[READ_MONTH % 12]} del año ${Math.floor(READ_MONTH / 12) + 1}`;
  const description =
    `Serie mensual de turistas con ${added.length ? added.map((p) => p.name.toLowerCase()).join(', ') : 'solo el nivel base'}. ` +
    `En ${monthName} vale ${g(valueAt)} mil.`;
  const yDomain = range(parts.total.concat(parts.trend));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...PARTS.map((p) => ({
          label: `${p.name} en ${monthName}`,
          value: settings[p.key] ? `${g(at(p.key))} mil` : 'desactivado',
          color: p.color,
        })),
        {
          label: `Serie en ${monthName}`,
          value: `${g(valueAt)} mil`,
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Serie armada', color: DATA_COLORS.text, shape: 'line' },
        ...PARTS.map((p) => ({ label: p.name, color: p.color, shape: 'line' as const })),
      ]}
      description={description}
      dataTable={{
        caption: 'Componentes y serie por mes, en miles de turistas',
        columns: ['mes', 'tendencia', 'estacionalidad', 'ciclo', 'ruido', 'serie'],
        rows: parts.total.map((total, t) => [
          `${MONTHS[t % 12]} año ${Math.floor(t / 12) + 1}`,
          g(parts.trend[t] ?? 0),
          g(parts.seasonal[t] ?? 0),
          g(parts.cycle[t] ?? 0),
          g(parts.noise[t] ?? 0),
          g(total),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.stage}>{labels[index]}</p>
      <SeriesChart
        label={description}
        series={[{ points: toPoints(partial), color: DATA_COLORS.text, width: 2 }]}
        xDomain={[1, MONTHS_SHOWN]}
        yDomain={yDomain}
        xLabel="mes t"
        yLabel="turistas (miles)"
      >
        {({ x, y }) => (
          <circle cx={x(READ_MONTH + 1)} cy={y(valueAt)} r={5} fill={DATA_COLORS.highlight} />
        )}
      </SeriesChart>
      <div className={styles.pair}>
        {PARTS.map((p) => {
          const values = parts[p.key];
          const isOn = added.some((a) => a.key === p.key);
          const domain = p.key === 'trend' ? range(values) : range([...values, -1, 1]);
          return (
            <div key={p.key}>
              <p className={styles.panelTitle}>
                {p.name} {isOn ? '' : '(aún no sumada)'}
              </p>
              <SeriesChart
                label={`${p.name} por mes`}
                series={[
                  { points: toPoints(values), color: p.color, width: isOn ? 2 : 1, dashed: !isOn },
                ]}
                xDomain={[1, MONTHS_SHOWN]}
                yDomain={domain}
                xLabel="mes t"
                yLabel="miles"
                aspect={0.4}
                minHeight={140}
                maxHeight={180}
              />
            </div>
          );
        })}
      </div>
    </VizFrame>
  );
}
