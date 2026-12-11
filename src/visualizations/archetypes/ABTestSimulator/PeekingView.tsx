import { useMemo, useState } from 'react';
import { twoProportionTest } from '../../../lib/experiments/index.ts';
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
import type { PeekingConfig } from './schema.ts';
import { TimeChart } from './TimeChart.tsx';

const LOOKS_PER_SECOND = 3;
const ALPHA = 0.05;
const MAX_PATHS = 60;

/** Many experiments whose p-values are checked after every batch of users. */
export function PeekingView({
  config,
  title,
  conceptId,
}: {
  config: PeekingConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'revisiones',
        label: 'Revisiones durante el experimento',
        min: 1,
        max: 60,
        step: 1,
        default: config.revisiones,
      },
      {
        type: 'number',
        key: 'efecto',
        label: 'Mejora relativa real de B',
        min: 0,
        max: 0.3,
        step: 0.01,
        default: config.efectoRelativo ?? 0,
        digits: 2,
      },
    ],
    [config.revisiones, config.efectoRelativo],
  );
  const parameters = useParameters(definitions);
  const looks = Number(parameters.values.revisiones);
  const lift = Number(parameters.values.efecto);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  // The total number of users is fixed; more looks mean smaller batches between them.
  const total = config.usuariosPorRevision * config.revisiones;
  const paths = useMemo(() => {
    const random = new Random(seed.seed + 31 * run);
    const pB = Math.min(0.999, config.tasa * (1 + lift));
    return Array.from({ length: config.experimentos }, () => {
      let nA = 0;
      let cA = 0;
      let nB = 0;
      let cB = 0;
      const ps: number[] = [];
      for (let k = 1; k <= looks; k += 1) {
        const batch = Math.round((total * k) / looks) - Math.round((total * (k - 1)) / looks);
        const a = random.binomial(batch, 0.5);
        nA += a;
        nB += batch - a;
        cA += random.binomial(a, config.tasa);
        cB += random.binomial(batch - a, pB);
        ps.push(twoProportionTest(cA, nA, cB, nB).pValue);
      }
      return ps;
    });
  }, [seed.seed, run, config.experimentos, config.tasa, lift, looks, total]);
  const reducedMotion = useReducedMotion();
  const [shown, update] = useResettableState<number>(`${looks}|${lift}|${seed.seed}|${run}`, () =>
    reducedMotion ? looks : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(looks, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: Math.max(LOOKS_PER_SECOND, looks / 8),
    done: shown >= looks,
  });
  const stoppedEarly = paths.filter((ps) => ps.slice(0, shown).some((p) => p < ALPHA)).length;
  const finalOnly =
    shown >= looks ? paths.filter((ps) => (ps[looks - 1] ?? 1) < ALPHA).length : Number.NaN;
  const E = config.experimentos;
  const header = `P(\\text{algún } p < 0.05 \\text{ en } ${shown} \\text{ revisiones}) \\approx \\frac{${stoppedEarly}}{${E}} = ${formatNumber(stoppedEarly / E, 3)}`;
  const description =
    `${E} experimentos ${lift === 0 ? 'sin diferencia real' : `con mejora real de ${formatNumber(lift * 100, 0)} %`}, revisados ${looks} veces. ` +
    `Tras ${shown} revisiones, ${stoppedEarly} experimentos ya mostraron alguna vez p menor que 0.05` +
    (Number.isFinite(finalOnly) ? `; mirando solo al final, ${finalOnly}.` : '.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Experimentos', value: String(E) },
        { label: 'Usuarios por experimento', value: String(total) },
        { label: 'Revisión actual', value: `${shown} de ${looks}` },
        {
          label: lift === 0 ? 'Falsos positivos espiando' : 'Detectados espiando',
          value: `${stoppedEarly} (${pct(stoppedEarly / E, 1)})`,
          color: DATA_COLORS.negative,
        },
        {
          label:
            lift === 0
              ? 'Falsos positivos mirando solo al final'
              : 'Detectados mirando solo al final',
          value: Number.isFinite(finalOnly)
            ? `${finalOnly} (${pct(finalOnly / E, 1)})`
            : 'al terminar',
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Experimento que nunca cruzó 0.05', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Experimento que cruzó 0.05 en alguna revisión',
          color: DATA_COLORS.negative,
          shape: 'line',
        },
        { label: 'Umbral p = 0.05', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>Valor p de cada experimento después de cada revisión</p>
      <TimeChart
        label={description}
        length={looks}
        yDomain={[0, 1]}
        xLabel="Revisión"
        yLabel="Valor p"
        references={[{ value: ALPHA, color: DATA_COLORS.text, label: 'p = 0.05' }]}
        series={paths.slice(0, MAX_PATHS).map((ps) => ({
          values: ps.slice(0, shown),
          color: ps.slice(0, shown).some((p) => p < ALPHA)
            ? DATA_COLORS.negative
            : DATA_COLORS.neutral,
          width: 1.2,
          opacity: 0.65,
        }))}
      />
    </VizFrame>
  );
}
