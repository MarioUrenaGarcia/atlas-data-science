/** A background-colored outline behind the text keeps a label legible where it crosses a line. */
export const LABEL_HALO = {
  paintOrder: 'stroke',
  stroke: 'var(--color-bg)',
  strokeWidth: 3,
  strokeLinejoin: 'round',
} as const;
