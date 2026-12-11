import type { ReactNode } from 'react';

interface SceneProps {
  width: number;
  height: number;
  /** Description of what the scene shows at this moment, for screen readers. */
  label: string;
  /** y of the floor line, drawn across the whole scene; null for no floor. */
  floor?: number | null;
  children: ReactNode;
}

/**
 * SVG canvas for illustrated scenes: a viewBox that scales with the
 * container, a floor line and an accessible description. The root is a
 * labelled group, so the names of the elements inside stay reachable. It carries
 * data-viz, so the frame downloads it like any chart.
 */
export function Scene({ width, height, label, floor = null, children }: SceneProps) {
  return (
    <svg
      data-viz=""
      viewBox={`0 0 ${width} ${height}`}
      role="group"
      aria-label={label}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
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
  );
}
