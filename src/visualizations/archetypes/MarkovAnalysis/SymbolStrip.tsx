import type { CSSProperties } from 'react';
import { seriesColor } from '../../core/colors.ts';
import styles from './MarkovAnalysis.module.css';

interface SymbolStripProps {
  states: readonly string[];
  sequence: readonly number[];
  label: string;
}

/** Last values of a sequence of states as colored cells with the initial of each state. */
export function SymbolStrip({ states, sequence, label }: SymbolStripProps) {
  return (
    <div className={styles.strip} role="img" aria-label={label}>
      {sequence.map((state, index) => (
        <span
          key={index}
          className={styles.cell}
          style={{ ['--cell-color' as string]: seriesColor(state) } as CSSProperties}
          aria-hidden="true"
        >
          {(states[state] ?? '').slice(0, 2)}
        </span>
      ))}
    </div>
  );
}
