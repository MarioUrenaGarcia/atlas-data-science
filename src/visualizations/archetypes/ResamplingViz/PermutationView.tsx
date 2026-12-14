import { useMemo } from 'react';
import { choose } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { labelledDifference, permutationPValue } from '../../../lib/inference/resampling.ts';
import { tTestWelch } from '../../../lib/inference/tests.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, median } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChipRows, chipRowsHeight } from './Chips.tsx';
import { ReplicateHistogram } from './ReplicateHistogram.tsx';
import styles from './ResamplingViz.module.css';

const PERMUTATIONS = 500;
const BASE_DAYS = 10;
const SCALE_DAYS = 2.5;
const DRUG = DATA_COLORS.tertiary;
const PLACEBO = DATA_COLORS.primary;

interface PermutationViewProps {
  title: string;
  n: number;
  effect: number;
  statistic: 'media' | 'mediana';
  seed: SeedState;
}

/**
 * Recovery days with a drug and with a placebo. If the drug does nothing, the
 * labels are arbitrary: shuffling them gives the null distribution of the
 * difference, and the p-value is the share of shuffles at least as extreme.
 */
export function PermutationView({
  title,
  n: n0,
  effect: e0,
  statistic: s0,
  seed,
}: PermutationViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Pacientes por grupo',
        symbol: 'n',
        min: 3,
        max: 15,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Días que ahorra el fármaco',
        symbol: 'δ',
        unit: 'días',
        min: 0,
        max: 6,
        step: 0.25,
        default: e0 * SCALE_DAYS,
        digits: 2,
      },
      {
        type: 'select',
        key: 'statistic',
        label: 'Estadístico',
        options: [
          { value: 'media', label: 'Diferencia de medias' },
          { value: 'mediana', label: 'Diferencia de medianas' },
        ],
        default: s0,
      },
    ],
    [n0, e0, s0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const effect = Number(parameters.values.effect);
  const statistic = String(parameters.values.statistic) === 'mediana' ? 'mediana' : 'media';
  const stat = statistic === 'media' ? mean : median;

  const { values, labels, permutations } = useMemo(() => {
    const g = new Random(seed.seed);
    const round = (v: number) => Math.round(v * 10) / 10;
    const drug = Array.from({ length: n }, () =>
      round(BASE_DAYS - effect + SCALE_DAYS * g.normal(0, 1)),
    );
    const placebo = Array.from({ length: n }, () => round(BASE_DAYS + SCALE_DAYS * g.normal(0, 1)));
    const base = [...drug.map(() => true), ...placebo.map(() => false)];
    return {
      values: [...drug, ...placebo],
      labels: base,
      permutations: Array.from({ length: PERMUTATIONS }, () => g.shuffle(base)),
    };
  }, [seed.seed, n, effect]);
  const differences = useMemo(
    () => permutations.map((l) => labelledDifference(values, l, stat)),
    [permutations, values, stat],
  );
  const observed = labelledDifference(values, labels, stat);
  const welch = tTestWelch(values.slice(0, n), values.slice(n));

  const { index: shown, playback } = useStepTimeline({
    count: PERMUTATIONS,
    rate: 25,
    resetKey: `${seed.seed}|${n}|${effect}|${statistic}`,
  });
  const done = differences.slice(0, shown);
  const extreme = done.filter((d) => Math.abs(d) >= Math.abs(observed) - 1e-12).length;
  const pValue = shown ? permutationPValue(observed, done) : NaN;
  const currentLabels = shown ? (permutations[shown - 1] as boolean[]) : labels;
  const currentDiff = shown ? (differences[shown - 1] as number) : observed;
  const arrangements = choose(2 * n, n);
  const statTex = statistic === 'media' ? '\\bar{x}' : '\\tilde{x}';

  const header = shown
    ? `\\text{permutación } ${shown}:\\ ${statTex}_F^{*} - ${statTex}_P^{*} = ${formatNumber(currentDiff, 2)},\\quad p \\approx \\frac{${extreme} + 1}{${shown} + 1} = ${formatNumber(pValue, 4)}`
    : `\\text{observado: } ${statTex}_F - ${statTex}_P = ${formatNumber(observed, 2)} \\text{ días}`;
  const description =
    `${n} pacientes con fármaco y ${n} con placebo; diferencia observada ${formatNumber(observed, 2)} días. ` +
    `${shown} permutaciones de etiquetas, ${extreme} con diferencia al menos tan extrema; valor p ${shown ? formatNumber(pValue, 4) : 'pendiente'}. ` +
    `La t de Welch da valor p ${formatNumber(welch.pValue, 4)}.`;
  const spread = Math.max(...differences.map(Math.abs), Math.abs(observed)) * 1.08 || 1;
  const perRow = Math.min(15, n);

  const chips = (group: boolean) =>
    values
      .map((v, i) => ({ v, i }))
      .filter(({ i }) => currentLabels[i] === group)
      .map(({ v, i }) => ({ value: v, color: labels[i] ? DRUG : PLACEBO }));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Diferencia observada (fármaco - placebo)',
          value: `${formatNumber(observed, 2)} días`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Permutaciones hechas', value: `${shown} de ${PERMUTATIONS}` },
        { label: 'Al menos tan extremas', value: String(extreme), color: DATA_COLORS.negative },
        { label: 'Valor p de permutación', value: shown ? formatNumber(pValue, 4) : 'pendiente' },
        { label: 'Valor p de la t de Welch', value: formatNumber(welch.pValue, 4) },
        { label: 'Asignaciones posibles C(2n, n)', value: formatNumber(arrangements, 0) },
      ]}
      legend={[
        { label: 'Paciente que en realidad tomó el fármaco', color: DRUG, shape: 'circle' },
        { label: 'Paciente que en realidad tomó placebo', color: PLACEBO, shape: 'circle' },
        { label: 'Permutación al menos tan extrema', color: DATA_COLORS.negative, shape: 'square' },
        { label: 'Diferencia observada', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Días de recuperación por grupo original',
        columns: ['Paciente', 'Grupo original', 'Días', 'Etiqueta en la permutación actual'],
        rows: values.map((v, i) => [
          i + 1,
          labels[i] ? 'fármaco' : 'placebo',
          formatNumber(v, 1),
          currentLabels[i] ? 'fármaco' : 'placebo',
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={`Asignación de etiquetas ${shown ? `de la permutación ${shown}` : 'original'}`}
        aspect={0.05}
        minHeight={30 + 2 * chipRowsHeight(n, perRow)}
        maxHeight={40 + 2 * chipRowsHeight(n, perRow)}
        margins={{ top: 10, right: 10, bottom: 6, left: 96 }}
      >
        {(box) => (
          <g aria-hidden="true">
            <ChipRows
              chips={chips(true)}
              left={box.inner.left}
              top={box.inner.top}
              width={box.inner.width}
              perRow={perRow}
              title={shown ? 'Etiqueta F' : 'Fármaco'}
            />
            <ChipRows
              chips={chips(false)}
              left={box.inner.left}
              top={box.inner.top + chipRowsHeight(n, perRow) + 12}
              width={box.inner.width}
              perRow={perRow}
              title={shown ? 'Etiqueta P' : 'Placebo'}
            />
          </g>
        )}
      </ChartSvg>
      <p className={styles.note}>
        Cada ficha es un paciente con sus días de recuperación; su color dice qué tomó en realidad.
        En cada permutación las etiquetas se reparten al azar entre los mismos {2 * n} números y se
        recalcula la diferencia.
      </p>
      <ReplicateHistogram
        values={done}
        domain={[-spread, spread]}
        highlight={(d) => Math.abs(d) >= Math.abs(observed) - 1e-12}
        markers={[{ value: observed, color: DATA_COLORS.highlight, label: 'observada' }]}
        xLabel="Diferencia F - P en la permutación (días)"
        label="Distribución de permutación de la diferencia"
        note="Histograma de las diferencias obtenidas al repartir las etiquetas al azar: es la distribución de la diferencia si el fármaco no tuviera efecto. En rojo, las permutaciones al menos tan extremas como lo observado (en valor absoluto)."
      />
    </VizFrame>
  );
}
