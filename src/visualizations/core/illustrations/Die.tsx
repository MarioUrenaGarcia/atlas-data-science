import { Placed, type IllustrationProps } from './Placed.tsx';
import { INK, PAPER, toneColor } from './tones.ts';

interface DieProps extends IllustrationProps {
  value: 1 | 2 | 3 | 4 | 5 | 6;
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

/** Six-sided die showing its upper face, 28 units on a side. */
export function Die({ value, tone = 'neutral', ...rest }: DieProps) {
  return (
    <Placed {...rest}>
      <rect
        x={-14}
        y={-28}
        width={28}
        height={28}
        rx={6}
        fill={PAPER}
        stroke={toneColor(tone)}
        strokeWidth={2.5}
      />
      {(PIPS[value] ?? []).map(([px, py], index) => (
        <circle key={index} cx={px * 7.5} cy={-14 + py * 7.5} r={2.6} fill={INK} />
      ))}
    </Placed>
  );
}
