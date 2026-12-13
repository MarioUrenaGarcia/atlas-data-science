const FONT_FAMILY = "Inter, system-ui, 'Segoe UI', Roboto, sans-serif";
/** Average glyph width of Inter as a fraction of the font size, used when no canvas exists. */
const AVERAGE_GLYPH = 0.58;

let context: CanvasRenderingContext2D | null | undefined;

function canvasContext(): CanvasRenderingContext2D | null {
  if (context !== undefined) return context;
  try {
    context =
      typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  } catch {
    context = null;
  }
  return context;
}

/**
 * Width in pixels of a text drawn with the chart fonts. Charts lay out their
 * labels before they are in the document, so the width comes from a canvas
 * measurement instead of the SVG element itself.
 */
export function textWidth(text: string, fontSize: number, fontWeight = 400): number {
  const ctx = canvasContext();
  if (!ctx) return text.length * fontSize * AVERAGE_GLYPH;
  ctx.font = `${fontWeight} ${fontSize}px ${FONT_FAMILY}`;
  return ctx.measureText(text).width;
}

/**
 * Splits a text into at most maxLines lines no wider than width. Words never
 * break; when the text still does not fit, the last line ends in an ellipsis
 * and truncated is true so the caller can expose the full text.
 */
export function wrapText(
  text: string,
  width: number,
  fontSize: number,
  fontWeight = 400,
  maxLines = 2,
): { lines: string[]; truncated: boolean } {
  const words = text.split(/\s+/).filter(Boolean);
  const fits = (line: string) => textWidth(line, fontSize, fontWeight) <= width;
  const lines: string[] = [];
  let current = '';
  let index = 0;
  while (index < words.length && lines.length < maxLines - 1) {
    const word = words[index] ?? '';
    const candidate = current ? `${current} ${word}` : word;
    if (!current || fits(candidate)) {
      current = candidate;
      index += 1;
    } else {
      lines.push(current);
      current = '';
    }
  }
  const rest = [current, ...words.slice(index)].filter(Boolean).join(' ');
  if (fits(rest)) {
    lines.push(rest);
    return { lines, truncated: false };
  }
  let cut = rest;
  while (cut.length > 1 && textWidth(`${cut}...`, fontSize, fontWeight) > width) {
    cut = cut.slice(0, -1);
  }
  lines.push(`${cut.trimEnd()}...`);
  return { lines, truncated: true };
}
