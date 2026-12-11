import type { Confusion } from '../../../lib/ml/metrics.ts';
import styles from './MetricThreshold.module.css';

interface ConfusionTableProps {
  confusion: Confusion;
  positiveLabel: string;
  negativeLabel: string;
}

/** Two by two confusion matrix with true classes in rows and predictions in columns. */
export function ConfusionTable({ confusion, positiveLabel, negativeLabel }: ConfusionTableProps) {
  const cell = (label: string, value: number, correct: boolean) => (
    <td className={correct ? styles.correct : styles.wrong}>
      <span className={styles.cellLabel}>{label}</span>
      <span className={styles.cellValue}>{value}</span>
    </td>
  );
  return (
    <div className={styles.scroll}>
      <table className={styles.matrix} aria-label="Matriz de confusión">
        <thead>
          <tr>
            <th scope="col">Real \ Predicción</th>
            <th scope="col">{positiveLabel}</th>
            <th scope="col">{negativeLabel}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{positiveLabel}</th>
            {cell('VP', confusion.tp, true)}
            {cell('FN', confusion.fn, false)}
          </tr>
          <tr>
            <th scope="row">{negativeLabel}</th>
            {cell('FP', confusion.fp, false)}
            {cell('VN', confusion.tn, true)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
