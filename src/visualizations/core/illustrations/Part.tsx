import { Placed, type IllustrationProps } from './Placed.tsx';
import { INK, PAPER, toneColor } from './tones.ts';

interface PartProps extends IllustrationProps {
  /** A defective piece shows a crack and takes the negative data color. */
  defective?: boolean;
}

const TEETH = 8;

/** Gear-shaped factory piece, 30 units across, for quality-control stories. */
export function Part({ defective = false, tone = 0, ...rest }: PartProps) {
  const fill = defective ? 'var(--data-negative)' : toneColor(tone);
  return (
    <Placed {...rest}>
      <g transform="translate(0 -15)">
        {Array.from({ length: TEETH }, (_, index) => (
          <rect
            key={index}
            x={-3}
            y={-15}
            width={6}
            height={7}
            rx={1}
            fill={fill}
            transform={`rotate(${(360 / TEETH) * index})`}
          />
        ))}
        <circle r={10.5} fill={fill} />
        <circle r={4} fill={PAPER} />
        {defective && (
          <path
            d="M 3 -10 L 0 -4 L 4 1 L 1 8"
            fill="none"
            stroke={INK}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        )}
      </g>
    </Placed>
  );
}
