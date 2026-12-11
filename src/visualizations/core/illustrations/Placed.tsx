import type { ReactNode } from 'react';
import styles from './illustrations.module.css';
import type { Tone } from './tones.ts';

/** Props shared by every illustrated element. */
export interface IllustrationProps {
  /** Position of the anchor point, the bottom center of the element, in SVG units. */
  x?: number;
  y?: number;
  /** Scale factor; 1 is the nominal size of the element (about 48 units tall). */
  size?: number;
  tone?: Tone;
  /** Accessible name. Elements without one are decorative and hidden from screen readers. */
  title?: string;
  highlighted?: boolean;
  /** Eases position and opacity changes with a CSS transition (skipped with reduced motion). */
  animate?: boolean;
  opacity?: number;
  /** Rotation in degrees around the anchor point. */
  rotate?: number;
  /** Wait before an animated change starts, in milliseconds, to stagger several elements. */
  delay?: number;
}

interface PlacedProps extends IllustrationProps {
  children: ReactNode;
}

/**
 * Positions an illustration with a CSS transform, so moving it between two
 * states is a transition instead of a jump, and gives it an accessible name
 * when it carries meaning on its own.
 */
export function Placed({
  x = 0,
  y = 0,
  size = 1,
  title,
  highlighted = false,
  animate = false,
  opacity = 1,
  rotate = 0,
  delay = 0,
  children,
}: PlacedProps) {
  const classes = [animate ? styles.moving : '', highlighted ? styles.highlighted : '']
    .filter(Boolean)
    .join(' ');
  return (
    <g
      className={classes || undefined}
      style={{
        transform: `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${size})`,
        opacity,
        transitionDelay: animate && delay > 0 ? `${delay}ms` : undefined,
      }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {children}
    </g>
  );
}
