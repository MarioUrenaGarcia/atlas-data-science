import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { INK, LINE, PAPER, toneColor } from './tones.ts';

interface SensorProps extends IllustrationProps {
  /** Reading on the display, already formatted with its unit. */
  reading?: string;
  /** Lights the status lamp, for a sensor that just sent a measurement. */
  active?: boolean;
}

/** Measuring station on a post with a small display, 52 units tall. */
export function Sensor({ reading, active = false, tone = 0, ...rest }: SensorProps) {
  return (
    <Placed {...rest}>
      <rect x={-1.5} y={-24} width={3} height={24} fill={LINE} />
      <rect x={-21} y={-48} width={42} height={24} rx={4} fill={toneColor(tone)} />
      <rect x={-18} y={-45} width={36} height={14} rx={2} fill={PAPER} />
      {reading && (
        <text className={styles.value} y={-38} style={{ fontSize: sceneFont(9) }}>
          {reading}
        </text>
      )}
      <circle
        cx={11}
        cy={-28}
        r={2.2}
        fill={active ? 'var(--data-5)' : INK}
        opacity={active ? 1 : 0.35}
      />
      <line
        x1={-10}
        y1={-48}
        x2={-14}
        y2={-56}
        stroke={INK}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </Placed>
  );
}
