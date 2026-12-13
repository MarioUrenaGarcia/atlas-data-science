import { useState } from 'react';
import { crfMarginals, crfViterbi } from '../../../lib/ml/graphical.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './GraphicalModelViz.module.css';

/** Transition weight w visited by the animation: score w for keeping the label, -w for switching. */
const WEIGHTS = [0, 0.5, 1, 1.5, 2, 3];
const STEPS_PER_SECOND = 0.6;

interface CrfViewProps {
  title: string;
  words: readonly string[];
  scores: readonly (readonly [number, number])[];
  labels: readonly [string, string];
}

/**
 * A linear-chain CRF labels a sequence. Each position has scores for the two
 * labels from its own word, and a transition score rewards keeping the same
 * label as the previous position. The table shows P(label | whole sentence)
 * at each position, computed by forward-backward, and marks the Viterbi
 * sequence. The animation raises the transition weight: with w = 0 each word
 * is labeled alone; with large w the sequence prefers to stay on one label.
 */
export function CrfView({ title, words, scores, labels }: CrfViewProps) {
  const [step, setStep] = useState(0);
  const last = WEIGHTS.length - 1;
  const playback = usePlayback({
    step: () => setStep((value) => Math.min(last, value + 1)),
    reset: () => setStep(0),
    rate: STEPS_PER_SECOND,
    done: step >= last,
  });
  const w = WEIGHTS[step] ?? 0;
  const crf = {
    unary: scores.slice(0, words.length),
    transition: [
      [w, -w],
      [-w, w],
    ],
  };
  const { marginals, logPartition } = crfMarginals(crf);
  const viterbi = crfViterbi(crf);
  const sequence = viterbi.labels.map((l) => labels[l] ?? '').join(' ');
  const description =
    `Peso de transición w = ${formatNumber(w, 1)}: la mejor secuencia es ${sequence}, con puntaje ${formatNumber(viterbi.score, 2)}. ` +
    words
      .map((word, t) => `${word}: P(${labels[1]}) = ${formatNumber(marginals[t]?.[1] ?? 0, 3)}`)
      .join(', ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Peso de transición w', value: formatNumber(w, 1) },
        { label: 'Secuencia de Viterbi', value: sequence, color: DATA_COLORS.highlight },
        { label: 'Puntaje de la secuencia', value: formatNumber(viterbi.score, 2) },
        { label: 'log Z(x)', value: formatNumber(logPartition, 3) },
      ]}
      legend={[{ label: 'Etiqueta elegida por Viterbi', color: DATA_COLORS.highlight }]}
      description={description}
      graphic="html"
    >
      <FormulaLine
        tex={`P(\\mathbf{y} \\mid \\mathbf{x}) = \\frac{1}{Z(\\mathbf{x})}\\exp\\Big(\\sum_t s_t(y_t) + \\sum_t w\\,[y_{t-1} = y_t] - w\\,[y_{t-1} \\ne y_t]\\Big),\\quad w = ${formatNumber(w, 1)}`}
      />
      <div className={styles.scroll} tabIndex={0} role="region" aria-label="Tabla de etiquetados">
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Posición</th>
              {words.map((word, t) => (
                <th key={t}>{word}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((name, j) => (
              <tr key={name}>
                <th>P({name})</th>
                {words.map((_, t) => (
                  <td key={t} className={viterbi.labels[t] === j ? styles.best : undefined}>
                    {formatNumber(marginals[t]?.[j] ?? 0, 3)}
                  </td>
                ))}
              </tr>
            ))}
            {labels.map((name, j) => (
              <tr key={`s-${name}`}>
                <th>s({name})</th>
                {words.map((_, t) => (
                  <td key={t}>{formatNumber(scores[t]?.[j] ?? 0, 1)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </VizFrame>
  );
}
