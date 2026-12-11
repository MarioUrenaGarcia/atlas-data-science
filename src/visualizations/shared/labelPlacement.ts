/** Approximate width of one character of the 11 px chart labels, used to estimate label boxes. */
const CHAR_WIDTH = 6.2;
const LABEL_HEIGHT = 12;
const GAP = 4;

export interface PlacedLabel {
  /** Anchor point of the text (left end of the baseline when anchor is "start"). */
  x: number;
  y: number;
  anchor: 'start' | 'end' | 'middle';
  /** True when the label had to move away from its point and needs a leader line. */
  displaced: boolean;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function overlap(a: Box, b: Box): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Greedy placement of point labels: each label tries positions around its
 * point (right, left, above, below, then farther away) and keeps the first
 * one that overlaps neither earlier labels nor other points and stays inside
 * the plot; if none is free, the least overlapping one is used.
 */
export function placeLabels(
  points: readonly (readonly [number, number])[],
  texts: readonly string[],
  bounds: { left: number; right: number; top: number; bottom: number },
  pointRadius = 5,
): PlacedLabel[] {
  const placed: Box[] = [];
  const pointBoxes: Box[] = points.map(([px, py]) => ({
    left: px - pointRadius,
    right: px + pointRadius,
    top: py - pointRadius,
    bottom: py + pointRadius,
  }));
  return points.map(([px, py], i) => {
    const width = (texts[i] ?? '').length * CHAR_WIDTH;
    const candidates: PlacedLabel[] = [];
    for (const d of [
      GAP + pointRadius,
      2 * (GAP + pointRadius) + LABEL_HEIGHT,
      3.5 * (GAP + pointRadius) + LABEL_HEIGHT,
    ]) {
      candidates.push(
        { x: px + d, y: py + LABEL_HEIGHT / 3, anchor: 'start', displaced: d > GAP + pointRadius },
        { x: px - d, y: py + LABEL_HEIGHT / 3, anchor: 'end', displaced: d > GAP + pointRadius },
        { x: px, y: py - d, anchor: 'middle', displaced: d > GAP + pointRadius },
        {
          x: px,
          y: py + d + LABEL_HEIGHT * 0.7,
          anchor: 'middle',
          displaced: d > GAP + pointRadius,
        },
        { x: px + d, y: py - d, anchor: 'start', displaced: true },
        { x: px - d, y: py - d, anchor: 'end', displaced: true },
        { x: px + d, y: py + d + LABEL_HEIGHT * 0.7, anchor: 'start', displaced: true },
        { x: px - d, y: py + d + LABEL_HEIGHT * 0.7, anchor: 'end', displaced: true },
      );
    }
    const boxOf = (c: PlacedLabel): Box => {
      const left = c.anchor === 'start' ? c.x : c.anchor === 'end' ? c.x - width : c.x - width / 2;
      return {
        left,
        right: left + width,
        top: c.y - LABEL_HEIGHT * 0.8,
        bottom: c.y + LABEL_HEIGHT * 0.2,
      };
    };
    let best = candidates[0] as PlacedLabel;
    let bestCost = Infinity;
    for (const c of candidates) {
      const box = boxOf(c);
      const outside =
        Math.max(0, bounds.left - box.left) +
        Math.max(0, box.right - bounds.right) +
        Math.max(0, bounds.top - box.top) +
        Math.max(0, box.bottom - bounds.bottom);
      let cost = outside * 50;
      for (const other of placed) cost += overlap(box, other) * 10;
      pointBoxes.forEach((pb, j) => {
        if (j !== i) cost += overlap(box, pb) * 5;
      });
      if (cost < bestCost) {
        bestCost = cost;
        best = c;
      }
      if (cost === 0) break;
    }
    placed.push(boxOf(best));
    return best;
  });
}
