import { useMemo, useState } from 'react';
import {
  sequentialBoundary,
  twoProportionTest,
  type BoundaryKind,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ABTestSimulator.module.css';
import { pct } from './format.ts';
import type { SequentialConfig } from './schema.ts';
import { TimeChart } from './TimeChart.tsx';

type Boundary = BoundaryKind | 'ninguna';

const BOUNDARY_LABELS: Record<Boundary, string> = {
  pocock: 'Pocock: frontera constante',
  'obrien-fleming': "O'Brien-Fleming: estricta al inicio",
  ninguna: 'Sin corrección: 1.96 en cada revisión',
};
const LOOKS_PER_SECOND = 1.5;
const MAX_PATHS = 50;

/** Group sequential monitoring: z statistics after each look against stopping boundaries. */
export function SequentialView({
  config,
  title,
  conceptId,
}: {
  config: SequentialConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'frontera',
        label: 'Frontera de detención',
        options: (['pocock', 'obrien-fleming', 'ninguna'] as const).map((b) => ({
          value: b,
          label: BOUNDARY_LABELS[b],
        })),
        default: config.frontera,
      },
      {
        type: 'number',
        key: 'efecto',
        label: 'Mejora relativa real de B',
        min: 0,
        max: 0.4,
        step: 0.01,
        default: config.efectoRelativo,
        digits: 2,
      },
    ],
    [config.frontera, config.efectoRelativo],
  );
  const parameters = useParameters(definitions);
  const boundary = String(parameters.values.frontera) as Boundary;
  const lift = Number(parameters.values.efecto);
  const K = config.revisiones;
  const limits = Array.from({ length: K }, (_, k) =>
    boundary === 'ninguna' ? 1.96 : sequentialBoundary(boundary, K, k + 1),
  );
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const paths = useMemo(() => {
    const random = new Random(seed.seed + 17 * run);
    const pB = Math.min(0.999, config.tasa * (1 + lift));
    return Array.from({ length: config.experimentos }, () => {
      let nA = 0;
      let cA = 0;
      let nB = 0;
      let cB = 0;
      return Array.from({ length: K }, () => {
        const a = random.binomial(config.usuariosPorRevision, 0.5);
        nA += a;
        nB += config.usuariosPorRevision - a;
        cA += random.binomial(a, config.tasa);
        cB += random.binomial(config.usuariosPorRevision - a, pB);
        return twoProportionTest(cA, nA, cB, nB).z;
      });
    });
  }, [seed.seed, run, config.experimentos, config.tasa, config.usuariosPorRevision, lift, K]);
  const reducedMotion = useReducedMotion();
  const [shown, update] = useResettableState<number>(
    `${boundary}|${lift}|${seed.seed}|${run}`,
    () => (reducedMotion ? K : 1),
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(K, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: LOOKS_PER_SECOND,
    done: shown >= K,
  });
  const stopAt = (zs: number[]) =>
    zs.findIndex((z, k) => k < shown && Math.abs(z) >= (limits[k] ?? 1.96));
  const stops = paths.map(stopAt);
  const rejected = stops.filter((s) => s >= 0).length;
  const looksUsed = stops.reduce((a, s) => a + (s >= 0 ? s + 1 : shown), 0) / paths.length;
  const E = config.experimentos;
  const header = `|Z_k| \\ge c_k:\\ ${limits
    .slice(0, Math.min(K, 5))
    .map((c, k) => `c_{${k + 1}} = ${formatNumber(c, 2)}`)
    .join(
      ',\\ ',
    )}${K > 5 ? ',\\ \\dots' : ''}\\quad \\Rightarrow\\ \\frac{${rejected}}{${E}} \\text{ detenidos}`;
  const description =
    `${E} experimentos con ${K} revisiones y frontera ${BOUNDARY_LABELS[boundary].toLowerCase()}. ` +
    `${lift === 0 ? 'Sin efecto real' : `Con mejora real de ${formatNumber(lift * 100, 0)} %`}: ${rejected} experimentos se detuvieron declarando diferencia tras ${shown} revisiones.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Revisión actual', value: `${shown} de ${K}` },
        {
          label: lift === 0 ? 'Falsos positivos' : 'Diferencias detectadas',
          value: `${rejected} de ${E} (${pct(rejected / E, 1)})`,
          color: DATA_COLORS.negative,
        },
        { label: 'Revisiones usadas en promedio', value: formatNumber(looksUsed, 2) },
        {
          label: 'Frontera en la última revisión',
          value: formatNumber(limits[K - 1] ?? 1.96, 3),
          color: DATA_COLORS.text,
        },
      ]}
      legend={[
        { label: 'Experimento en curso', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Experimento detenido al cruzar la frontera',
          color: DATA_COLORS.negative,
          shape: 'line',
        },
        { label: 'Fronteras de detención', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>Estadístico z acumulado de cada experimento en cada revisión</p>
      <TimeChart
        label={description}
        length={K}
        yDomain={[-5, 5]}
        xLabel="Revisión"
        yLabel="Estadístico z"
        series={[
          { values: limits, color: DATA_COLORS.text, dashed: true, width: 2 },
          { values: limits.map((c) => -c), color: DATA_COLORS.text, dashed: true, width: 2 },
          ...paths.slice(0, MAX_PATHS).map((zs) => {
            const s = stopAt(zs);
            return {
              values: zs.slice(0, s >= 0 ? s + 1 : shown),
              color: s >= 0 ? DATA_COLORS.negative : DATA_COLORS.neutral,
              width: 1.2,
              opacity: 0.65,
            };
          }),
        ]}
      />
    </VizFrame>
  );
}
