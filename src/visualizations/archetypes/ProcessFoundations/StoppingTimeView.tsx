import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import {
  checkStoppingRule,
  findCounterexample,
  outcomeLabel,
  stoppingDecision,
  stoppingRuleTime,
  STOPPING_RULE_IDS,
  walkFromOutcome,
  type StoppingDecision,
  type StoppingRuleId,
} from '../../../lib/stochastic/foundations.ts';
import { walkFromSteps } from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

const STEPS_PER_SECOND = 1.2;

const STOPPING_RULE_LABELS: Record<StoppingRuleId, string> = {
  'primera-llegada': 'Primera vez que la caminata llega al nivel a',
  'dos-soles-seguidos': 'Primera vez con dos soles seguidos',
  'momento-del-maximo': 'Momento en que se alcanza el máximo',
  'antes-de-llegar': 'Un paso antes de llegar al nivel a',
  'ultimo-cero': 'Última visita al cero',
};

const RULE_TEX: Record<StoppingRuleId, string> = {
  'primera-llegada': '\\tau = \\min\\{k : S_k = a\\}',
  'dos-soles-seguidos': '\\tau = \\min\\{k : \\xi_{k-1} = \\xi_k = +1\\}',
  'momento-del-maximo': '\\tau = \\operatorname{arg\\,max}_{k \\le n} S_k',
  'antes-de-llegar': '\\tau = \\min\\{k : S_k = a\\} - 1',
  'ultimo-cero': '\\tau = \\max\\{k \\le n : S_k = 0\\}',
};

const DECISION_TEXT: Record<StoppingDecision, string> = {
  para: 'con lo visto hasta k ya se sabe que τ = k: se detiene',
  'ya-paro': 'con lo visto hasta k ya se sabe que τ < k: ya se había detenido',
  sigue: 'con lo visto hasta k ya se sabe que τ > k: continúa',
  indeciso: 'con lo visto hasta k no se puede decidir si τ = k: hace falta ver el futuro',
};

const DECISION_TEX: Record<StoppingDecision, string> = {
  para: '\\{\\tau = k\\} \\text{ ocurre}',
  'ya-paro': '\\{\\tau < k\\} \\text{ ocurre}',
  sigue: '\\{\\tau > k\\} \\text{ ocurre}',
  indeciso: '\\{\\tau = k\\} \\notin \\mathcal{F}_k',
};

interface StoppingTimeViewProps {
  title: string;
  rule: StoppingRuleId;
  steps: number;
  level: number;
  counterexample: boolean;
  seed: number;
}

/**
 * A walk is revealed one flip at a time. At every time k the view lists all
 * continuations of what has been seen and asks whether {tau = k} is already
 * decided. For a stopping time it always is; for rules that look ahead some
 * k is undecided. An exhaustive check over all 2^n outcomes gives the
 * verdict, and the counterexample shows two outcomes that agree up to k but
 * disagree on whether tau = k.
 */
export function StoppingTimeView({
  title,
  rule: initialRule,
  steps: initialSteps,
  level: initialLevel,
  counterexample: initialCounterexample,
  seed: initialSeed,
}: StoppingTimeViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'regla',
          label: 'Regla de paro',
          options: STOPPING_RULE_IDS.map((value) => ({
            value,
            label: STOPPING_RULE_LABELS[value],
          })),
          default: initialRule,
        },
        {
          type: 'number',
          key: 'pasos',
          label: 'Número de volados',
          symbol: 'n',
          min: 6,
          max: 12,
          step: 1,
          default: initialSteps,
        },
        {
          type: 'number',
          key: 'nivel',
          label: 'Nivel',
          symbol: 'a',
          min: 1,
          max: 5,
          step: 1,
          default: initialLevel,
        },
        {
          type: 'toggle',
          key: 'contraejemplo',
          label: 'Mostrar el contraejemplo',
          default: initialCounterexample,
        },
      ]),
    [initialRule, initialSteps, initialLevel, initialCounterexample],
  );
  const parameters = useParameters(definitions);
  const { regla, pasos: n, nivel: a, contraejemplo } = parameters.values;
  const rule = regla as StoppingRuleId;
  const seed = useSeed(initialSeed);
  const flips = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => (random.bernoulli(0.5) ? 1 : -1));
  }, [n, seed.seed]);
  const path = useMemo(() => walkFromSteps(flips), [flips]);
  const { shown: k, playback } = useReveal(
    n,
    STEPS_PER_SECOND,
    `${rule}|${n}|${a}|${seed.seed}`,
    0,
  );

  const check = useMemo(() => checkStoppingRule(rule, n, a), [rule, n, a]);
  const decision = stoppingDecision(rule, flips.slice(0, k), n, a);
  const tau = stoppingRuleTime(rule, path, a);
  const tauKnown = k >= tau && (decision === 'para' || decision === 'ya-paro');
  const witness = useMemo(
    () => (contraejemplo ? findCounterexample(rule, n, a, Math.floor(n / 2)) : null),
    [contraejemplo, rule, n, a],
  );

  const times = useMemo(() => Float64Array.from({ length: n + 1 }, (_, i) => i), [n]);
  const witnessPaths = witness
    ? [walkFromOutcome(witness.outcome, n), walkFromOutcome(witness.other, n)]
    : [];
  const shownPaths = witness ? witnessPaths : [path];
  const usesLevel = rule === 'primera-llegada' || rule === 'antes-de-llegar';
  let yLow = -2;
  let yHigh = usesLevel ? a : 2;
  for (const p of shownPaths)
    for (const v of p) {
      yLow = Math.min(yLow, v);
      yHigh = Math.max(yHigh, v);
    }

  const description =
    (witness
      ? `Contraejemplo: los resultados ${outcomeLabel(witness.outcome, n)} y ${outcomeLabel(witness.other, n)} coinciden en los primeros ${witness.k} volados, pero en uno τ = ${witness.k} y en el otro no. `
      : `Se han revelado ${k} de ${n} volados; ${DECISION_TEXT[decision]}. `) +
    (check.isStoppingTime
      ? 'La regla es un tiempo de paro: en cada k el evento {τ = k} depende solo de los primeros k volados.'
      : 'La regla no es un tiempo de paro: para algún k el evento {τ = k} depende de volados posteriores.');

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...(witness
          ? [
              {
                label: 'Resultados comparados',
                value: `${outcomeLabel(witness.outcome, n)} y ${outcomeLabel(witness.other, n)}`,
              },
              { label: 'Coinciden hasta k', value: String(witness.k) },
            ]
          : []),
        ...(witness
          ? []
          : [
              { label: 'Volados revelados k', value: `${k} de ${n}` },
              {
                label: 'Decisión en k',
                value:
                  decision === 'indeciso'
                    ? 'indecidible'
                    : decision === 'para'
                      ? 'τ = k'
                      : decision === 'sigue'
                        ? 'τ > k'
                        : 'τ < k',
                color: decision === 'indeciso' ? DATA_COLORS.negative : DATA_COLORS.positive,
              },
              {
                label: 'Valor de τ en esta trayectoria',
                value: tauKnown || k === n ? String(tau) : 'todavía desconocido',
              },
            ]),
        {
          label: `Revisión de los ${2 ** n} resultados`,
          value: check.isStoppingTime ? 'es tiempo de paro' : 'no es tiempo de paro',
          color: check.isStoppingTime ? DATA_COLORS.positive : DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Volados ya observados', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Futuro todavía no observado', color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Instante τ', color: DATA_COLORS.highlight, shape: 'circle' },
        ...(usesLevel
          ? [{ label: 'Nivel a', color: DATA_COLORS.secondary, shape: 'dashed' as const }]
          : []),
      ]}
      description={description}
    >
      <FormulaLine
        tex={`${RULE_TEX[rule]}, \\qquad k = ${witness ? witness.k : k}: \\; ${witness ? DECISION_TEX.indeciso : DECISION_TEX[decision]}`}
      />
      <p className={styles.caption}>
        {witness
          ? `Dos resultados iguales hasta k = ${witness.k} que no coinciden en si τ = ${witness.k}`
          : DECISION_TEXT[decision]}
      </p>
      <ProcessCanvas
        times={times}
        paths={shownPaths}
        revealed={n + 1}
        futureFrom={witness ? null : k}
        yDomain={[yLow - 1, yHigh + 1]}
        label={description}
        xLabel="k (volados)"
        pathStyle="line"
        highlightColors={
          witness ? [DATA_COLORS.primary, DATA_COLORS.tertiary] : [DATA_COLORS.primary]
        }
        levels={
          usesLevel ? [{ y: a, color: DATA_COLORS.secondary, dashed: true, label: `a = ${a}` }] : []
        }
        cuts={[
          {
            t: witness ? witness.k : k,
            color: DATA_COLORS.muted,
            label: `k = ${witness ? witness.k : k}`,
          },
        ]}
        markers={
          witness
            ? witnessPaths.map((p, index) => ({
                path: index,
                index: stoppingRuleTime(rule, p, a),
                color: DATA_COLORS.highlight,
              }))
            : tauKnown || k === n
              ? [{ path: 0, index: tau, color: DATA_COLORS.highlight }]
              : []
        }
        yTicks={7}
        aspect={0.45}
      />
    </VizFrame>
  );
}
