import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  bernoulliFeatureProbabilities,
  multinomialWordProbabilities,
  normalizeLogScores,
} from '../../../lib/ml/naiveBayes.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GroupedBars } from '../MarkovAnalysis/GroupedBars.tsx';
import styles from './InstanceLab.module.css';
import type { ModeConfig } from './schema.ts';

const WORDS = ['gratis', 'oferta', 'reunión', 'proyecto', 'ganar', 'informe'];
const CLASS_NAMES = ['spam', 'no spam'];
/** Word counts in the training messages of each class. */
const COUNTS = [
  [30, 25, 2, 3, 20, 0],
  [3, 4, 25, 30, 2, 16],
];
/** Training messages of each class that contain each word, out of DOCUMENTS. */
const PRESENCE = [
  [15, 13, 1, 2, 11, 0],
  [2, 3, 14, 16, 1, 9],
];
const DOCUMENTS = 20;
const PRIORS = [0.5, 0.5];
/** Example messages as word counts over WORDS. */
const MESSAGES = [
  [1, 1, 0, 0, 1, 0],
  [0, 0, 1, 1, 0, 1],
  [1, 1, 1, 0, 0, 1],
  [0, 0, 0, 1, 2, 0],
];
const STEPS_PER_SECOND = 1;

interface TextViewProps {
  config: ModeConfig<'texto'>;
  title: string;
  seed: number;
}

/**
 * Naive Bayes for text, spam against legitimate mail. The bars show the
 * probability of each word in each class, estimated from counts with Laplace
 * smoothing alpha. The animation reads the message word by word and adds each
 * word's log probability to the score of each class; the multinomial model
 * uses only the words present, as many times as they appear, while the
 * Bernoulli model also counts every absent word through 1 - p.
 */
export function TextView({ config, title }: TextViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'modelo',
        label: 'Modelo',
        options: [
          { value: 'multinomial', label: 'Multinomial (conteos)' },
          { value: 'bernoulli', label: 'Bernoulli (presencia y ausencia)' },
        ],
        default: config.modelo ?? 'multinomial',
      },
      {
        type: 'number',
        key: 'alfa',
        label: 'Suavizado de Laplace',
        symbol: 'α',
        min: 0,
        max: 5,
        step: 0.1,
        digits: 1,
        default: config.alfa ?? 1,
      },
      {
        type: 'select',
        key: 'documento',
        label: 'Mensaje',
        options: MESSAGES.map((m, i) => ({
          value: String(i),
          label: m.flatMap((c, j) => Array.from({ length: c }, () => WORDS[j] ?? '')).join(' '),
        })),
        default: String(config.documento ?? 0),
      },
    ],
    [config.modelo, config.alfa, config.documento],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const model = values.modelo as 'multinomial' | 'bernoulli';
  const alpha = Number(values.alfa);
  const documentIndex = Number(values.documento);

  const probs = useMemo(
    () =>
      model === 'multinomial'
        ? COUNTS.map((c) => multinomialWordProbabilities(c, alpha))
        : PRESENCE.map((c) => bernoulliFeatureProbabilities(c, DOCUMENTS, alpha)),
    [model, alpha],
  );
  // Terms read in order: each occurrence for the multinomial model, every vocabulary word for Bernoulli.
  const terms = useMemo(() => {
    const message = MESSAGES[documentIndex] ?? MESSAGES[0] ?? [];
    return model === 'multinomial'
      ? message.flatMap((c, j) => Array.from({ length: c }, () => ({ word: j, present: true })))
      : WORDS.map((_, j) => ({ word: j, present: (message[j] ?? 0) > 0 }));
  }, [model, documentIndex]);
  const { index, playback } = useStepTimeline({
    count: terms.length,
    labels: [
      'Probabilidades a priori',
      ...terms.map((t) => `${t.present ? '' : 'sin '}«${WORDS[t.word]}»`),
    ],
    rate: STEPS_PER_SECOND,
    resetKey: `${model}|${alpha}|${values.documento}`,
  });
  const read = terms.slice(0, index);
  const scores = CLASS_NAMES.map((_, k) => {
    let s = Math.log(PRIORS[k] ?? 0.5);
    for (const t of read) {
      const q = probs[k]?.[t.word] ?? 0;
      const term = t.present ? q : 1 - q;
      s += term > 0 ? Math.log(term) : -Infinity;
    }
    return s;
  });
  const finite = scores.every(Number.isFinite);
  const posterior = finite
    ? normalizeLogScores(scores)
    : scores.map((s) => (Number.isFinite(s) ? 1 / scores.filter(Number.isFinite).length : 0));
  const current = read[read.length - 1];
  const f = (v: number, d = 3) => formatNumber(v, d);
  const zeroWords = WORDS.filter((_, j) => probs.some((p) => (p[j] ?? 0) === 0));

  const header =
    model === 'multinomial'
      ? `\\hat{P}(w \\mid c) = \\frac{n_{w,c} + \\alpha}{n_c + \\alpha V}, \\qquad \\log P(c \\mid d) = \\log \\pi_c + \\sum_{w \\in d} \\log \\hat{P}(w \\mid c) + \\text{cte.}, \\qquad \\alpha = ${f(alpha, 1)}`
      : `\\hat{p}_{w,c} = \\frac{m_{w,c} + \\alpha}{m_c + 2\\alpha}, \\qquad \\log P(c \\mid d) = \\log \\pi_c + \\sum_{w} \\big(x_w \\log \\hat{p}_{w,c} + (1 - x_w)\\log(1 - \\hat{p}_{w,c})\\big) + \\text{cte.}`;
  const description =
    `Bayes ingenuo ${model} con α = ${f(alpha, 1)}. Términos leídos: ${read.length} de ${terms.length}. ` +
    `Probabilidad de spam ${f(posterior[0] ?? 0)} y de no spam ${f(posterior[1] ?? 0)}.` +
    (zeroWords.length > 0
      ? ` Sin suavizado, ${zeroWords.join(', ')} tiene probabilidad cero en alguna clase.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Términos leídos', value: `${read.length} de ${terms.length}` },
        {
          label: 'Término actual',
          value: current ? `${current.present ? '' : 'sin '}${WORDS[current.word]}` : 'ninguno',
        },
        ...(current
          ? CLASS_NAMES.map((name, k) => {
              const q = probs[k]?.[current.word] ?? 0;
              return {
                label: `Probabilidad del término dado ${name}`,
                value: f(current.present ? q : 1 - q, 4),
                color: seriesColor(k),
              };
            })
          : []),
        {
          label: 'Log-puntaje spam / no spam',
          value: `${f(scores[0] ?? 0, 2)} / ${f(scores[1] ?? 0, 2)}`,
        },
        { label: 'P(spam | mensaje)', value: f(posterior[0] ?? 0), color: seriesColor(0) },
        { label: 'P(no spam | mensaje)', value: f(posterior[1] ?? 0), color: seriesColor(1) },
      ]}
      legend={CLASS_NAMES.map((name, k) => ({
        label: `Probabilidad en ${name}`,
        color: seriesColor(k),
        shape: 'square' as const,
      }))}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>
            {model === 'multinomial'
              ? 'Probabilidad de cada palabra por clase'
              : 'Probabilidad de que aparezca cada palabra por clase'}
          </p>
          <GroupedBars
            groups={WORDS}
            series={CLASS_NAMES.map((_, k) => ({ values: probs[k] ?? [], color: seriesColor(k) }))}
            highlight={current ? current.word : null}
            label={`Probabilidades estimadas de cada palabra en spam y no spam con α = ${f(alpha, 1)}.`}
            format={(v) => formatNumber(v, 2)}
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Probabilidad posterior después de cada término</p>
          <GroupedBars
            groups={CLASS_NAMES}
            series={[{ values: posterior, color: DATA_COLORS.primary }]}
            yMax={1}
            label={`Probabilidad posterior de cada clase: spam ${f(posterior[0] ?? 0)}.`}
            format={(v) => formatNumber(v, 3)}
            aspect={0.7}
          />
        </div>
      </div>
    </VizFrame>
  );
}
