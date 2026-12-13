import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { LINE, PAPER, toneColor } from './tones.ts';

interface ThermometerProps extends IllustrationProps {
  /** Height of the column in [0, 1]. */
  level: number;
  reading?: string;
}

/** Thermometer 56 units tall whose column rises with the level. */
export function Thermometer({ level, reading, tone = 1, ...rest }: ThermometerProps) {
  const column = 40 * Math.max(0, Math.min(1, level));
  return (
    <Placed {...rest}>
      <rect
        x={-5}
        y={-56}
        width={10}
        height={48}
        rx={5}
        fill={PAPER}
        stroke={LINE}
        strokeWidth={1.5}
      />
      <rect
        x={-2.5}
        y={-12 - column}
        width={5}
        height={column + 4}
        rx={2.5}
        fill={toneColor(tone)}
      />
      <circle cy={-7} r={7} fill={toneColor(tone)} />
      {reading && (
        <text className={styles.value} x={18} y={-30} style={{ textAnchor: 'start' }}>
          {reading}
        </text>
      )}
    </Placed>
  );
}
