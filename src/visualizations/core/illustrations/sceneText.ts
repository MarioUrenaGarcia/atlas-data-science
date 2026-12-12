/**
 * Font size inside an illustrated scene. Scenes shrink with their container,
 * so on a phone a 12-unit text would be drawn at 6 px; Scene publishes the
 * factor that brings it back to a readable size in --scene-text-scale, and
 * every text multiplies its nominal size by it.
 */
export function sceneFont(units: number, maxUnits?: number): string {
  const scaled = `calc(${units}px * var(--scene-text-scale, 1))`;
  return maxUnits === undefined ? scaled : `min(${scaled}, ${maxUnits}px)`;
}
