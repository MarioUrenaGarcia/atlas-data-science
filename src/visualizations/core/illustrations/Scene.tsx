import type { CSSProperties, ReactNode } from 'react';
import { useResponsiveSize } from '../useResponsiveSize.ts';

interface SceneProps {
  width: number;
  height: number;
  /** Description of what the scene shows at this moment, for screen readers. */
  label: string;
  /** y of the floor line, drawn across the whole scene; null for no floor. */
  floor?: number | null;
  children: ReactNode;
}

/** Nominal text size of the illustrations, and the smallest size a reader should see. */
const BASE_TEXT_PX = 11;
const MIN_TEXT_PX = 11;
/** Upper bound of the enlargement, so texts do not cover the drawing on very small screens. */
const MAX_TEXT_SCALE = 2.2;

/**
 * SVG canvas for illustrated scenes: a viewBox that scales with the
 * container, a floor line and an accessible description. The root is a
 * labelled group, so the names of the elements inside stay reachable. When
 * the scene shrinks, it enlarges its texts through --scene-text-scale so
 * numbers stay readable on phones. It carries data-viz, so the frame
 * downloads it like any chart.
 */
export function Scene({ width, height, label, floor = null, children }: SceneProps) {
  const [ref, size] = useResponsiveSize<HTMLDivElement>();
  const shown = size.width > 0 ? size.width / width : 1;
  const textScale = Math.min(MAX_TEXT_SCALE, Math.max(1, MIN_TEXT_PX / (BASE_TEXT_PX * shown)));
  return (
    <div ref={ref}>
      <svg
        data-viz=""
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={label}
        style={
          {
            width: '100%',
            height: 'auto',
            display: 'block',
            overflow: 'visible',
            '--scene-text-scale': textScale,
          } as CSSProperties
        }
      >
        {floor !== null && (
          <line
            x1={0}
            y1={floor}
            x2={width}
            y2={floor}
            stroke="var(--color-border)"
            strokeWidth={2}
          />
        )}
        {children}
      </svg>
    </div>
  );
}
