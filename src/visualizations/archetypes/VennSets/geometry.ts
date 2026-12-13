export interface Circle {
  cx: number;
  cy: number;
  r: number;
}

export interface VennLayout {
  width: number;
  height: number;
  circles: Circle[];
  /** Rectangle of the universe. */
  frame: { x: number; y: number; width: number; height: number };
}

/**
 * Circles for two or three sets inside the universe rectangle. `chain` lists
 * the sets from the innermost to the outermost when each one is contained in
 * the next: they are drawn one inside the other, so the picture has no region
 * for elements that cannot exist.
 */
export function vennLayout(
  width: number,
  height: number,
  sets: number,
  chain: readonly number[] | null = null,
): VennLayout {
  const pad = 10;
  const frame = { x: pad, y: pad, width: width - 2 * pad, height: height - 2 * pad };
  const cx = width / 2;
  const cy = height / 2;
  if (chain && chain.length === sets && sets >= 2) {
    const outerRadius = Math.min(frame.width * 0.3, frame.height * 0.44);
    // Each inner circle is shifted left so the band between it and the next one
    // stays wide enough on the right to hold that band's elements.
    const rings =
      sets === 2
        ? [
            { cx: cx - outerRadius * 0.25, cy, r: outerRadius * 0.45 },
            { cx: cx + outerRadius * 0.1, cy, r: outerRadius },
          ]
        : [
            { cx: cx - outerRadius * 0.4, cy, r: outerRadius * 0.34 },
            { cx: cx - outerRadius * 0.16, cy, r: outerRadius * 0.66 },
            { cx: cx + outerRadius * 0.12, cy, r: outerRadius },
          ];
    const circles: Circle[] = new Array<Circle>(sets);
    chain.forEach((set, depth) => {
      circles[set] = rings[depth] as Circle;
    });
    return { width, height, frame, circles };
  }
  if (sets === 2) {
    const r = Math.min(frame.width * 0.24, frame.height * 0.4);
    return {
      width,
      height,
      frame,
      circles: [
        { cx: cx - r * 0.62, cy, r },
        { cx: cx + r * 0.62, cy, r },
      ],
    };
  }
  const r = Math.min(frame.width * 0.2, frame.height * 0.3);
  const offset = r * 0.62;
  return {
    width,
    height,
    frame,
    circles: [
      { cx: cx - offset, cy: cy - offset * 0.55, r },
      { cx: cx + offset, cy: cy - offset * 0.55, r },
      { cx, cy: cy + offset * 0.75, r },
    ],
  };
}

export function inside(circle: Circle, x: number, y: number): boolean {
  return (x - circle.cx) ** 2 + (y - circle.cy) ** 2 <= circle.r * circle.r;
}

/** Membership vector of a point: bit i is set when the point lies in circle i. */
export function regionOf(layout: VennLayout, x: number, y: number): number {
  return layout.circles.reduce(
    (mask, circle, index) => (inside(circle, x, y) ? mask | (1 << index) : mask),
    0,
  );
}

/**
 * Assigns a position to every element inside the region given by its
 * membership mask. Candidate points come from a grid; each region spreads its
 * elements over its candidates so they neither overlap nor cross borders.
 */
export function placeElements(
  layout: VennLayout,
  masks: readonly number[],
  spacing: number,
  reserved: readonly { x: number; y: number }[] = [],
): { x: number; y: number }[] {
  const margin = spacing * 0.6;
  const candidates = new Map<number, { x: number; y: number }[]>();
  const { frame } = layout;
  for (let y = frame.y + margin; y <= frame.y + frame.height - margin; y += spacing) {
    for (let x = frame.x + margin; x <= frame.x + frame.width - margin; x += spacing) {
      // Keep points away from circle borders so labels stay readable.
      const nearBorder = layout.circles.some(
        (circle) => Math.abs(Math.hypot(x - circle.cx, y - circle.cy) - circle.r) < spacing * 0.45,
      );
      if (nearBorder) continue;
      // Spots taken by region labels stay free so a label never covers an element.
      if (reserved.some((spot) => Math.hypot(x - spot.x, y - spot.y) < spacing * 0.9)) continue;
      const mask = regionOf(layout, x, y);
      const list = candidates.get(mask) ?? [];
      list.push({ x, y });
      candidates.set(mask, list);
    }
  }
  const byRegion = new Map<number, number[]>();
  masks.forEach((mask, index) => {
    const list = byRegion.get(mask) ?? [];
    list.push(index);
    byRegion.set(mask, list);
  });
  const positions = masks.map(() => ({ x: layout.width / 2, y: layout.height / 2 }));
  for (const [mask, indices] of byRegion) {
    const spots = candidates.get(mask) ?? [];
    if (spots.length === 0) continue;
    // Sort spots by distance to their centroid so few elements cluster centrally.
    const centroid = spots.reduce(
      (sum, spot) => ({ x: sum.x + spot.x / spots.length, y: sum.y + spot.y / spots.length }),
      { x: 0, y: 0 },
    );
    // The outside region surrounds the circles, so its elements go to the corners instead.
    const distance = (spot: { x: number; y: number }) =>
      Math.hypot(spot.x - centroid.x, spot.y - centroid.y);
    const ordered = [...spots].sort((a, b) =>
      mask === 0 ? distance(b) - distance(a) : distance(a) - distance(b),
    );
    indices.forEach((elementIndex, position) => {
      const spot = ordered[position % ordered.length];
      if (spot) positions[elementIndex] = spot;
    });
  }
  return positions;
}

/** Grid step, in pixels, used to locate the center of each region. */
const ANCHOR_STEP = 6;

/**
 * A representative point for each region inside the circles: the sampled
 * point of the region farthest from every circle border, so a label placed
 * there stays inside the region even for thin crescent shapes.
 */
export function regionAnchors(layout: VennLayout): Map<number, { x: number; y: number }> {
  const best = new Map<number, { x: number; y: number; clearance: number }>();
  const { frame } = layout;
  for (let y = frame.y; y <= frame.y + frame.height; y += ANCHOR_STEP) {
    for (let x = frame.x; x <= frame.x + frame.width; x += ANCHOR_STEP) {
      const mask = regionOf(layout, x, y);
      if (mask === 0) continue;
      const clearance = Math.min(
        ...layout.circles.map((circle) =>
          Math.abs(Math.hypot(x - circle.cx, y - circle.cy) - circle.r),
        ),
      );
      const previous = best.get(mask);
      if (!previous || clearance > previous.clearance) best.set(mask, { x, y, clearance });
    }
  }
  return new Map([...best].map(([mask, point]) => [mask, { x: point.x, y: point.y }]));
}

/**
 * The sets ordered from the innermost to the outermost when every set is
 * strictly contained in the next one, according to the members' masks, or
 * null when the sets do not form such a chain. Every set must have elements,
 * otherwise its circle could be drawn anywhere.
 */
export function containmentChain(masks: readonly number[], sets: number): number[] | null {
  if (sets < 2) return null;
  const sizes = Array.from(
    { length: sets },
    (_, set) => masks.filter((mask) => mask & (1 << set)).length,
  );
  if (sizes.some((size) => size === 0)) return null;
  const ranked = sizes.map((size, set) => ({ set, size })).sort((a, b) => a.size - b.size);
  const nestedPairs = ranked.slice(1).every((outer, index) => {
    const inner = ranked[index];
    if (!inner || inner.size === outer.size) return false;
    return masks.every((mask) => !(mask & (1 << inner.set)) || Boolean(mask & (1 << outer.set)));
  });
  return nestedPairs ? ranked.map(({ set }) => set) : null;
}
