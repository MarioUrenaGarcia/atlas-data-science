import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { PAPER, toneColor } from './tones.ts';

/** Text height relative to the radius; three characters such as 0.7 still fit inside. */
const MARK_SCALE = 0.62;
/** Largest mark that still fits inside the ball, however much the scene enlarges text. */
const MAX_MARK_SCALE = 1.05;

interface BallProps extends IllustrationProps {
  /** Number or letter painted on the ball, as in a lottery draw. */
  mark?: string;
  radius?: number;
}

/** Ball resting on the anchor point, such as the balls drawn from an urn. */
export function Ball({ mark, radius = 8, tone = 0, ...rest }: BallProps) {
  return (
    <Placed {...rest}>
      <circle cy={-radius} r={radius} fill={toneColor(tone)} />
      <circle
        cx={-radius * 0.35}
        cy={-radius * 1.35}
        r={radius * 0.28}
        fill={PAPER}
        opacity={0.45}
      />
      {mark && (
        <text
          className={styles.value}
          y={-radius}
          style={{ fontSize: sceneFont(radius * MARK_SCALE, radius * MAX_MARK_SCALE) }}
        >
          {mark}
        </text>
      )}
    </Placed>
  );
}
