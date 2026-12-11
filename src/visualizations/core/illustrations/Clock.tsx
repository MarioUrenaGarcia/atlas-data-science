import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { INK, LINE, PAPER, toneColor } from './tones.ts';

interface ClockProps extends IllustrationProps {
  /** Elapsed minutes; the long hand turns once every 60. */
  minutes: number;
  /** Text under the clock, such as "minuto 4.2". */
  caption?: string;
}

/** Wall clock, 40 units across, whose hands follow the simulated time. */
export function Clock({ minutes, caption, tone = 0, ...rest }: ClockProps) {
  const minuteAngle = (minutes % 60) * 6;
  const hourAngle = (minutes / 60) * 30;
  return (
    <Placed {...rest}>
      <g transform="translate(0 -20)">
        <circle r={20} fill={PAPER} stroke={toneColor(tone)} strokeWidth={3} />
        {Array.from({ length: 12 }, (_, index) => (
          <line
            key={index}
            x1={0}
            y1={-17}
            x2={0}
            y2={-14}
            stroke={LINE}
            strokeWidth={1.5}
            transform={`rotate(${index * 30})`}
          />
        ))}
        <line
          x1={0}
          y1={0}
          x2={0}
          y2={-9}
          stroke={INK}
          strokeWidth={2.5}
          strokeLinecap="round"
          transform={`rotate(${hourAngle})`}
        />
        <line
          x1={0}
          y1={0}
          x2={0}
          y2={-15}
          stroke={toneColor(tone)}
          strokeWidth={2}
          strokeLinecap="round"
          transform={`rotate(${minuteAngle})`}
        />
        <circle r={2} fill={INK} />
      </g>
      {caption && (
        <text className={styles.value} y={10}>
          {caption}
        </text>
      )}
    </Placed>
  );
}
