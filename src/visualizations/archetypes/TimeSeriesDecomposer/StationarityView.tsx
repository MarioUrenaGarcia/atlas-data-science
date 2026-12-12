import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { mean, range, simpleProcess, toPoints, type SimpleProcess } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const PATHS = 300;
const DRAWN = 30;
const LENGTH = 120;
const SNAPSHOTS = [20, 63, 110] as const;
const STEPS_PER_SECOND = 10;
const SNAPSHOT_COLORS = [DATA_COLORS.primary, DATA_COLORS.secondary, DATA_COLORS.tertiary];

const NAMES: Record<SimpleProcess, string> = {
  ruido: 'ruido blanco',
  ar1: 'AR(1)',
  caminata: 'caminata aleatoria',
  tendencia: 'serie con tendencia',
  estacional: 'serie con estacionalidad',
  diferencia: 'diferencia de una caminata',
};

/**
 * Many paths of the same process and the histogram of their values at three
 * moments. For a stationary process the three histograms coincide; a random
 * walk spreads out and a trend or a seasonal pattern moves them.
 */
export function StationarityView({
  title,
  process: process0,
  phi: phi0,
  seed: seed0,
}: {
  title: string;
  process: SimpleProcess;
  phi: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'proceso',
      label: 'Proceso',
      options: (['ruido', 'ar1', 'caminata', 'tendencia', 'estacional'] as const).map((v) => ({
        value: v,
        label: NAMES[v],
      })),
      default: process0,
    },
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente del AR(1)',
      min: -0.95,
      max: 0.95,
      step: 0.05,
      default: phi0,
      symbol: 'φ',
      digits: 2,
      shownWhen: { key: 'proceso', values: ['ar1'] },
    },
  ];
  const parameters = useParameters(definitions);
  const kind = String(parameters.values.proceso) as SimpleProcess;
  const phi = Number(parameters.values.phi);
  const seed = useSeed(seed0);
  const paths = useMemo(
    () =>
      Array.from({ length: PATHS }, (_, i) =>
        simpleProcess(kind, LENGTH, seed.seed + 7919 * i, phi),
      ),
    [kind, phi, seed.seed],
  );
  const { index: t, playback } = useStepTimeline({
    count: LENGTH,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${kind}|${phi}`,
  });
  const all = paths.flat();
  const [lo, hi] = range(all, 0.02);
  const width = (hi - lo) / 24;
  const snapshots = SNAPSHOTS.map((time) => {
    const values = paths.map((p) => p[time - 1] ?? 0);
    const m = mean(values);
    const v = values.reduce((a, x) => a + (x - m) ** 2, 0) / (PATHS - 1);
    const counts = Array.from({ length: 24 }, () => 0);
    for (const x of values) {
      const b = Math.min(23, Math.max(0, Math.floor((x - lo) / width)));
      counts[b] = (counts[b] ?? 0) + 1;
    }
    return { time, mean: m, variance: v, densities: counts.map((c) => c / (PATHS * width)) };
  });
  const reached = snapshots.filter((s) => t >= s.time);
  const g = (v: number) => formatNumber(v, 2);
  const theory =
    kind === 'ar1'
      ? `\\gamma(0) = \\frac{1}{1 - ${g(phi)}^2} = ${g(1 / (1 - phi * phi))}`
      : kind === 'caminata'
        ? `\\operatorname{Var}(y_t) = t\\,\\sigma^2`
        : kind === 'ruido'
          ? '\\operatorname{Var}(y_t) = \\sigma^2 = 1'
          : '\\mathbb{E}[y_t] \\text{ cambia con } t';
  const last = reached[reached.length - 1];
  const tex = last
    ? `t = ${last.time}:\\ \\bar{y} = ${g(last.mean)},\\ s^2 = ${g(last.variance)};\\quad ${theory}`
    : theory;
  const description =
    `${PATHS} trayectorias de ${NAMES[kind]}, tiempo ${t} de ${LENGTH}. ` +
    reached
      .map((s) => `En t = ${s.time}: media ${g(s.mean)}, varianza ${g(s.variance)}.`)
      .join(' ');
  const maxDensity = Math.max(0.05, ...snapshots.flatMap((s) => s.densities));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Tiempo', value: `${t} de ${LENGTH}` },
        ...snapshots.map((s, i) => ({
          label: `Media y varianza en t = ${s.time}`,
          value: t >= s.time ? `${g(s.mean)} y ${g(s.variance)}` : 'aún no',
          color: SNAPSHOT_COLORS[i],
        })),
      ]}
      legend={[
        { label: `${DRAWN} trayectorias`, color: DATA_COLORS.neutral, shape: 'line' },
        ...snapshots.map((s, i) => ({
          label: `Corte en t = ${s.time}`,
          color: SNAPSHOT_COLORS[i] ?? DATA_COLORS.primary,
          shape: 'square' as const,
        })),
      ]}
      description={description}
      dataTable={{
        caption: 'Media y varianza entre trayectorias en cada corte',
        columns: ['t', 'media', 'varianza'],
        rows: snapshots.map((s) => [s.time, g(s.mean), g(s.variance)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={paths.slice(0, DRAWN).map((p) => ({
          points: toPoints(p.slice(0, t)),
          color: DATA_COLORS.neutral,
          width: 0.8,
        }))}
        xDomain={[1, LENGTH]}
        yDomain={[lo, hi]}
        xLabel="tiempo t"
        yLabel="valor del proceso"
        aspect={0.38}
      >
        {({ x, box }) =>
          snapshots.map((s, i) => (
            <line
              key={s.time}
              x1={x(s.time)}
              x2={x(s.time)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={SNAPSHOT_COLORS[i]}
              strokeWidth={t >= s.time ? 2.5 : 1}
              strokeDasharray={t >= s.time ? undefined : '4 3'}
            />
          ))
        }
      </SeriesChart>
      <div className={styles.pair}>
        {snapshots.map((s, i) => (
          <div key={s.time}>
            <p className={styles.panelTitle}>Valores en t = {s.time}</p>
            <DensityHistogram
              start={lo}
              width={width}
              densities={t >= s.time ? s.densities : s.densities.map(() => 0)}
              domain={[lo, hi]}
              label={`Histograma de las trayectorias en t = ${s.time}`}
              axisLabel="valor"
              minTop={maxDensity}
              aspect={0.6}
              minHeight={160}
              color={SNAPSHOT_COLORS[i]}
            />
          </div>
        ))}
      </div>
      <p className={styles.caption}>
        Los tres histogramas usan la misma escala: si el proceso es estacionario tienen la misma
        posición y el mismo ancho.
      </p>
    </VizFrame>
  );
}
