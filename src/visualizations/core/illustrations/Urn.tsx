import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { LINE, PAPER, toneColor, type Tone } from './tones.ts';

interface UrnProps extends IllustrationProps {
  /** Color of each ball inside, filled from the bottom row up. */
  balls: readonly Tone[];
  label?: string;
}

const COLUMNS = 6;
const BALL = 4.6;
/** Balls that fit inside the drawing; larger urns are shown by their count in the label. */
const MAX_BALLS = 36;

/** Glass urn with colored balls, 64 units tall, for draws with and without replacement. */
export function Urn({ balls, label, ...rest }: UrnProps) {
  return (
    <Placed {...rest}>
      <path
        d="M -22 -64 L 22 -64 L 22 -58 Q 34 -50 34 -26 Q 34 0 0 0 Q -34 0 -34 -26 Q -34 -50 -22 -58 Z"
        fill={PAPER}
        stroke={LINE}
        strokeWidth={2}
      />
      {balls.slice(0, MAX_BALLS).map((tone, index) => {
        const row = Math.floor(index / COLUMNS);
        const column = index % COLUMNS;
        const offset = row % 2 === 0 ? 0 : BALL;
        return (
          <circle
            key={index}
            cx={-23 + offset + column * BALL * 2 + BALL}
            cy={-BALL - 2 - row * BALL * 1.8}
            r={BALL}
            fill={toneColor(tone)}
          />
        );
      })}
      {label && (
        <text className={styles.label} y={12}>
          {label}
        </text>
      )}
    </Placed>
  );
}
