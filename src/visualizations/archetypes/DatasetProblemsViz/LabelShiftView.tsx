import { useMemo, useState } from 'react';
import { adjustForLabelShift } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { HBars } from '../../shared/HBars.tsx';
import { StackedHistogram } from '../../shared/ScatterCharts.tsx';
import styles from './DatasetProblemsViz.module.css';

const N = 2000;
const TRAIN_PRIOR = 0.5;
const CASES_PER_SECOND = 400;

/** Posterior of the positive class for a test result x, with class means at +1 and -1 and the given prior. */
function posterior(x: number, prior: number): number {
  const logit = Math.log(prior / (1 - prior)) + 2 * x;
  return 1 / (1 + Math.exp(-logit));
}

/**
 * A diagnostic model trained when half of the patients had the disease is
 * used during a period when only a few have it. How a test result looks
 * given the disease has not changed, only the share of sick patients: the
 * model overestimates the disease until its probabilities are reweighted
 * by the new prior.
 */
export function LabelShiftView({
  title,
  intensity,
  correct,
  seed: seed0,
}: {
  title: string;
  intensity: number;
  correct: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'int',
      label: 'Intensidad del cambio de proporción',
      min: 0,
      max: 3,
      step: 0.1,
      default: intensity,
      digits: 1,
    },
    {
      type: 'toggle',
      key: 'corregir',
      label: 'Corregir con la nueva proporción',
      default: correct,
    },
  ];
  const parameters = useParameters(definitions);
  const strength = Number(parameters.values.int);
  const adjust = Boolean(parameters.values.corregir);
  const newPrior = Math.max(0.05, TRAIN_PRIOR - 0.15 * strength);
  const seed = useSeed(seed0);
  const cases = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: N }, () => {
      const sick = random.next() < newPrior ? 1 : 0;
      return { sick, x: random.normal(sick ? 1 : -1, 1) };
    });
  }, [newPrior, seed.seed]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${newPrior}|${run}`, () =>
    reducedMotion ? N : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(N, v + 1)),
    stepMany: (count) => update((v) => Math.min(N, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: CASES_PER_SECOND,
    done: shown >= N,
  });
  const visible = cases.slice(0, Math.max(1, shown));
  const raw = visible.map((c) => posterior(c.x, TRAIN_PRIOR));
  const fixed = raw.map((p) => adjustForLabelShift(p, TRAIN_PRIOR, newPrior));
  const probs = adjust ? fixed : raw;
  const actual = mean(visible.map((c) => c.sick));
  const flagged = visible.filter((_, i) => (probs[i] ?? 0) >= 0.5);
  const precision =
    flagged.length === 0 ? Number.NaN : flagged.filter((c) => c.sick).length / flagged.length;
  const g = (v: number) => (Number.isFinite(v) ? formatNumber(v, 3) : 'no definida');
  const header = `\\hat{p}_{\\text{nueva}} = \\frac{\\hat{p}\\,\\frac{\\pi'}{\\pi}}{\\hat{p}\\,\\frac{\\pi'}{\\pi} + (1 - \\hat{p})\\,\\frac{1 - \\pi'}{1 - \\pi}},\\quad \\pi = ${TRAIN_PRIOR},\\ \\pi' = ${formatNumber(newPrior, 2)}`;
  const description =
    `Proporción de enfermos: ${TRAIN_PRIOR} al entrenar y ${formatNumber(newPrior, 2)} ahora. Proporción real en los casos vistos ${g(actual)}; ` +
    `probabilidad promedio sin corregir ${g(mean(raw))} y corregida ${g(mean(fixed))}. Precisión de las alertas ${g(precision)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Proporción real de enfermos', value: g(actual) },
        {
          label: 'Probabilidad promedio sin corregir',
          value: g(mean(raw)),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Probabilidad promedio corregida',
          value: g(mean(fixed)),
          color: DATA_COLORS.highlight,
        },
        {
          label: `Precisión de las alertas (${adjust ? 'corregidas' : 'sin corregir'})`,
          value: g(precision),
        },
      ]}
      legend={[
        { label: 'Enfermos', color: DATA_COLORS.negative },
        { label: 'Sanos', color: DATA_COLORS.primary },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <h4 className={styles.panelTitle}>
            Resultado de la prueba por grupo (misma forma que al entrenar)
          </h4>
          <StackedHistogram
            series={[
              {
                values: visible.filter((c) => c.sick === 0).map((c) => c.x),
                color: DATA_COLORS.primary,
              },
              {
                values: visible.filter((c) => c.sick === 1).map((c) => c.x),
                color: DATA_COLORS.negative,
              },
            ]}
            domain={[-5, 5]}
            binWidth={0.4}
            label={description}
            axisLabel="Resultado de la prueba (estandarizado)"
          />
        </div>
        <div>
          <h4 className={styles.panelTitle}>Proporción de enfermos</h4>
          <HBars
            labels={['Real', 'Modelo sin corregir', 'Modelo corregido']}
            values={[actual, mean(raw), mean(fixed)]}
            highlight={adjust ? 2 : 1}
            axisLabel="Proporción"
            decimals={3}
            domain={[0, 1]}
            labelWidth={150}
            label={description}
          />
        </div>
      </div>
    </VizFrame>
  );
}
