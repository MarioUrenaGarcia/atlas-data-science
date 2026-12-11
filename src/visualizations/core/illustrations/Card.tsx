import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { INK, LINE, PAPER, toneColor } from './tones.ts';

export type Suit = 'corazones' | 'diamantes' | 'treboles' | 'picas';

interface CardProps extends IllustrationProps {
  rank: string;
  suit: Suit;
  /** Face down shows the back pattern instead of rank and suit. */
  faceDown?: boolean;
}

const SUIT_PATH: Record<Suit, string> = {
  corazones: 'M 0 6 C -9 -1 -8 -8 -4 -8 C -2 -8 0 -6 0 -4 C 0 -6 2 -8 4 -8 C 8 -8 9 -1 0 6 Z',
  diamantes: 'M 0 -8 L 6 0 L 0 8 L -6 0 Z',
  treboles:
    'M 0 -8 A 3.6 3.6 0 1 1 0 -0.8 A 3.6 3.6 0 1 1 -3 4 L -1 4 L -2 8 L 2 8 L 1 4 L 3 4 A 3.6 3.6 0 1 1 0 -0.8 A 3.6 3.6 0 0 1 0 -8 Z',
  picas:
    'M 0 -8 C 8 -1 8 5 3 5 C 1.5 5 0.5 4 0 3 L 1.5 8 L -1.5 8 L 0 3 C -0.5 4 -1.5 5 -3 5 C -8 5 -8 -1 0 -8 Z',
};

/** Playing card 30 by 42 units; hearts and diamonds use the second data color, as red suits. */
export function Card({ rank, suit, faceDown = false, ...rest }: CardProps) {
  const red = suit === 'corazones' || suit === 'diamantes';
  const ink = red ? toneColor(1) : INK;
  return (
    <Placed {...rest}>
      <rect
        x={-15}
        y={-42}
        width={30}
        height={42}
        rx={4}
        fill={PAPER}
        stroke={LINE}
        strokeWidth={1.5}
      />
      {faceDown ? (
        <rect x={-11} y={-38} width={22} height={34} rx={2} fill={toneColor(0)} opacity={0.6} />
      ) : (
        <>
          <text className={styles.value} x={-9} y={-35} style={{ fill: ink }}>
            {rank}
          </text>
          <path d={SUIT_PATH[suit]} fill={ink} transform="translate(0 -19)" />
        </>
      )}
    </Placed>
  );
}
