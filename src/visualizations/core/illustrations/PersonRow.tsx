import { Person } from './Person.tsx';
import type { Tone } from './tones.ts';

interface PersonRowProps {
  x?: number;
  y?: number;
  /** One entry per person, from left to right. */
  people: readonly { stature?: number; tone?: Tone; title?: string; highlighted?: boolean }[];
  gap?: number;
  size?: number;
  animate?: boolean;
}

/** People standing in a row on the same floor line, such as a queue or a sample. */
export function PersonRow({
  x = 0,
  y = 0,
  people,
  gap = 26,
  size = 1,
  animate = false,
}: PersonRowProps) {
  return (
    <g>
      {people.map((person, index) => (
        <Person
          key={index}
          x={x + index * gap * size}
          y={y}
          size={size}
          animate={animate}
          {...person}
        />
      ))}
    </g>
  );
}
