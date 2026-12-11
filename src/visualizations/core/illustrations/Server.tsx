import { Placed, type IllustrationProps } from './Placed.tsx';
import { INK, toneColor, toneLight } from './tones.ts';

interface ServerProps extends IllustrationProps {
  /** Number of busy units out of three, lit from the bottom. */
  busy?: number;
  /** Marks the server as failed with the negative data color. */
  down?: boolean;
}

/** Server rack 34 by 56 units with three units and their status lamps. */
export function Server({ busy = 0, down = false, tone = 0, ...rest }: ServerProps) {
  const body = down ? 'var(--data-negative)' : toneColor(tone);
  return (
    <Placed {...rest}>
      <rect x={-17} y={-56} width={34} height={56} rx={4} fill={body} />
      {[0, 1, 2].map((unit) => {
        const y = -16 - unit * 17;
        const lit = unit < busy && !down;
        return (
          <g key={unit}>
            <rect x={-13} y={y} width={26} height={12} rx={2} style={{ fill: toneLight(tone) }} />
            <circle
              cx={8}
              cy={y + 6}
              r={2.2}
              fill={lit ? 'var(--data-5)' : INK}
              opacity={lit ? 1 : 0.3}
            />
            <line
              x1={-9}
              y1={y + 6}
              x2={2}
              y2={y + 6}
              stroke={INK}
              strokeOpacity={0.35}
              strokeWidth={1.5}
            />
          </g>
        );
      })}
    </Placed>
  );
}
