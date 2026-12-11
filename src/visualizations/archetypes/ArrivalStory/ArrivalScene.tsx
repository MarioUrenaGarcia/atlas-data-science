import { Clock, Person, Scene, Shop } from '../../core/illustrations/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';

const WIDTH = 640;
const HEIGHT = 210;
const FLOOR = 178;
const START_X = 24;
const DOOR_X = 586;
const SHOP_X = 572;
/** People walking at the same time are offset in depth so they do not overlap exactly. */
const LANES = [0, -6, 6];

interface ArrivalSceneProps {
  times: readonly number[];
  /** Number of arrivals up to now. */
  arrived: number;
  now: number;
  /** Simulated time a person takes to walk from the left edge to the door. */
  walk: number;
  unit: string;
  place: string;
  subject: string;
  label: string;
}

/**
 * The street in front of the shop at time now: everyone whose arrival time
 * is less than one walk ahead is drawn on the way to the door, at the
 * fraction of the walk already done. The person who entered last is
 * announced on the sign, so the scene and the timeline tell the same event.
 */
export function ArrivalScene({
  times,
  arrived,
  now,
  walk,
  unit,
  place,
  subject,
  label,
}: ArrivalSceneProps) {
  const walking: { index: number; progress: number }[] = [];
  for (let index = arrived; index < times.length; index += 1) {
    const time = times[index] ?? Infinity;
    if (time - walk > now) break;
    walking.push({ index, progress: 1 - (time - now) / walk });
  }
  const last = arrived > 0 ? (times[arrived - 1] ?? 0) : null;
  const doorOpen = last !== null && now - last < walk * 0.35 ? 1 : 0;
  return (
    <Scene width={WIDTH} height={HEIGHT} floor={FLOOR} label={label}>
      <Clock x={56} y={86} minutes={now} caption={`t = ${formatNumber(now, 1)} ${unit}`} />
      <Shop
        x={SHOP_X}
        y={FLOOR}
        sign={`${place}: ${arrived} llegadas`}
        open={doorOpen}
        size={0.95}
      />
      {walking.map(({ index, progress }) => (
        <Person
          key={index}
          x={START_X + (DOOR_X - START_X) * progress}
          y={FLOOR + (LANES[index % LANES.length] ?? 0)}
          tone={0}
          walking={Math.floor(progress * 8) % 2 === 0}
          title={`${subject} ${index + 1}, llega en t = ${formatNumber(times[index] ?? 0, 2)} ${unit}`}
        />
      ))}
      {last !== null && (
        <text
          x={WIDTH / 2}
          y={24}
          textAnchor="middle"
          fontSize={13}
          fontWeight={600}
          fill="var(--color-text)"
        >
          {`${subject} ${arrived} entró en t = ${formatNumber(last, 2)} ${unit}`}
        </text>
      )}
    </Scene>
  );
}
