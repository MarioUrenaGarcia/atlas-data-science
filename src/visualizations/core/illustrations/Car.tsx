import { Placed, type IllustrationProps } from './Placed.tsx';
import { INK, toneColor, toneLight } from './tones.ts';

/** Car seen from the side, 56 units long, facing right. */
export function Car({ tone = 0, ...rest }: IllustrationProps) {
  return (
    <Placed {...rest}>
      <path
        d="M -28 -8 L -28 -18 Q -26 -22 -20 -22 L -12 -32 L 12 -32 L 20 -22 L 26 -21 Q 28 -20 28 -16 L 28 -8 Z"
        fill={toneColor(tone)}
      />
      <path
        d="M -9 -29 L 0 -29 L 0 -22 L -15 -22 Z M 3 -29 L 10 -29 L 16 -22 L 3 -22 Z"
        style={{ fill: toneLight(tone) }}
      />
      {[-17, 17].map((x) => (
        <circle key={x} cx={x} cy={-6} r={6} fill={INK} />
      ))}
    </Placed>
  );
}
