import type { CSSProperties } from 'react';
import styles from './MarkovAnalysis.module.css';

export interface ClassEntry {
  members: string[];
  color: string;
  note: string;
}

/** Discovered classes with their color swatch and a short classification. */
export function ClassList({ entries, label }: { entries: readonly ClassEntry[]; label: string }) {
  return (
    <ul className={styles.classList} aria-label={label}>
      {entries.map((entry) => (
        <li key={entry.members.join('|')} className={styles.classItem}>
          <span
            className={styles.swatch}
            style={{ ['--swatch-color' as string]: entry.color } as CSSProperties}
            aria-hidden="true"
          />
          {`{${entry.members.join(', ')}}: ${entry.note}`}
        </li>
      ))}
    </ul>
  );
}
