import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { INK, toneColor, toneLight } from './tones.ts';

interface CoinProps extends IllustrationProps {
  /** Visible face: the eagle side or the sun side of a Mexican peso. */
  face?: 'aguila' | 'sol';
  /** Progress of a flip in [0, 1]; the coin narrows and widens as it turns. */
  flip?: number;
}

/** Coin seen from the front, 28 units wide, resting on the anchor point. */
export function Coin({ face = 'aguila', flip = 0, tone = 'highlight', ...rest }: CoinProps) {
  const squash = Math.max(0.08, Math.abs(Math.cos(Math.PI * flip)));
  return (
    <Placed {...rest}>
      <g style={{ transform: `translate(0px, -14px) scale(1, ${squash})` }}>
        <circle r={14} fill={toneColor(tone)} stroke={INK} strokeOpacity={0.35} />
        <circle r={10} style={{ fill: toneLight(tone) }} />
        <text className={styles.label} y={0.5}>
          {face === 'aguila' ? 'A' : 'S'}
        </text>
      </g>
    </Placed>
  );
}
