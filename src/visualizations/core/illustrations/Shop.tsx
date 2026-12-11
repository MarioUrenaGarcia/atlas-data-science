import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { INK, LINE, PAPER, toneColor, toneLight } from './tones.ts';

interface ShopProps extends IllustrationProps {
  /** Name on the sign above the awning. */
  sign?: string;
  /** Door opening in [0, 1]. */
  open?: number;
}

const STRIPES = 6;

/** Storefront 120 by 92 units with an awning and a door; the anchor is the bottom center. */
export function Shop({ sign, open = 0, tone = 0, ...rest }: ShopProps) {
  const doorWidth = 26 * (1 - 0.8 * Math.max(0, Math.min(1, open)));
  return (
    <Placed {...rest}>
      <rect x={-60} y={-80} width={120} height={80} fill={PAPER} stroke={LINE} strokeWidth={1.5} />
      {Array.from({ length: STRIPES }, (_, index) => (
        <path
          key={index}
          d={`M ${-62 + index * 20.7} -80 l 20.7 0 l 0 10 q -10.35 7 -20.7 0 Z`}
          style={{ fill: index % 2 === 0 ? toneColor(tone) : toneLight(tone) }}
        />
      ))}
      <rect
        x={-50}
        y={-56}
        width={36}
        height={26}
        rx={2}
        style={{ fill: toneLight(tone) }}
        opacity={0.6}
      />
      <rect x={10} y={-56} width={30} height={56} fill={INK} opacity={0.12} />
      <rect
        x={10}
        y={-56}
        width={doorWidth}
        height={56}
        style={{ fill: toneLight(tone) }}
        stroke={LINE}
      />
      {sign && (
        <text className={styles.label} y={-88}>
          {sign}
        </text>
      )}
    </Placed>
  );
}
