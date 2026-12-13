import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useResponsiveSize } from '../../core/useResponsiveSize.ts';

interface FoldGridProps {
  label: string;
  /** Fold of each sample, in the order the samples are drawn. */
  assignment: readonly number[];
  folds: number;
  active: number;
  /** Validation error of each fold, drawn as bars to the right; omitted for splits without a model. */
  errors?: readonly number[];
  /** Optional color per sample, for classes or groups, shown as a strip under the grid. */
  sampleColors?: readonly string[];
  /** Rows shown at most; the leave-one-out grid would otherwise have one row per sample. */
  maxRows?: number;
  /** Names of the rows; folds are numbered when omitted. */
  rowLabels?: readonly string[];
  /** Caption of the bars column. */
  errorsLabel?: string;
}

const ROW_HEIGHT = 22;
const ERROR_WIDTH = 120;
/** Below this width the error bars move under the grid and the row labels shrink. */
const COMPACT_WIDTH = 480;
/** Left margin in the compact layout when the rows have their own names, such as nested folds. */
const COMPACT_NAMED_LEFT = 78;
/** Height of each error bar row in the compact layout. */
const COMPACT_BAR_ROW = 16;
/** Narrower cells than this are merged into runs of the same fold, so the pattern stays visible. */
const MIN_CELL = 3;

const SUPERSCRIPT_DIGITS = ['\u2070', '\u00b9', '\u00b2', '\u00b3', '\u2074', '\u2075', '\u2076', '\u2077', '\u2078', '\u2079'];

/** Short label for a fold error: tiny errors as a bound and huge ones in powers of ten, so they fit the column. */
function formatError(value: number): string {
  if (value === 0) return '0';
  if (value < 0.001) return '< 0.001';
  if (value < 10000) return formatNumber(value, 3);
  let exponent = Math.floor(Math.log10(value));
  let mantissa = value / 10 ** exponent;
  // Rounding 9.96 to one decimal gives 10.0; carry it into the exponent.
  if (mantissa.toFixed(1) === '10.0') {
    exponent += 1;
    mantissa = 1;
  }
  const power = String(exponent)
    .split('')
    .map((d) => SUPERSCRIPT_DIGITS[Number(d)] ?? d)
    .join('');
  return `${mantissa.toFixed(1)} \u00d7 10${power}`;
}

/** Consecutive samples that share the same role in a row, drawn as one block when cells are thin. */
function runs(assignment: readonly number[], fold: number): { start: number; length: number; validation: boolean }[] {
  const result: { start: number; length: number; validation: boolean }[] = [];
  assignment.forEach((a, i) => {
    const validation = a === fold;
    const last = result[result.length - 1];
    if (last && last.validation === validation) last.length += 1;
    else result.push({ start: i, length: 1, validation });
  });
  return result;
}

/**
 * Rows are folds and columns are samples: in each row, the cells of the
 * validation fold are highlighted and the rest are training data. The
 * active fold is outlined and its validation error is the highlighted bar.
 * On narrow screens the error bars go under the grid so the grid keeps
 * most of the width.
 */
export function FoldGrid({ label, assignment, folds, active, errors, sampleColors, maxRows = 12, rowLabels, errorsLabel = 'error de validación' }: FoldGridProps) {
  const [ref, size] = useResponsiveSize<HTMLDivElement>();
  const compact = size.width > 0 && size.width < COMPACT_WIDTH;
  const rows = Math.min(folds, maxRows);
  const first = Math.max(0, Math.min(folds - rows, active - Math.floor(rows / 2)));
  const strip = sampleColors ? 16 : 0;
  const footer = compact ? 34 : 22;
  const barsBlock = errors && compact ? rows * COMPACT_BAR_ROW + 24 : 0;
  const height = rows * ROW_HEIGHT + strip + 22 + footer + barsBlock;
  // Bars are scaled to the folds on screen, so one huge hidden error does not flatten the visible ones.
  const maxError = Math.max(1e-9, ...(errors ? errors.slice(first, first + rows) : [0]));
  const margins = compact
    ? { left: rowLabels ? COMPACT_NAMED_LEFT : 44, right: 10, top: 22, bottom: footer + barsBlock }
    : { left: 92, right: errors ? ERROR_WIDTH + 20 : 12, top: 22, bottom: footer };
  const rowName = (fold: number) => rowLabels?.[fold] ?? (compact ? `P${fold + 1}` : `pliegue ${fold + 1}`);
  return (
    <div ref={ref}>
      {/* The height is fixed by the content (rows, strip and bars), not by the width. */}
      <ChartSvg label={label} aspect={1} minHeight={height} maxHeight={height} margins={margins}>
        {(box) => {
          const n = assignment.length;
          const cell = box.inner.width / n;
          const gridBottom = box.inner.top + rows * ROW_HEIGHT;
          const barsTop = gridBottom + strip + footer + 8;
          return (
            <g aria-hidden="true">
              {errors && !compact && (
                <text x={box.inner.left + box.inner.width + 12} y={box.inner.top - 8} fontSize={11} fill="var(--color-text-muted)">
                  {errorsLabel}
                </text>
              )}
              {Array.from({ length: rows }, (_, r) => {
                const fold = first + r;
                const y = box.inner.top + r * ROW_HEIGHT;
                return (
                  <g key={fold}>
                    <text x={box.inner.left - 6} y={y + ROW_HEIGHT / 2 + 4} fontSize={11} textAnchor="end" fill="var(--color-text-muted)">
                      {rowName(fold)}
                    </text>
                    {cell >= MIN_CELL
                      ? assignment.map((a, i) => (
                          <rect
                            key={i}
                            x={box.inner.left + i * cell + 0.5}
                            y={y + 2}
                            width={Math.max(0.5, cell - 1)}
                            height={ROW_HEIGHT - 4}
                            fill={a === fold ? DATA_COLORS.secondary : DATA_COLORS.primary}
                            fillOpacity={a === fold ? 0.9 : 0.25}
                          />
                        ))
                      : runs(assignment, fold).map((run) => (
                          <rect
                            key={run.start}
                            x={box.inner.left + run.start * cell}
                            y={y + 2}
                            width={Math.max(run.validation ? 1.5 : 0.5, run.length * cell)}
                            height={ROW_HEIGHT - 4}
                            fill={run.validation ? DATA_COLORS.secondary : DATA_COLORS.primary}
                            fillOpacity={run.validation ? 0.9 : 0.25}
                          />
                        ))}
                    {fold === active && (
                      <rect x={box.inner.left - 2} y={y} width={box.inner.width + 4} height={ROW_HEIGHT} fill="none" stroke={DATA_COLORS.text} strokeWidth={2} rx={3} />
                    )}
                    {errors && !compact && (
                      <g>
                        <rect
                          x={box.inner.left + box.inner.width + 12}
                          y={y + 4}
                          width={(ERROR_WIDTH - 40) * ((errors[fold] ?? 0) / maxError)}
                          height={ROW_HEIGHT - 8}
                          fill={fold === active ? DATA_COLORS.secondary : DATA_COLORS.muted}
                        />
                        <text x={box.inner.left + box.inner.width + ERROR_WIDTH - 24} y={y + ROW_HEIGHT / 2 + 4} fontSize={11} fill="var(--color-text)">
                          {formatError(errors[fold] ?? 0)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
              {sampleColors &&
                sampleColors.map((color, i) => (
                  <rect key={`s${i}`} x={box.inner.left + i * cell + 0.5} y={gridBottom + 6} width={Math.max(0.5, cell - 1)} height={10} fill={color} />
                ))}
              <text x={box.inner.left} y={gridBottom + strip + 18} fontSize={11} fill="var(--color-text-muted)">
                {compact ? 'muestras' : folds > rows ? `muestras; se muestran ${rows} de ${folds} pliegues` : 'muestras'}
              </text>
              {compact && folds > rows && (
                <text x={box.inner.left} y={gridBottom + strip + 32} fontSize={11} fill="var(--color-text-muted)">
                  {`se muestran ${rows} de ${folds} pliegues`}
                </text>
              )}
              {errors && compact && (
                <g>
                  <text x={box.inner.left} y={barsTop + 4} fontSize={11} fill="var(--color-text-muted)">
                    {errorsLabel}
                  </text>
                  {Array.from({ length: rows }, (_, r) => {
                    const fold = first + r;
                    const y = barsTop + 12 + r * COMPACT_BAR_ROW;
                    const barSpace = box.inner.width - 56;
                    return (
                      <g key={`e${fold}`}>
                        <text x={box.inner.left - 6} y={y + 11} fontSize={10} textAnchor="end" fill="var(--color-text-muted)">
                          {rowName(fold)}
                        </text>
                        <rect
                          x={box.inner.left}
                          y={y + 2}
                          width={Math.max(0, barSpace * ((errors[fold] ?? 0) / maxError))}
                          height={COMPACT_BAR_ROW - 4}
                          fill={fold === active ? DATA_COLORS.secondary : DATA_COLORS.muted}
                        />
                        <text x={box.inner.left + box.inner.width} y={y + 11} fontSize={10} textAnchor="end" fill="var(--color-text)">
                          {formatError(errors[fold] ?? 0)}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}
            </g>
          );
        }}
      </ChartSvg>
    </div>
  );
}
