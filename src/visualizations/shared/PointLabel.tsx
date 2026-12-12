import { DATA_COLORS } from '../core/colors.ts';
import type { PlacedLabel } from './labelPlacement.ts';
import styles from './PointLabel.module.css';

/** Label of a point at its placed position, with a thin leader line when it had to move away. */
export function PointLabel({
  point,
  label,
  text,
}: {
  point: readonly [number, number];
  label: PlacedLabel | undefined;
  text: string;
}) {
  if (!label) return null;
  return (
    <>
      {label.displaced && (
        <line
          x1={point[0]}
          y1={point[1]}
          x2={label.x}
          y2={label.y - 4}
          stroke={DATA_COLORS.muted}
          strokeWidth={0.8}
        />
      )}
      <text x={label.x} y={label.y} textAnchor={label.anchor} className={styles.label}>
        {text}
      </text>
    </>
  );
}
