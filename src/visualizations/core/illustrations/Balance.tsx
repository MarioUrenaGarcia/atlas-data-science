import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { INK, LINE, toneColor } from './tones.ts';

interface BalanceProps extends IllustrationProps {
  /** Beam tilt in degrees; positive lowers the right pan. */
  tilt?: number;
  left?: string;
  right?: string;
}

const ARM = 30;

/** Two-pan balance, 60 units wide, for comparing weights or the two sides of an equation. */
export function Balance({ tilt = 0, left, right, tone = 0, ...rest }: BalanceProps) {
  const rad = (tilt * Math.PI) / 180;
  const dy = ARM * Math.sin(rad);
  const dx = ARM * Math.cos(rad);
  const pan = (x: number, y: number, text?: string) => (
    <g transform={`translate(${x} ${y})`}>
      <line x1={0} y1={0} x2={-8} y2={12} stroke={LINE} />
      <line x1={0} y1={0} x2={8} y2={12} stroke={LINE} />
      <path d="M -12 12 L 12 12 Q 10 17 0 17 Q -10 17 -12 12 Z" fill={toneColor(tone)} />
      {text && (
        <text className={styles.value} y={25}>
          {text}
        </text>
      )}
    </g>
  );
  return (
    <Placed {...rest}>
      <path d="M -12 0 L 12 0 L 3 -6 L 2 -44 L -2 -44 L -3 -6 Z" fill={INK} opacity={0.7} />
      <line
        x1={-dx}
        y1={-44 - dy}
        x2={dx}
        y2={-44 + dy}
        stroke={INK}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {pan(-dx, -44 - dy, left)}
      {pan(dx, -44 + dy, right)}
    </Placed>
  );
}
