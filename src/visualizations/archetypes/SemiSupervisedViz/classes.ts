import { DATA_COLORS } from '../../core/colors.ts';

/** Colors of class 0 and class 1, shared by points, regions and legends. */
export const CLASS_COLORS = [DATA_COLORS.primary, DATA_COLORS.secondary] as const;

/** Legend entries shared by every view. */
export function classLegend(names: readonly [string, string] = ['Clase 0', 'Clase 1']) {
  return [
    {
      label: `${names[0]} (etiqueta dada: círculo grande)`,
      color: CLASS_COLORS[0],
      shape: 'circle' as const,
    },
    {
      label: `${names[1]} (etiqueta dada: círculo grande)`,
      color: CLASS_COLORS[1],
      shape: 'circle' as const,
    },
    { label: 'Sin etiqueta', color: DATA_COLORS.muted, shape: 'circle' as const },
  ];
}
