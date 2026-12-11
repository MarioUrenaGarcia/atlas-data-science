import { useMemo, type ReactNode } from 'react';
import type { BarsSpec } from './builders/bars.ts';
import { formatAxisValue } from './builders/format.ts';
import type { CameraView } from './runtime.ts';
import styles from './three.module.css';
import { ThreeStage } from './ThreeStage.tsx';
import { DEFAULT_VIEW } from './views.ts';

const loadBars = () => import('./builders/bars.ts').then((module) => module.barsBuilder);

export interface Bars3DProps extends BarsSpec {
  label: string;
  view?: CameraView;
  aspect?: number;
  onSelect?: (cell: { row: number; column: number }) => void;
  overlay?: ReactNode;
  note?: string | null;
}

/**
 * Bars in real 3D: a PMF as one row, a joint table as a grid with the values
 * of X along the front and the values of Y going back. Without WebGL the
 * same numbers appear as a table with the highlighted cells marked.
 */
export function Bars3D({
  label,
  view = DEFAULT_VIEW,
  aspect,
  onSelect,
  overlay,
  note = null,
  ...spec
}: Bars3DProps) {
  const {
    columns,
    rows,
    values,
    xName,
    yName,
    z,
    colorBy,
    highlight,
    valueLabels,
    format,
    describe,
    selectable,
  } = spec;
  // A new inline handler on every render must not rebuild the scene; only its presence matters.
  const hasHandler = Boolean(onSelect);
  const props = useMemo<BarsSpec>(
    () => ({
      columns,
      rows,
      values,
      xName,
      yName,
      z,
      colorBy,
      highlight,
      valueLabels,
      format,
      describe,
      selectable: selectable ?? hasHandler,
    }),
    [
      columns,
      rows,
      values,
      xName,
      yName,
      z,
      colorBy,
      highlight,
      valueLabels,
      format,
      describe,
      selectable,
      hasHandler,
    ],
  );
  const show = format ?? formatAxisValue;
  const marked = new Set((highlight ?? []).map(([r, c]) => `${r}:${c}`));
  return (
    <ThreeStage
      load={loadBars}
      props={props}
      view={view}
      label={label}
      aspect={aspect}
      overlay={overlay}
      note={note}
      onSelect={
        onSelect ? (value) => onSelect(value as { row: number; column: number }) : undefined
      }
      fallback={
        <div className={styles.fallbackTable} role="region" aria-label={label} tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  {yName} / {xName}
                </th>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={row}>
                  <th scope="row">{row}</th>
                  {columns.map((column, c) => (
                    <td
                      key={column}
                      className={marked.has(`${r}:${c}`) ? styles.marked : undefined}
                    >
                      {show(values[r]?.[c] ?? 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      }
    />
  );
}
