import { useMemo, useState } from 'react';
import { sampleRatioTest, twoProportionTest } from '../../../lib/experiments/index.ts';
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
import type { SrmConfig } from './schema.ts';
import { TimeChart } from './TimeChart.tsx';

const DAYS_PER_SECOND = 2;

interface Day {
  nA: number;
  nB: number;
  cA: number;
  cB: number;
}

/**
 * Sample ratio mismatch: a bug loses part of the users assigned to B. The
 * split drifts away from 50 %, the chi-square test flags it, and when the
 * lost users are the least engaged the comparison shows an effect that does not exist.
 */
export function SrmView({
  config,
  title,
  conceptId,
}: {
  config: SrmConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'perdida',
        label: 'Usuarios de B que se pierden',
        min: 0,
        max: 0.2,
        step: 0.005,
        default: config.perdida,
        digits: 3,
      },
      {
        type: 'number',
        key: 'selectividad',
        label: 'Cuánto más se pierden los menos activos',
        min: 0,
        max: 1,
        step: 0.1,
        default: config.selectividad ?? 0,
        digits: 1,
      },
    ],
    [config.perdida, config.selectividad],
  );
  const parameters = useParameters(definitions);
  const loss = Number(parameters.values.perdida);
  const selectivity = Number(parameters.values.selectividad);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const days = useMemo<Day[]>(() => {
    const random = new Random(seed.seed + 11 * run);
    return Array.from({ length: config.dias }, () => {
      let nA = 0;
      let nB = 0;
      let cA = 0;
      let cB = 0;
      const visitors = config.visitasDiarias;
      for (let i = 0; i < visitors; i += 1) {
        const engagement = random.next();
        const converts = random.next() < Math.min(1, config.tasa * 2 * engagement);
        if (random.next() < 0.5) {
          nA += 1;
          if (converts) cA += 1;
        } else {
          // Less engaged users are more likely to be lost when selectivity is positive.
          const pLoss = loss * (1 + selectivity * (1 - 2 * engagement));
          if (random.next() < pLoss) continue;
          nB += 1;
          if (converts) cB += 1;
        }
      }
      return { nA, nB, cA, cB };
    });
  }, [seed.seed, run, config.dias, config.visitasDiarias, config.tasa, loss, selectivity]);
  const reducedMotion = useReducedMotion();
  const [shown, update] = useResettableState<number>(
    `${loss}|${selectivity}|${seed.seed}|${run}`,
    () => (reducedMotion ? config.dias : 1),
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(config.dias, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: DAYS_PER_SECOND,
    done: shown >= config.dias,
  });
  const cumulative = useMemo(() => {
    let nA = 0;
    let nB = 0;
    let cA = 0;
    let cB = 0;
    return days.map((d) => {
      nA += d.nA;
      nB += d.nB;
      cA += d.cA;
      cB += d.cB;
      return {
        nA,
        nB,
        srm: sampleRatioTest([nA, nB], [1, 1]),
        test: twoProportionTest(cA, nA, cB, nB),
      };
    });
  }, [days]);
  const visible = cumulative.slice(0, shown);
  const now = visible[visible.length - 1] ?? cumulative[0];
  if (!now) return null;
  const shareA = now.nA / (now.nA + now.nB);
  const header = `\\chi^2 = \\sum \\frac{(O - E)^2}{E} = \\frac{(${now.nA} - ${formatNumber((now.nA + now.nB) / 2, 1)})^2 \\cdot 2}{${formatNumber((now.nA + now.nB) / 2, 1)}} = ${formatNumber(now.srm.chi2, 2)},\\quad p = ${formatNumber(now.srm.pValue, 4)}`;
  const description =
    `Día ${shown}: ${now.nA} usuarios en A y ${now.nB} en B (${pct(shareA, 2)} en A). Prueba de desajuste: p = ${formatNumber(now.srm.pValue, 4)}. ` +
    `Diferencia de conversión observada ${pct(now.test.difference, 2)} aunque no hay efecto real.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Usuarios en A', value: String(now.nA), color: DATA_COLORS.primary },
        { label: 'Usuarios en B', value: String(now.nB), color: DATA_COLORS.secondary },
        { label: 'Proporción en A (esperada 50 %)', value: pct(shareA, 2) },
        {
          label: 'Valor p de la prueba de desajuste',
          value: formatNumber(now.srm.pValue, 4),
          color: now.srm.pValue < 0.001 ? DATA_COLORS.negative : DATA_COLORS.positive,
        },
        {
          label: 'Diferencia de conversión B menos A',
          value: pct(now.test.difference, 2),
          color: DATA_COLORS.highlight,
        },
        { label: 'Valor p de la diferencia', value: formatNumber(now.test.pValue, 3) },
      ]}
      legend={[
        {
          label: 'Proporción acumulada de usuarios en A',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Reparto esperado de 50 %', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        Proporción acumulada de usuarios asignados a A; sin errores oscilaría muy cerca de 50 %
      </p>
      <TimeChart
        label={description}
        length={config.dias}
        yDomain={[0.47, 0.56]}
        xLabel="Día"
        yLabel="Proporción en A"
        format={(v) => `${(v * 100).toFixed(1)} %`}
        references={[{ value: 0.5, color: DATA_COLORS.text, label: '50 %' }]}
        series={[{ values: visible.map((c) => c.nA / (c.nA + c.nB)), color: DATA_COLORS.primary }]}
      />
      <TimeChart
        label="Valor p de la prueba de desajuste por día"
        length={config.dias}
        yDomain={[0, 1]}
        xLabel="Día"
        yLabel="Valor p del desajuste"
        aspect={0.3}
        references={[{ value: 0.001, color: DATA_COLORS.negative, label: 'umbral 0.001' }]}
        series={[{ values: visible.map((c) => c.srm.pValue), color: DATA_COLORS.negative }]}
      />
    </VizFrame>
  );
}
