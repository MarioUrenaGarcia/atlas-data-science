import type { ChartBox } from '../core/svg/chartBox.ts';
import styles from '../core/svg/svg.module.css';
import { FitText } from './FitText.tsx';

// Distance from the bottom of the plot to the first line of the x title, below the tick labels.
const X_TITLE_OFFSET = 30;
// Distance from the left edge of the drawing to the center of the y title.
const Y_TITLE_INSET = 10;

interface AxisTitlesProps {
  box: ChartBox;
  x?: string;
  y?: string;
}

/**
 * Axis titles that wrap or shrink to the size of the plot. The y title sits at
 * the left edge of the drawing, clear of the tick labels however wide they are.
 */
export function AxisTitles({ box, x, y }: AxisTitlesProps) {
  const { inner } = box;
  return (
    <g aria-hidden="true">
      {x && (
        <FitText
          x={inner.left + inner.width / 2}
          y={inner.top + inner.height + X_TITLE_OFFSET}
          text={x}
          maxWidth={inner.width}
          fontSize={12}
          minFontSize={10}
          verticalAlign="top"
          className={styles.axisLabel}
        />
      )}
      {y && (
        <FitText
          x={Y_TITLE_INSET}
          y={inner.top + inner.height / 2}
          text={y}
          maxWidth={inner.height}
          fontSize={12}
          minFontSize={10}
          maxLines={1}
          rotate={-90}
          className={styles.axisLabel}
        />
      )}
    </g>
  );
}
