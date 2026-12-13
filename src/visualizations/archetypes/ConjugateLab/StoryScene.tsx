import {
  Clock,
  Part,
  Person,
  Scene,
  sceneFont,
  Thermometer,
} from '../../core/illustrations/index.ts';

const WIDTH = 640;
const HEIGHT = 126;
const FLOOR = 104;
/** Most recent observations kept on stage; older ones have already left the scene. */
const VISIBLE = 9;
const SLOT = 62;
const FIRST_X = 60;
const MAX_PEOPLE = 12;
const PERSON_GAP = 34;

export type StoryKind = 'beta-binomial' | 'normal-normal' | 'gamma-poisson';

interface StorySceneProps {
  kind: StoryKind;
  data: readonly number[];
  /** Observations already seen. */
  seen: number;
  unit?: string;
  /** Lowest and highest reading, to fill the thermometers. */
  scale?: [number, number];
  label: string;
}

function headline(kind: StoryKind, data: readonly number[], seen: number, unit: string): string {
  if (seen === 0) {
    return kind === 'gamma-poisson'
      ? 'Antes de contar: solo el prior'
      : 'Antes de observar: solo el prior';
  }
  const value = data[seen - 1] ?? 0;
  switch (kind) {
    case 'beta-binomial':
      return `Pieza ${seen}: ${value === 1 ? 'defectuosa' : 'sin defecto'}`;
    case 'normal-normal':
      return `Lectura ${seen}: ${value.toFixed(1)} ${unit}`;
    case 'gamma-poisson':
      return `Hora ${seen}: ${value} ${value === 1 ? 'llegada' : 'llegadas'}`;
  }
}

/**
 * The data-generating story above the chart: parts leaving inspection,
 * thermometer readings or arrivals during the current hour. The newest
 * observation is highlighted with the same tone as the posterior.
 */
export function StoryScene({
  kind,
  data,
  seen,
  unit = '',
  scale = [0, 1],
  label,
}: StorySceneProps) {
  const first = Math.max(0, seen - VISIBLE);
  const shown = data.slice(first, seen);
  const span = scale[1] - scale[0] || 1;
  return (
    <Scene width={WIDTH} height={HEIGHT} floor={FLOOR} label={label}>
      <text
        x={WIDTH / 2}
        y={20}
        textAnchor="middle"
        style={{ fontSize: sceneFont(13) }}
        fontWeight={600}
        fill="var(--color-text)"
      >
        {headline(kind, data, seen, unit)}
      </text>
      {kind === 'gamma-poisson' ? (
        <>
          <Clock
            x={56}
            y={FLOOR}
            minutes={seen * 60}
            caption={seen === 0 ? 'inicio' : `hora ${seen}`}
          />
          {Array.from({ length: Math.min(MAX_PEOPLE, data[seen - 1] ?? 0) }, (_, i) =>
            seen === 0 ? null : (
              <Person
                key={`${seen}-${i}`}
                x={140 + i * PERSON_GAP}
                y={FLOOR}
                tone={1}
                animate
                delay={i * 40}
                title={`Llegada ${i + 1} de la hora ${seen}`}
              />
            ),
          )}
        </>
      ) : (
        shown.map((value, i) => {
          const index = first + i;
          const latest = index === seen - 1;
          const x = FIRST_X + i * SLOT;
          return kind === 'beta-binomial' ? (
            <Part
              key={index}
              x={x}
              y={FLOOR}
              defective={value === 1}
              tone={0}
              highlighted={latest}
              animate
              title={`Pieza ${index + 1}, ${value === 1 ? 'defectuosa' : 'sin defecto'}`}
            />
          ) : (
            <Thermometer
              key={index}
              x={x}
              y={FLOOR}
              level={0.15 + (0.8 * (value - scale[0])) / span}
              reading={value.toFixed(1)}
              tone={latest ? 1 : 0}
              highlighted={latest}
              animate
              title={`Lectura ${index + 1}: ${value.toFixed(1)} ${unit}`}
            />
          );
        })
      )}
    </Scene>
  );
}
