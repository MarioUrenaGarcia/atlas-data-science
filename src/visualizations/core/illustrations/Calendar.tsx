import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { LINE, PAPER, toneColor } from './tones.ts';

interface CalendarProps extends IllustrationProps {
  day: number | string;
  /** Short month or weekday name in the header strip. */
  header?: string;
}

/** Calendar page 36 by 40 units with a colored header and a large day number. */
export function Calendar({ day, header, tone = 1, ...rest }: CalendarProps) {
  return (
    <Placed {...rest}>
      <rect
        x={-18}
        y={-40}
        width={36}
        height={40}
        rx={4}
        fill={PAPER}
        stroke={LINE}
        strokeWidth={1.5}
      />
      <path
        d="M -18 -36 Q -18 -40 -14 -40 L 14 -40 Q 18 -40 18 -36 L 18 -29 L -18 -29 Z"
        fill={toneColor(tone)}
      />
      {header && (
        <text
          className={styles.value}
          y={-34.5}
          style={{ fontSize: sceneFont(7), fill: 'var(--color-surface)' }}
        >
          {header}
        </text>
      )}
      <text className={styles.label} y={-14} style={{ fontSize: sceneFont(15) }}>
        {day}
      </text>
    </Placed>
  );
}
