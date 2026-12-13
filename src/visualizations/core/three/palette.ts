import { useEffect, useState } from 'react';

const SERIES_COUNT = 8;

/**
 * Theme colors resolved to hex strings. WebGL materials cannot read CSS
 * variables, so every 3D scene receives this object and repaints when it
 * changes.
 */
export interface ScenePalette {
  dark: boolean;
  background: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  muted: string;
  grid: string;
  axis: string;
  /** Colorblind-safe data series, in the order of --data-1 to --data-8. */
  series: string[];
  positive: string;
  negative: string;
  neutral: string;
  /** Color of the selected value, point or slice. */
  highlight: string;
}

const FALLBACK = '#888888';

/** Reads the palette from the root element; safe to call in tests without styles. */
export function readScenePalette(element: Element = document.documentElement): ScenePalette {
  const style = getComputedStyle(element);
  const value = (name: string) => style.getPropertyValue(name).trim() || FALLBACK;
  return {
    dark: (element as HTMLElement).dataset?.theme === 'dark',
    background: value('--color-bg'),
    surface: value('--color-surface'),
    surface2: value('--color-surface-2'),
    border: value('--color-border-strong'),
    text: value('--color-text'),
    muted: value('--color-text-muted'),
    grid: value('--data-grid'),
    axis: value('--data-axis'),
    series: Array.from({ length: SERIES_COUNT }, (_, index) => value(`--data-${index + 1}`)),
    positive: value('--data-positive'),
    negative: value('--data-negative'),
    neutral: value('--data-neutral'),
    highlight: value('--data-5'),
  };
}

/** Series color by index, cycling through the eight data colors. */
export function paletteSeries(palette: ScenePalette, index: number): string {
  return palette.series[index % palette.series.length] ?? FALLBACK;
}

/** Palette that follows the theme: data-theme changes trigger a new object. */
export function useScenePalette(): ScenePalette {
  const [palette, setPalette] = useState<ScenePalette>(() => readScenePalette());
  useEffect(() => {
    const refresh = () => setPalette(readScenePalette());
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);
  return palette;
}
