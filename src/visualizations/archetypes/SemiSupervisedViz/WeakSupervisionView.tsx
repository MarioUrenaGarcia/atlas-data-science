import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  combineVotes,
  LABELING_FUNCTIONS,
  labelingStats,
  logOddsWeight,
  type ClassPoint,
  type MaybeLabel,
} from '../../../lib/ml/semisupervised.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassPlane } from './ClassPlane.tsx';
import { classLegend } from './classes.ts';
import { percent, useSemiSupervisedData } from './data.ts';
import type { SemiSupervisedConfig } from './schema.ts';
import styles from './SemiSupervisedViz.module.css';

const RULES_PER_SECOND = 0.8;
const RULE_COLORS = [
  DATA_COLORS.tertiary,
  DATA_COLORS.quaternary,
  DATA_COLORS.olive,
  DATA_COLORS.highlight,
] as const;

interface ViewProps {
  title: string;
  conceptId: string;
  config: SemiSupervisedConfig;
}

interface Combined {
  labels: MaybeLabel[];
  coverage: number;
  accuracy: number;
}

function combine(
  points: readonly ClassPoint[],
  active: number,
  weights: readonly number[] | null,
): Combined {
  const rules = LABELING_FUNCTIONS.slice(0, active);
  const labels = points.map((p) =>
    combineVotes(
      rules.map((rule) => rule.vote(p)),
      weights,
    ),
  );
  let covered = 0;
  let right = 0;
  labels.forEach((label, i) => {
    if (label === null) return;
    covered += 1;
    if (label === points[i]?.label) right += 1;
  });
  return {
    labels,
    coverage: points.length ? covered / points.length : 0,
    accuracy: covered ? right / covered : Number.NaN,
  };
}

/**
 * Weak supervision: no point has a hand label. Heuristic labeling functions
 * vote on the points they cover and abstain elsewhere; their votes are
 * combined by simple majority or weighting each rule by the log odds of its
 * accuracy. Each step adds the next rule. The result is a noisy training
 * set: crosses mark points whose weak label is wrong.
 */
export function WeakSupervisionView({ title, conceptId, config }: ViewProps) {
  const { seed, data, key } = useSemiSupervisedData(config, conceptId, 'manchas');
  const definitions = useMemo(
    () => [
      {
        type: 'select' as const,
        key: 'combinacion',
        label: 'Combinación de los votos',
        options: [
          { value: 'mayoria', label: 'Mayoría simple' },
          { value: 'ponderada', label: 'Ponderada por exactitud' },
        ],
        default: config.combinacion ?? 'mayoria',
      },
    ],
    [config.combinacion],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const weighted = values.combinacion === 'ponderada';
  const [run, setRun] = useState(0);
  const [active, update] = useResettableState<number>(`${key}|${run}`, () => 1);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(LABELING_FUNCTIONS.length, previous + 1)),
    reset: () => setRun((value) => value + 1),
    rate: RULES_PER_SECOND,
    done: active >= LABELING_FUNCTIONS.length,
  });

  const stats = LABELING_FUNCTIONS.map((rule) => labelingStats(data.points, rule));
  const weights = stats.map((s) => logOddsWeight(s.accuracy));
  const majority = combine(data.points, active, null);
  const weightedResult = combine(data.points, active, weights.slice(0, active));
  const shown = weighted ? weightedResult : majority;
  const header =
    `\\tilde{y}_i = \\operatorname{signo}\\Big(\\sum_{j=1}^{${active}} ${weighted ? 'w_j\\,' : ''}\\lambda_j(\\mathbf{x}_i)\\Big)` +
    (weighted ? `,\\quad w_j = \\log\\frac{a_j}{1 - a_j}` : '') +
    `,\\quad \\lambda_j \\in \\{-1, 0, 1\\}\\qquad \\text{cobertura } ${formatNumber(100 * shown.coverage, 1)}\\,\\%`;
  const description =
    `Supervisión débil con ${active} reglas combinadas por ${weighted ? 'votación ponderada' : 'mayoría simple'}: ` +
    `cubren ${percent(shown.coverage)} de los puntos y aciertan en ${Number.isNaN(shown.accuracy) ? 'ninguno' : percent(shown.accuracy)} de los cubiertos. ` +
    `Mayoría ${Number.isNaN(majority.accuracy) ? 'sin datos' : percent(majority.accuracy)}, ponderada ${Number.isNaN(weightedResult.accuracy) ? 'sin datos' : percent(weightedResult.accuracy)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        ...LABELING_FUNCTIONS.slice(0, active).map((rule, j) => ({
          label: `λ${j + 1}: ${rule.name}`,
          value: `cubre ${percent(stats[j]?.coverage ?? 0)}, acierta ${percent(stats[j]?.accuracy ?? 0)}`,
          color: RULE_COLORS[j],
        })),
        { label: 'Cobertura combinada', value: percent(shown.coverage) },
        {
          label: 'Exactitud, mayoría simple',
          value: Number.isNaN(majority.accuracy) ? 'sin datos' : percent(majority.accuracy),
        },
        {
          label: 'Exactitud, ponderada',
          value: Number.isNaN(weightedResult.accuracy)
            ? 'sin datos'
            : percent(weightedResult.accuracy),
        },
      ]}
      legend={[
        ...classLegend(['Etiqueta débil 0', 'Etiqueta débil 1'])
          .slice(0, 2)
          .map((item) => ({
            ...item,
            label: item.label.replace(' (etiqueta dada: círculo grande)', ''),
          })),
        { label: 'Todas las reglas se abstienen', color: DATA_COLORS.muted, shape: 'circle' },
        {
          label: 'Cruz: la etiqueta débil es incorrecta',
          color: DATA_COLORS.text,
          shape: 'circle',
        },
        ...LABELING_FUNCTIONS.slice(0, active).map((_, j) => ({
          label: `Frontera de λ${j + 1}`,
          color: RULE_COLORS[j] ?? DATA_COLORS.text,
          shape: 'dashed' as const,
        })),
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ClassPlane
        window={data.window}
        label={description}
        overlay={(x, y) => {
          const [x0, x1] = data.window.x;
          const [y0, y1] = data.window.y;
          const lines = [
            { a: { x: 0.8, y: y0 }, b: { x: 0.8, y: y1 } },
            { a: { x: -0.8, y: y0 }, b: { x: -0.8, y: y1 } },
            { a: { x: x0, y: 0.6 }, b: { x: x1, y: 0.6 } },
            {
              a: { x: Math.max(x0, -y1), y: Math.min(y1, -x0) },
              b: { x: Math.min(x1, -y0), y: Math.max(y0, -x1) },
            },
          ];
          return (
            <g aria-hidden="true" strokeWidth={2} strokeDasharray="6 4">
              {lines.slice(0, active).map((line, j) => (
                <line
                  key={j}
                  x1={x(line.a.x)}
                  y1={y(line.a.y)}
                  x2={x(line.b.x)}
                  y2={y(line.b.y)}
                  stroke={RULE_COLORS[j]}
                />
              ))}
            </g>
          );
        }}
        points={data.points.map((point, i) => {
          const label = shown.labels[i] ?? null;
          return { point, shown: label, role: label === null ? 'desconocida' : 'inferida' };
        })}
      />
    </VizFrame>
  );
}
