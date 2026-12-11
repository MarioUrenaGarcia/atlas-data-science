import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { INK, toneColor, toneLight } from './tones.ts';

interface BusProps extends IllustrationProps {
  /** Route number or name shown on the front sign. */
  route?: string;
}

/** City bus seen from the side, 96 units long, facing right. */
export function Bus({ route, tone = 0, ...rest }: BusProps) {
  return (
    <Placed {...rest}>
      <rect x={-48} y={-42} width={96} height={34} rx={7} fill={toneColor(tone)} />
      {[-40, -24, -8, 8].map((x) => (
        <rect
          key={x}
          x={x}
          y={-37}
          width={13}
          height={12}
          rx={2}
          style={{ fill: toneLight(tone) }}
        />
      ))}
      <rect x={27} y={-37} width={13} height={27} rx={2} style={{ fill: toneLight(tone) }} />
      {route && (
        <text className={styles.value} x={33.5} y={-45} style={{ fontSize: sceneFont(8) }}>
          {route}
        </text>
      )}
      {[-30, 26].map((x) => (
        <circle key={x} cx={x} cy={-7} r={7} fill={INK} />
      ))}
    </Placed>
  );
}
