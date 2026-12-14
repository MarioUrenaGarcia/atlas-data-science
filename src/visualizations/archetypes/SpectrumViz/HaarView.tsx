import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { haarStep } from '../../../lib/timeseries/index.ts';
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

const LENGTH = 64;

function inverseHaar(
  approximation: readonly number[],
  details: readonly (readonly number[])[],
): number[] {
  let a = [...approximation];
  for (let level = details.length - 1; level >= 0; level -= 1) {
    const d = details[level] ?? [];
    const next: number[] = [];
    a.forEach((v, i) => {
      next.push((v + (d[i] ?? 0)) / Math.SQRT2);
      next.push((v - (d[i] ?? 0)) / Math.SQRT2);
    });
    a = next;
  }
  return a;
}

/**
 * Haar wavelet decomposition: one level per step splits the current
 * approximation into a coarser approximation and detail coefficients. A
 * threshold sets small details to zero and the reconstruction shows what is lost.
 */
export function HaarView({
  title,
  threshold: threshold0,
  data,
  seed: seed0,
}: {
  title: string;
  threshold: number;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'umbral',
      label: 'Umbral para anular detalles',
      min: 0,
      max: 3,
      step: 0.05,
      default: threshold0,
      symbol: 'λ',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const threshold = Number(parameters.values.umbral);
  const seed = useSeed(seed0);
  const dataKey = data ? data.join(',') : '';
  const x = useMemo(() => {
    if (dataKey) return dataKey.split(',').map(Number);
    const random = new Random(seed.seed);
    return Array.from(
      { length: LENGTH },
      (_, t) =>
        (t >= 24 ? 3 : 0) +
        (t >= 44 && t < 56 ? Math.sin(Math.PI * t * 0.9) : 0) +
        0.15 * random.normal(),
    );
  }, [dataKey, seed.seed]);
  const n = x.length;
  const levels = Math.round(Math.log2(n));
  const decomposition = useMemo(() => {
    const details: number[][] = [];
    const approximations: number[][] = [];
    let a = [...x];
    for (let l = 0; l < levels; l += 1) {
      const step = haarStep(a);
      details.push(step.detail);
      approximations.push(step.approximation);
      a = step.approximation;
    }
    return { details, approximations };
  }, [x, levels]);
  const { index, playback } = useStepTimeline({
    count: levels + 1,
    labels: [
      'Señal',
      ...Array.from({ length: levels }, (_, l) => `Nivel ${l + 1}`),
      'Reconstrucción con umbral',
    ],
    rate: 0.8,
    resetKey: `${dataKey}|${seed.seed}|${threshold}`,
  });
  const shownLevels = Math.min(index, levels);
  const kept = decomposition.details.map((d) => d.map((v) => (Math.abs(v) < threshold ? 0 : v)));
  const zeroed = decomposition.details.flat().filter((v) => Math.abs(v) < threshold).length;
  const total = decomposition.details.flat().length;
  const recon = inverseHaar(decomposition.approximations[levels - 1] ?? [], kept);
  const err = Math.sqrt(recon.reduce((a, v, t) => a + (v - (x[t] ?? 0)) ** 2, 0) / n);
  const energy = x.reduce((a, v) => a + v * v, 0);
  const coefEnergy =
    (decomposition.approximations[levels - 1] ?? []).reduce((a, v) => a + v * v, 0) +
    decomposition.details.flat().reduce((a, v) => a + v * v, 0);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const cur = shownLevels > 0 ? shownLevels - 1 : -1;
  const tex =
    cur < 0
      ? `\\sum x_t^2 = ${g(energy)}`
      : index > levels
        ? `\\text{detalles anulados: } ${zeroed} \\text{ de } ${total},\\quad \\text{error} = ${g(err, 3)}`
        : `a^{(${cur + 1})} = (${(decomposition.approximations[cur] ?? [])
            .slice(0, 4)
            .map((v) => g(v))
            .join(
              ',\\ ',
            )}${(decomposition.approximations[cur]?.length ?? 0) > 4 ? ',\\dots' : ''}),\\quad d^{(${cur + 1})} = (${(
            decomposition.details[cur] ?? []
          )
            .slice(0, 4)
            .map((v) => g(v))
            .join(',\\ ')}${(decomposition.details[cur]?.length ?? 0) > 4 ? ',\\dots' : ''})`;
  const description =
    `Descomposición de Haar de ${n} datos en ${levels} niveles. Energía de la señal ${g(energy)} y de los coeficientes ${g(coefEnergy)}. ` +
    `Con umbral ${g(threshold)} se anulan ${zeroed} de ${total} detalles y el error de reconstrucción es ${g(err, 3)}.`;
  const lim = Math.max(1, ...x.map((v) => Math.abs(v))) * 1.15;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={dataKey ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Energía de la señal', value: g(energy) },
        { label: 'Energía de los coeficientes', value: g(coefEnergy), color: DATA_COLORS.primary },
        {
          label: 'Detalles anulados',
          value: `${zeroed} de ${total}`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Error de reconstrucción', value: g(err, 3) },
      ]}
      legend={[
        { label: 'Señal', color: DATA_COLORS.muted, shape: 'line' },
        { label: 'Reconstrucción con umbral', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Coeficiente de detalle', color: DATA_COLORS.primary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Coeficientes por nivel',
        columns: ['nivel', 'aproximación', 'detalle'],
        rows: decomposition.details.map((d, l) => [
          l + 1,
          (decomposition.approximations[l] ?? [])
            .slice(0, 8)
            .map((v) => g(v))
            .join(', '),
          d
            .slice(0, 8)
            .map((v) => g(v))
            .join(', '),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Señal y reconstrucción"
        series={[
          { points: x.map((v, t) => ({ x: t + 1, y: v })), color: DATA_COLORS.muted, width: 1.4 },
          ...(index > levels
            ? [
                {
                  points: recon.map((v, t) => ({ x: t + 1, y: v })),
                  color: DATA_COLORS.highlight,
                  width: 2.2,
                },
              ]
            : []),
        ]}
        xDomain={[1, n]}
        yDomain={[Math.min(-1, ...x) * 1.15, lim]}
        xLabel="tiempo t"
        yLabel="señal"
        aspect={0.28}
        minHeight={140}
      />
      {decomposition.details.slice(0, shownLevels).map((d, l) => (
        <div key={l}>
          <p className={styles.panelTitle}>
            Detalles del nivel {l + 1} ({d.length} coeficientes)
          </p>
          <Correlogram
            values={d.map((v) => (Math.abs(v) < threshold && index > levels ? 0 : v))}
            label={`Detalles del nivel ${l + 1}`}
            yLabel="detalle"
            xLabel="posición"
            domain={[-Math.max(1, ...d.map(Math.abs)) * 1.1, Math.max(1, ...d.map(Math.abs)) * 1.1]}
            aspect={0.22}
            minHeight={130}
          />
        </div>
      ))}
    </VizFrame>
  );
}
