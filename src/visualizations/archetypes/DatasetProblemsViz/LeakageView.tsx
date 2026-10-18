import { useMemo, useState } from 'react';
import { logisticPredict, logisticRegression } from '../../../lib/dataprep/logistic.ts';
import { auc } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { HBars } from '../../shared/HBars.tsx';
import styles from './DatasetProblemsViz.module.css';

const N = 600;
const STAGES_PER_SECOND = 0.7;
/** Probability above which an applicant is flagged as a likely default. */
const THRESHOLD = 0.5;

interface Loan {
  income: number;
  history: number;
  calls: number;
  defaulted: number;
}

/**
 * Loans with two legitimate features known at approval and a third,
 * collection calls, recorded only after the default happened.
 */
function loans(n: number, random: Random): Loan[] {
  return Array.from({ length: n }, () => {
    const income = random.normal();
    const history = random.normal();
    const p = 1 / (1 + Math.exp(-(-1.4 - 0.6 * income - 0.8 * history)));
    const defaulted = random.next() < p ? 1 : 0;
    const calls = defaulted
      ? Math.max(0, Math.round(random.normal(4, 1.5)))
      : Math.max(0, Math.round(random.normal(0.3, 0.6)));
    return { income, history, calls, defaulted };
  });
}

/**
 * A model is validated on historical data, where every column is filled in,
 * and then used at approval time, when the leaked column does not exist yet
 * (it is zero for every new applicant). With the leak, validation looks
 * almost perfect and production collapses.
 */
export function LeakageView({
  title,
  withLeak,
  seed: seed0,
}: {
  title: string;
  withLeak: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'toggle',
      key: 'fuga',
      label: 'Incluir las llamadas de cobranza como variable',
      default: withLeak,
    },
  ];
  const parameters = useParameters(definitions);
  const leak = Boolean(parameters.values.fuga);
  const seed = useSeed(seed0);
  const result = useMemo(() => {
    const random = new Random(seed.seed);
    const train = loans(N, random);
    const valid = loans(N, random);
    const production = loans(N, random);
    const row = (l: Loan, calls: number) =>
      leak ? [1, l.income, l.history, calls] : [1, l.income, l.history];
    const fit = logisticRegression(
      train.map((l) => row(l, l.calls)),
      train.map((l) => l.defaulted),
      { ridge: 1e-3 },
    );
    const score = (data: Loan[], observed: boolean) =>
      data.map((l) => logisticPredict(fit.coefficients, row(l, observed ? l.calls : 0)));
    const validScores = score(valid, true);
    const prodScores = score(production, false);
    const detected = (data: Loan[], scores: number[]) => {
      const flags = data.flatMap((l, i) => (l.defaulted ? [(scores[i] ?? 0) >= THRESHOLD] : []));
      return flags.filter(Boolean).length / Math.max(1, flags.length);
    };
    return {
      coefficients: fit.coefficients,
      validAuc: auc(
        validScores,
        valid.map((l) => l.defaulted),
      ),
      prodAuc: auc(
        prodScores,
        production.map((l) => l.defaulted),
      ),
      validRecall: detected(valid, validScores),
      prodRecall: detected(production, prodScores),
      prodRisk: mean(prodScores),
      prodRate: mean(production.map((l) => l.defaulted)),
    };
  }, [leak, seed.seed]);
  const total = 3;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [stage, update] = useResettableState<number>(`${seed.seed}|${leak}|${run}`, () =>
    reducedMotion ? total : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(total, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STAGES_PER_SECOND,
    done: stage >= total,
  });
  const g = (v: number) => formatNumber(v, 3);
  const headers = [
    `t_0 = \\text{fecha de aprobación}`,
    leak
      ? `\\hat{p} = \\sigma(\\beta_0 + \\beta_1\\,\\text{ingreso} + \\beta_2\\,\\text{historial} + \\beta_3\\,\\text{llamadas}),\\ \\hat\\beta_3 = ${formatNumber(result.coefficients[3] ?? 0, 2)}`
      : `\\hat{p} = \\sigma(\\beta_0 + \\beta_1\\,\\text{ingreso} + \\beta_2\\,\\text{historial})`,
    `\\mathrm{AUC}_{\\text{validación}} = ${g(result.validAuc)}`,
    `\\mathrm{AUC}_{\\text{validación}} = ${g(result.validAuc)},\\quad \\mathrm{AUC}_{\\text{producción}} = ${g(result.prodAuc)}`,
  ];
  const description =
    `Modelo de impago ${leak ? 'con' : 'sin'} la variable de llamadas de cobranza, que se registra después del impago. ` +
    `Área bajo la curva ROC en validación histórica ${g(result.validAuc)}; en producción, donde esa variable aún no existe, ${g(result.prodAuc)}. ` +
    `Impagos detectados con probabilidad de al menos ${THRESHOLD}: ${g(result.validRecall)} en validación y ${g(result.prodRecall)} en producción; ` +
    `riesgo promedio predicho en producción ${g(result.prodRisk)} frente a una tasa real de impago de ${g(result.prodRate)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'AUC en validación', value: stage >= 2 ? g(result.validAuc) : '...' },
        {
          label: 'AUC en producción',
          value: stage >= 3 ? g(result.prodAuc) : '...',
          color: DATA_COLORS.highlight,
        },
        { label: 'Diferencia', value: stage >= 3 ? g(result.validAuc - result.prodAuc) : '...' },
        {
          label: 'Riesgo predicho y tasa real en producción',
          value: stage >= 3 ? `${g(result.prodRisk)} y ${g(result.prodRate)}` : '...',
        },
      ]}
      legend={[
        { label: 'Información disponible al aprobar', color: DATA_COLORS.primary },
        { label: 'Información posterior (fuga)', color: DATA_COLORS.negative },
      ]}
      description={description}
    >
      <FormulaLine tex={headers[stage] ?? ''} />
      <ChartSvg
        label="Línea de tiempo de la información de un préstamo"
        aspect={0.22}
        minHeight={110}
        maxHeight={140}
        margins={{ top: 10, right: 16, bottom: 10, left: 16 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const cut = left + width * 0.55;
          const mid = top + height * 0.55;
          return (
            <g aria-hidden="true">
              <line
                x1={left}
                x2={left + width}
                y1={mid}
                y2={mid}
                stroke={DATA_COLORS.muted}
                strokeWidth={2}
              />
              <rect
                x={left + 4}
                y={mid - 26}
                width={cut - left - 12}
                height={20}
                rx={4}
                fill={DATA_COLORS.primary}
                fillOpacity={0.25}
                stroke={DATA_COLORS.primary}
              />
              <text
                x={(left + cut) / 2}
                y={mid - 12}
                textAnchor="middle"
                className={styles.chartText}
              >
                ingreso e historial
              </text>
              <rect
                x={cut + 8}
                y={mid - 26}
                width={left + width - cut - 12}
                height={20}
                rx={4}
                fill={DATA_COLORS.negative}
                fillOpacity={leak ? 0.3 : 0.08}
                stroke={DATA_COLORS.negative}
              />
              <text
                x={(cut + left + width) / 2}
                y={mid - 12}
                textAnchor="middle"
                className={styles.chartText}
              >
                impago y llamadas de cobranza
              </text>
              <line
                x1={cut}
                x2={cut}
                y1={top}
                y2={top + height}
                stroke={DATA_COLORS.highlight}
                strokeWidth={3}
              />
              <text
                x={cut + 6}
                y={top + height - 2}
                textAnchor="start"
                className={styles.chartLabel}
              >
                aprobación (t₀)
              </text>
              {leak && stage >= 1 && (
                <path
                  d={`M ${cut + 60} ${mid + 6} Q ${cut} ${mid + 40} ${cut - 60} ${mid + 6}`}
                  fill="none"
                  stroke={DATA_COLORS.negative}
                  strokeWidth={2.5}
                  strokeDasharray="5 3"
                />
              )}
            </g>
          );
        }}
      </ChartSvg>
      <div className={styles.pair}>
        <div>
          <h4 className={styles.panelTitle}>Capacidad de ordenar el riesgo</h4>
          <HBars
            labels={['Validación histórica', 'Producción']}
            values={[stage >= 2 ? result.validAuc : 0, stage >= 3 ? result.prodAuc : 0]}
            highlight={1}
            axisLabel="Área bajo la curva ROC"
            decimals={3}
            domain={[0, 1]}
            labelWidth={130}
            label={description}
          />
        </div>
        <div>
          <h4 className={styles.panelTitle}>Impagos detectados con p ≥ {THRESHOLD}</h4>
          <HBars
            labels={['Validación histórica', 'Producción']}
            values={[stage >= 2 ? result.validRecall : 0, stage >= 3 ? result.prodRecall : 0]}
            highlight={1}
            axisLabel="Proporción de impagos detectados"
            decimals={3}
            domain={[0, 1]}
            labelWidth={130}
            label={description}
          />
        </div>
      </div>
    </VizFrame>
  );
}
