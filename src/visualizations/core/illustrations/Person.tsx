import { Placed, type IllustrationProps } from './Placed.tsx';
import { INK, toneColor, toneLight } from './tones.ts';

interface PersonProps extends IllustrationProps {
  /** Relative stature; 1 is the nominal 48 units, 1.2 is a person 20 % taller. */
  stature?: number;
  /** Legs apart, for people who are moving. */
  walking?: boolean;
}

/** Standing person, drawn from the feet up so people of different statures share a floor line. */
export function Person({ stature = 1, walking = false, tone = 0, ...rest }: PersonProps) {
  const hip = -14 * stature;
  const shoulder = -34 * stature;
  const swing = walking ? 14 : 0;
  return (
    <Placed {...rest}>
      <g style={{ transform: `translate(0px, ${hip}px)` }}>
        <rect
          x={-7}
          y={0}
          width={5}
          height={-hip}
          rx={2}
          fill={INK}
          opacity={0.75}
          style={{ transform: `rotate(${swing}deg)`, transformOrigin: '-4.5px 0px' }}
        />
        <rect
          x={2}
          y={0}
          width={5}
          height={-hip}
          rx={2}
          fill={INK}
          opacity={0.75}
          style={{ transform: `rotate(${-swing}deg)`, transformOrigin: '4.5px 0px' }}
        />
      </g>
      <rect
        x={-9.5}
        y={shoulder}
        width={19}
        height={hip - shoulder + 3}
        rx={7}
        fill={toneColor(tone)}
      />
      <circle
        cx={0}
        cy={shoulder - 8}
        r={7}
        style={{ fill: toneLight(tone) }}
        stroke={toneColor(tone)}
        strokeWidth={1.5}
      />
    </Placed>
  );
}
