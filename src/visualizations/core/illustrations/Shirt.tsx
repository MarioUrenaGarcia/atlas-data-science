import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { toneColor } from './tones.ts';

interface ShirtProps extends IllustrationProps {
  /** Size letter printed on the shirt ("CH", "M", "G"). */
  sizeLabel?: string;
}

/** T-shirt 44 units wide, for categories such as clothing sizes. */
export function Shirt({ sizeLabel, tone = 0, ...rest }: ShirtProps) {
  return (
    <Placed {...rest}>
      <path
        d="M -8 -40 Q 0 -34 8 -40 L 22 -33 L 17 -22 L 12 -25 L 12 0 L -12 0 L -12 -25 L -17 -22 L -22 -33 Z"
        fill={toneColor(tone)}
      />
      {sizeLabel && (
        <text className={styles.label} y={-14} style={{ fill: 'var(--color-surface)' }}>
          {sizeLabel}
        </text>
      )}
    </Placed>
  );
}
