import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { toneColor, toneLight } from './tones.ts';

interface PackageProps extends IllustrationProps {
  /** Text on the box, such as its weight or an order number. */
  tag?: string;
}

/** Cardboard box 32 units on a side, for shipments, orders and batches. */
export function Package({ tag, tone = 'neutral', ...rest }: PackageProps) {
  return (
    <Placed {...rest}>
      <rect x={-16} y={-30} width={32} height={30} rx={2} fill={toneColor(tone)} />
      <rect x={-3.5} y={-30} width={7} height={30} style={{ fill: toneLight(tone) }} />
      {tag && (
        <text
          className={styles.value}
          y={-11}
          style={{ fill: 'var(--color-surface)', fontSize: sceneFont(9) }}
        >
          {tag}
        </text>
      )}
    </Placed>
  );
}
