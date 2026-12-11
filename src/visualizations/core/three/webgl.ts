let cached: boolean | null = null;

/**
 * True when the browser can create a WebGL 2 context, the only one three.js
 * supports; the answer is cached for the page.
 */
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2');
    cached = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}
