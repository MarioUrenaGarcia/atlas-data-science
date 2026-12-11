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
import type { AbConfig } from './schema.ts';
import { TimeChart } from './TimeChart.tsx';

const DAYS_PER_SECOND = 2;

interface Day {
  nA: number;
  cA: number;
  nB: number;
  cB: number;
}

/** A two-variant experiment with traffic arriving day by day and the interval of the difference narrowing. */
export function AbView({
  config,
  title,
  conceptId,
}: {
  config: AbConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'efecto',
        label: 'Mejora relativa real de B',
        min: -0.3,
        max: 0.5,
        step: 0.01,
        default: config.efectoRelativo,
        digits: 2,
      },
      {
        type: 'number',
        key: 'visitas',
        label: 'Visitas diarias',
        min: 100,
        max: Math.max(20000, config.visitasDiarias * 4),
        step: 100,
        default: config.visitasDiarias,
      },
    ],
    [config.efectoRelativo, config.visitasDiarias],
  );
  const parameters = useParameters(definitions);
  const lift = Number(parameters.values.efecto);
  const daily = Number(parameters.values.visitas);
  const pA = config.tasaA;
  const pB = Math.min(0.999, pA * (1 + lift));
  const [nameA, nameB] = config.variantes ?? ['A', 'B'];
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const days = useMemo<Day[]>(() => {
    const random = new Random(seed.seed + 7 * run);
    return Array.from({ length: config.dias }, () => {
      const nA = random.binomial(daily, 0.5);
      const nB = daily - nA;
      return { nA, cA: random.binomial(nA, pA), nB, cB: random.binomial(nB, pB) };
    });
  }, [seed.seed, run, config.dias, daily, pA, pB]);
  const reducedMotion = useReducedMotion();
  const [shown, update] = useResettableState<number>(`${lift}|${daily}|${seed.seed}|${run}`, () =>
    reducedMotion ? config.dias : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(config.dias, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: DAYS_PER_SECOND,
    done: shown >= config.dias,
  });
  const cumulative = useMemo(() => {
    let nA = 0;
    let cA = 0;
    let nB = 0;
    let cB = 0;
    return days.map((d) => {
      nA += d.nA;
      cA += d.cA;
      nB += d.nB;
      cB += d.cB;
      return twoProportionTest(cA, nA, cB, nB);
    });
  }, [days]);
  const visible = cumulative.slice(0, shown);
  const current = visible[visible.length - 1] ?? cumulative[0];
  const totals = days
    .slice(0, shown)
    .reduce((a, d) => ({ nA: a.nA + d.nA, nB: a.nB + d.nB }), { nA: 0, nB: 0 });
  const header = current
    ? `\\hat{p}_B - \\hat{p}_A = ${formatNumber(current.pB, 4)} - ${formatNumber(current.pA, 4)} = ${formatNumber(current.difference, 4)},\\ \\text{IC 95 \\%: } [${formatNumber(current.lower, 4)},\\ ${formatNumber(current.upper, 4)}],\\ p = ${formatNumber(current.pValue, 3)}`
    : '';
  const description = current
    ? `Día ${shown} de ${config.dias}: ${totals.nA} visitas en ${nameA} y ${totals.nB} en ${nameB}. Conversión ${pct(current.pA)} contra ${pct(current.pB)}; ` +
      `diferencia ${pct(current.difference)} con intervalo de ${pct(current.lower)} a ${pct(current.upper)} y valor p ${formatNumber(current.pValue, 3)}.`
    : '';
  const yRates: [number, number] = [Math.max(0, Math.min(pA, pB) * 0.6), Math.max(pA, pB) * 1.4];
  const spread = Math.max(
    Math.abs(pB - pA) * 2.5,
    (cumulative[1]?.upper ?? 0.01) - (cumulative[1]?.lower ?? -0.01),
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: `Visitas en ${nameA}`, value: String(totals.nA) },
        { label: `Visitas en ${nameB}`, value: String(totals.nB) },
        {
          label: `Conversión de ${nameA}`,
          value: current ? pct(current.pA) : '',
          color: DATA_COLORS.primary,
        },
        {
          label: `Conversión de ${nameB}`,
          value: current ? pct(current.pB) : '',
          color: DATA_COLORS.secondary,
        },
        { label: 'Diferencia real', value: pct(pB - pA), color: DATA_COLORS.text },
        {
          label: 'Diferencia estimada',
          value: current ? pct(current.difference) : '',
          color: DATA_COLORS.highlight,
        },
        { label: 'Valor p', value: current ? formatNumber(current.pValue, 3) : '' },
      ]}
      legend={[
        { label: `${nameA} (control)`, color: DATA_COLORS.primary, shape: 'line' },
        { label: `${nameB} (variante)`, color: DATA_COLORS.secondary, shape: 'line' },
        {
          label: 'Diferencia con intervalo de confianza',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Resultados acumulados por día',
        columns: ['Día', `Conversión ${nameA}`, `Conversión ${nameB}`, 'Diferencia', 'Valor p'],
        rows: visible.map((t, i) => [
          String(i + 1),
          pct(t.pA),
          pct(t.pB),
          pct(t.difference),
          formatNumber(t.pValue, 3),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <TimeChart
        label={`Tasas de ${config.metrica} acumuladas por día`}
        length={config.dias}
        yDomain={yRates}
        xLabel="Día"
        yLabel={config.metrica}
        format={(v) => `${(v * 100).toFixed(1)} %`}
        series={[
          { values: visible.map((t) => t.pA), color: DATA_COLORS.primary },
          { values: visible.map((t) => t.pB), color: DATA_COLORS.secondary },
        ]}
      />
      <p className={styles.caption}>
        Diferencia B menos A con su intervalo de confianza de 95 %: se estrecha conforme llegan
        visitas
      </p>
      <TimeChart
        label={description}
        length={config.dias}
        yDomain={[-spread, spread + Math.max(0, pB - pA)]}
        xLabel="Día"
        yLabel="Diferencia"
        format={(v) => `${(v * 100).toFixed(1)} %`}
        references={[
          { value: 0, color: DATA_COLORS.text, label: 'sin diferencia' },
          { value: pB - pA, color: DATA_COLORS.muted, label: 'diferencia real' },
        ]}
        series={[
          {
            values: visible.map((t) => t.difference),
            lower: visible.map((t) => t.lower),
            upper: visible.map((t) => t.upper),
            color: DATA_COLORS.highlight,
          },
        ]}
      />
    </VizFrame>
  );
}
