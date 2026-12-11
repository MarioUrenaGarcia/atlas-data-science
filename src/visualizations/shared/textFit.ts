// Average advance of a sans-serif glyph relative to its font size. A slight
// overestimate keeps fitted labels from touching their neighbors.
const CHAR_WIDTH = 0.58;

export function estimateWidth(text: string, fontSize: number): number {
  return text.length * fontSize * CHAR_WIDTH;
}

/** Greedy word wrap with an estimated glyph width; a single long word stays on its own line. */
export function wrapWords(text: string, maxWidth: number, fontSize: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && estimateWidth(candidate, fontSize) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Chooses the largest font size that fits on one line, then wraps at the smallest size. */
export function fitLines(
  text: string,
  maxWidth: number,
  fontSize: number,
  minFontSize: number,
  maxLines: number,
): { lines: string[]; size: number } {
  for (let size = fontSize; size >= minFontSize; size -= 0.5) {
    if (estimateWidth(text, size) <= maxWidth) return { lines: [text], size };
  }
  const lines = wrapWords(text, maxWidth, minFontSize);
  if (lines.length <= maxLines) return { lines, size: minFontSize };
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1] ?? ''}...`;
  return { lines: kept, size: minFontSize };
}

/**
 * Assigns each centered label to the lowest row where it does not touch the
 * labels already placed there, so labels at nearby positions stack instead of
 * overlapping. Returns the row of every label in its original order.
 */
export function stackLabels(
  centers: readonly number[],
  widths: readonly number[],
  gap = 4,
): number[] {
  const order = centers.map((_, i) => i).sort((a, b) => (centers[a] ?? 0) - (centers[b] ?? 0));
  const rowEnds: number[] = [];
  const rows = new Array<number>(centers.length).fill(0);
  for (const i of order) {
    const start = (centers[i] ?? 0) - (widths[i] ?? 0) / 2;
    let row = rowEnds.findIndex((end) => start >= end + gap);
    if (row === -1) row = rowEnds.length;
    rowEnds[row] = (centers[i] ?? 0) + (widths[i] ?? 0) / 2;
    rows[i] = row;
  }
  return rows;
}

/**
 * Moves vertical label positions apart, keeping their order and mean, until
 * consecutive labels are at least `gap` pixels from each other.
 */
export function separate(positions: readonly number[], gap: number): number[] {
  const order = positions
    .map((_, i) => i)
    .sort((a, b) => (positions[a] ?? 0) - (positions[b] ?? 0));
  const placed = order.map((i) => positions[i] ?? 0);
  for (let pass = 0; pass < placed.length; pass += 1) {
    for (let k = 1; k < placed.length; k += 1) {
      const overlap = gap - ((placed[k] ?? 0) - (placed[k - 1] ?? 0));
      if (overlap > 0) {
        placed[k - 1] = (placed[k - 1] ?? 0) - overlap / 2;
        placed[k] = (placed[k] ?? 0) + overlap / 2;
      }
    }
  }
  const result = new Array<number>(positions.length);
  order.forEach((i, k) => {
    result[i] = placed[k] ?? 0;
  });
  return result;
}
