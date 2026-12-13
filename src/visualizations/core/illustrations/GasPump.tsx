import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { INK, PAPER, toneColor } from './tones.ts';

interface GasPumpProps extends IllustrationProps {
  reading?: string;
}

/** Fuel pump 30 by 52 units with a display and a hose. */
export function GasPump({ reading, tone = 2, ...rest }: GasPumpProps) {
  return (
    <Placed {...rest}>
      <rect x={-15} y={-52} width={26} height={52} rx={4} fill={toneColor(tone)} />
      <rect x={-13} y={-47} width={22} height={12} rx={2} fill={PAPER} />
      {reading && (
        <text className={styles.value} x={-2} y={-41} style={{ fontSize: sceneFont(7.5) }}>
          {reading}
        </text>
      )}
      <path
        d="M 11 -30 Q 20 -30 20 -20 L 20 -8 Q 20 -4 16 -4"
        fill="none"
        stroke={INK}
        strokeWidth={2}
      />
      <rect x={13} y={-35} width={5} height={8} rx={1} fill={INK} />
    </Placed>
  );
}
