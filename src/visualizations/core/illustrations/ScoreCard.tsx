import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { INK, PAPER, toneColor } from './tones.ts';

interface ScoreCardProps extends IllustrationProps {
  score: string;
}

/** Judge's paddle with a score, 30 units wide, for ratings given by several judges. */
export function ScoreCard({ score, tone = 0, ...rest }: ScoreCardProps) {
  return (
    <Placed {...rest}>
      <rect x={-2} y={-22} width={4} height={22} rx={1.5} fill={INK} opacity={0.6} />
      <rect
        x={-15}
        y={-50}
        width={30}
        height={30}
        rx={5}
        fill={PAPER}
        stroke={toneColor(tone)}
        strokeWidth={3}
      />
      <text className={styles.label} y={-35} style={{ fontSize: sceneFont(13) }}>
        {score}
      </text>
    </Placed>
  );
}
