import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import styles from './ResamplingViz.module.css';

export interface Chip {
  value: number;
  color?: string;
  /** Faded chips are shown but are not part of the current computation. */
  faded?: boolean;
  /** Ring that marks the chip that changes in the current step. */
  ring?: boolean;
  /** Small number written on the corner, such as how many times it was drawn. */
  badge?: string;
}

interface ChipRowsProps {
  chips: readonly Chip[];
  left: number;
  top: number;
  width: number;
  perRow: number;
  digits?: number;
  /** Text written to the left of the first row. */
  title?: string;
}

export const CHIP_HEIGHT = 24;
export const CHIP_GAP = 8;

/** Height taken by ChipRows for a number of chips. */
export function chipRowsHeight(count: number, perRow: number): number {
  return Math.max(1, Math.ceil(count / perRow)) * (CHIP_HEIGHT + CHIP_GAP);
}

/** Observations drawn as labelled tokens, wrapped in rows of `perRow`. */
export function ChipRows({ chips, left, top, width, perRow, digits = 1, title }: ChipRowsProps) {
  const cell = width / perRow;
  const chipWidth = Math.max(18, cell - 4);
  return (
    <g>
      {title && (
        <text
          x={left - 8}
          y={top + CHIP_HEIGHT / 2}
          dy="0.35em"
          textAnchor="end"
          className={styles.chartLabel}
        >
          {title}
        </text>
      )}
      {chips.map((c, i) => {
        const x = left + (i % perRow) * cell + (cell - chipWidth) / 2;
        const y = top + Math.floor(i / perRow) * (CHIP_HEIGHT + CHIP_GAP);
        return (
          <g key={i} opacity={c.faded ? 0.3 : 1}>
            <rect
              x={x}
              y={y}
              width={chipWidth}
              height={CHIP_HEIGHT}
              rx={CHIP_HEIGHT / 2}
              fill={c.color ?? DATA_COLORS.primary}
              fillOpacity={0.3}
              stroke={c.ring ? DATA_COLORS.highlight : (c.color ?? DATA_COLORS.primary)}
              strokeWidth={c.ring ? 3 : 1.5}
            />
            <text
              x={x + chipWidth / 2}
              y={y + CHIP_HEIGHT / 2}
              dy="0.35em"
              textAnchor="middle"
              className={styles.valueLabel}
              fontSize={Math.min(11, chipWidth / 3.4)}
            >
              {formatNumber(c.value, digits)}
            </text>
            {c.badge && (
              <text
                x={x + chipWidth}
                y={y - 2}
                textAnchor="end"
                className={styles.chartLabel}
                fontSize={10}
              >
                {c.badge}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
