import { useMemo } from 'react';
import { studentT } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { quantile } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ReplicateHistogram } from './ReplicateHistogram.tsx';
import {
  bootstrapRun,
  drawConsumptionSample,
  intervalsFrom,
  METHOD_NAMES,
  METHOD_OPTIONS,
  populationValue,
  STATISTIC_FUNCTIONS,
  STATISTIC_NAMES,
  STATISTIC_OPTIONS,
  STATISTIC_TEX,
  type IntervalMethod,
  type StatisticId,
} from './shared.ts';

const ALPHA = 0.05;
const MIN_FOR_INTERVAL = 40;
const METHOD_COLORS: Record<IntervalMethod, string> = {
  percentil: DATA_COLORS.olive,
  bca: DATA_COLORS.quaternary,
  'bootstrap-t': DATA_COLORS.secondary,
  normal: DATA_COLORS.neutral,
};
const METHODS: IntervalMethod[] = ['percentil', 'bca', 'bootstrap-t', 'normal'];

interface IntervalsViewProps {
  title: string;
  n: number;
  statistic: StatisticId;
  method: IntervalMethod;
  B: number;
  seed: SeedState;
}

/**
 * One sample of water consumption and B bootstrap resamples; the four
 * interval methods are recomputed as the replicates accumulate. The selected
 * method is drawn on top; for bootstrap-t the studentized replicates are shown
 * next to the t distribution that a classical interval would use.
 */
export function IntervalsView({
  title,
  n: n0,
  statistic: s0,
  method: m0,
  B: b0,
  seed,
}: IntervalsViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Hogares en la muestra',
        symbol: 'n',
        min: 5,
        max: 40,
        step: 1,
        default: n0,
      },
      {
        type: 'select',
        key: 'statistic',
        label: 'Estadístico',
        options: STATISTIC_OPTIONS,
        default: s0,
      },
      {
        type: 'select',
        key: 'method',
        label: 'Método resaltado',
        options: METHOD_OPTIONS,
        default: m0,
      },
      {
        type: 'number',
        key: 'B',
        label: 'Réplicas bootstrap',
        symbol: 'B',
        min: 200,
        max: 2000,
        step: 100,
        default: b0,
      },
    ],
    [n0, s0, m0, b0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const statistic = String(parameters.values.statistic) as StatisticId;
  const method = String(parameters.values.method) as IntervalMethod;
  const B = Number(parameters.values.B);
  const stat = STATISTIC_FUNCTIONS[statistic];

  const sample = useMemo(() => drawConsumptionSample(new Random(seed.seed), n), [seed.seed, n]);
  const run = useMemo(
    () => bootstrapRun(new Random(seed.seed + 1), sample, stat, B),
    [seed.seed, sample, stat, B],
  );
  const estimate = stat(sample);
  const target = populationValue(statistic);
  const { index: shown, playback } = useStepTimeline({
    count: B,
    rate: B / 10,
    resetKey: `${seed.seed}|${n}|${statistic}|${B}`,
  });
  const done = run.values.slice(0, shown);
  const ready = shown >= MIN_FOR_INTERVAL;
  const set = ready ? intervalsFrom(sample, stat, done, run.tStar.slice(0, shown), ALPHA) : null;
  const tex = STATISTIC_TEX[statistic];
  const fmt = (v: number) => formatNumber(v, 2);

  const header = !set
    ? `${tex} = ${fmt(estimate)},\\quad \\text{se acumulan las réplicas } ${tex}^{*}_1, \\dots, ${tex}^{*}_{${B}}`
    : method === 'percentil'
      ? `[\\,${tex}^{*}_{(0.025)},\\ ${tex}^{*}_{(0.975)}\\,] = [${fmt(set.percentil.lower)},\\ ${fmt(set.percentil.upper)}]`
      : method === 'bca'
        ? `\\hat{z}_0 = ${formatNumber(set.z0, 3)},\\ \\hat{a} = ${formatNumber(set.acceleration, 3)}\\ \\Rightarrow\\ [${fmt(set.bca.lower)},\\ ${fmt(set.bca.upper)}]`
        : method === 'bootstrap-t'
          ? `[\\,${tex} - t^{*}_{(0.975)}\\,\\widehat{\\text{ee}},\\ ${tex} - t^{*}_{(0.025)}\\,\\widehat{\\text{ee}}\\,] = [${fmt(set['bootstrap-t'].lower)},\\ ${fmt(set['bootstrap-t'].upper)}]`
          : `${tex} \\pm 1.96\\,\\widehat{\\text{ee}}_{\\text{boot}} = [${fmt(set.normal.lower)},\\ ${fmt(set.normal.upper)}]`;

  const description =
    `Muestra de ${n} hogares, ${STATISTIC_NAMES[statistic]} ${fmt(estimate)}; ${shown} de ${B} réplicas. ` +
    (set
      ? METHODS.map(
          (m) => `${METHOD_NAMES[m]}: de ${fmt(set[m].lower)} a ${fmt(set[m].upper)}`,
        ).join('; ') + `. Valor en la población ${fmt(target)}.`
      : `Los intervalos aparecen a partir de ${MIN_FOR_INTERVAL} réplicas.`);

  const sorted = [...run.values, estimate].sort((a, b) => a - b);
  const lo = sorted[Math.floor(0.002 * (sorted.length - 1))] as number;
  const hi = sorted[Math.ceil(0.998 * (sorted.length - 1))] as number;
  const pad = (hi - lo) * 0.08 || 1;
  const tValues = run.tStar.slice(0, shown).filter(Number.isFinite);
  const tLaw = studentT(n - 1);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `${STATISTIC_NAMES[statistic]} de la muestra`,
          value: fmt(estimate),
          color: DATA_COLORS.highlight,
        },
        { label: 'Réplicas', value: `${shown} de ${B}` },
        ...METHODS.map((m) => ({
          label: `Intervalo ${METHOD_NAMES[m]} al 95 %`,
          value: set ? `${fmt(set[m].lower)} a ${fmt(set[m].upper)}` : 'pendiente',
          color: METHOD_COLORS[m],
        })),
        {
          label: 'Corrección de sesgo ẑ₀ y aceleración â',
          value: set
            ? `${formatNumber(set.z0, 3)} y ${formatNumber(set.acceleration, 3)}`
            : 'pendiente',
        },
        { label: 'Valor en la población', value: fmt(target), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Réplicas bootstrap', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Estimación de la muestra', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Valor en la población', color: DATA_COLORS.tertiary, shape: 'dashed' },
        ...METHODS.map((m) => ({
          label: `Intervalo ${METHOD_NAMES[m]}`,
          color: METHOD_COLORS[m],
          shape: 'line' as const,
        })),
      ]}
      description={description}
      dataTable={{
        caption: 'Intervalos bootstrap al 95 %',
        columns: ['Método', 'Límite inferior', 'Límite superior', 'Longitud'],
        rows: set
          ? METHODS.map((m) => [
              METHOD_NAMES[m],
              fmt(set[m].lower),
              fmt(set[m].upper),
              fmt(set[m].upper - set[m].lower),
            ])
          : [],
      }}
    >
      <FormulaLine tex={header} />
      <ReplicateHistogram
        values={done}
        domain={[lo - pad, hi + pad]}
        markers={[
          { value: estimate, color: DATA_COLORS.highlight, label: 'muestra' },
          { value: target, color: DATA_COLORS.tertiary, label: 'población', dashed: true },
        ]}
        intervals={
          set
            ? [method, ...METHODS.filter((m) => m !== method)].map((m) => ({
                lower: set[m].lower,
                upper: set[m].upper,
                color: METHOD_COLORS[m],
                label: METHOD_NAMES[m],
              }))
            : []
        }
        xLabel={`${STATISTIC_NAMES[statistic]} de la réplica`}
        label="Réplicas bootstrap e intervalos al 95 %"
        note="Histograma de las réplicas en escala de densidad. Debajo, los cuatro intervalos al 95 %; el de arriba es el método elegido. Un intervalo que se corre respecto al percentil indica que el método corrige sesgo o asimetría."
      />
      {method === 'bootstrap-t' && (
        <ReplicateHistogram
          values={tValues}
          domain={[-6, 6]}
          color={DATA_COLORS.secondary}
          density={{ f: (x) => tLaw.pdf(x), color: DATA_COLORS.text }}
          markers={
            tValues.length >= MIN_FOR_INTERVAL
              ? [
                  {
                    value: quantile(tValues, 0.025),
                    color: DATA_COLORS.secondary,
                    label: 'cuantil 2.5 % de t*',
                  },
                  {
                    value: quantile(tValues, 0.975),
                    color: DATA_COLORS.secondary,
                    label: 'cuantil 97.5 % de t*',
                  },
                  {
                    value: -tLaw.quantile(0.975),
                    color: DATA_COLORS.text,
                    label: '',
                    dashed: true,
                  },
                  { value: tLaw.quantile(0.975), color: DATA_COLORS.text, label: '', dashed: true },
                ]
              : []
          }
          xLabel="t* = (réplica - estimación) / ee jackknife de la réplica"
          label="Réplicas estudentizadas contra la t de Student"
          note={`Histograma de las réplicas estudentizadas t*; la curva es la t de Student con ${n - 1} grados de libertad y las líneas punteadas sus cuantiles 0.025 y 0.975, que usaría el intervalo t clásico. Si los datos son asimétricos, t* también lo es, y el bootstrap-t usa sus cuantiles en lugar de los de la t.`}
        />
      )}
    </VizFrame>
  );
}
