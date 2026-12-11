import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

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

/**
 * Rows are folds and columns are samples: in each row, the cells of the
 * validation fold are highlighted and the rest are training data. The
 * active fold is outlined and its validation error is the highlighted bar.
 */
export function FoldGrid({ label, assignment, folds, active, errors, sampleColors, maxRows = 12, rowLabels, errorsLabel = 'error de validación' }: FoldGridProps) {
  const rows = Math.min(folds, maxRows);
  const first = Math.max(0, Math.min(folds - rows, active - Math.floor(rows / 2)));
  const strip = sampleColors ? 16 : 0;
  const height = rows * ROW_HEIGHT + strip + 44;
  const maxError = Math.max(1e-9, ...(errors ?? [0]));
  return (
    <ChartSvg label={label} aspect={height / 640} minHeight={Math.min(height, 120)} maxHeight={height + 20} margins={{ left: 92, right: errors ? ERROR_WIDTH + 20 : 12, top: 22, bottom: 22 }}>
      {(box) => {
        const n = assignment.length;
        const cell = box.inner.width / n;
        return (
          <g aria-hidden="true">
            {errors && (
              <text x={box.inner.left + box.inner.width + 12} y={box.inner.top - 8} fontSize={11} fill="var(--color-text-muted)">
                {errorsLabel}
              </text>
            )}
            {Array.from({ length: rows }, (_, r) => {
              const fold = first + r;
              const y = box.inner.top + r * ROW_HEIGHT;
              return (
                <g key={fold}>
                  <text x={box.inner.left - 8} y={y + ROW_HEIGHT / 2 + 4} fontSize={11} textAnchor="end" fill="var(--color-text-muted)">
                    {rowLabels?.[fold] ?? `pliegue ${fold + 1}`}
                  </text>
                  {assignment.map((a, i) => (
                    <rect
                      key={i}
                      x={box.inner.left + i * cell + 0.5}
                      y={y + 2}
                      width={Math.max(0.5, cell - 1)}
                      height={ROW_HEIGHT - 4}
                      fill={a === fold ? DATA_COLORS.secondary : DATA_COLORS.primary}
                      fillOpacity={a === fold ? 0.9 : 0.25}
                    />
                  ))}
                  {fold === active && (
                    <rect x={box.inner.left - 2} y={y} width={box.inner.width + 4} height={ROW_HEIGHT} fill="none" stroke={DATA_COLORS.text} strokeWidth={2} rx={3} />
                  )}
                  {errors && (
                    <g>
                      <rect
                        x={box.inner.left + box.inner.width + 12}
                        y={y + 4}
                        width={(ERROR_WIDTH - 40) * ((errors[fold] ?? 0) / maxError)}
                        height={ROW_HEIGHT - 8}
                        fill={fold === active ? DATA_COLORS.secondary : DATA_COLORS.muted}
                      />
                      <text x={box.inner.left + box.inner.width + ERROR_WIDTH - 24} y={y + ROW_HEIGHT / 2 + 4} fontSize={11} fill="var(--color-text)">
                        {formatNumber(errors[fold] ?? 0, 3)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            {sampleColors &&
              sampleColors.map((color, i) => (
                <rect key={`s${i}`} x={box.inner.left + i * cell + 0.5} y={box.inner.top + rows * ROW_HEIGHT + 6} width={Math.max(0.5, cell - 1)} height={10} fill={color} />
              ))}
            <text x={box.inner.left} y={box.inner.top + rows * ROW_HEIGHT + strip + 18} fontSize={11} fill="var(--color-text-muted)">
              {folds > rows ? `muestras; se muestran ${rows} de ${folds} pliegues` : 'muestras'}
            </text>
          </g>
        );
      }}
    </ChartSvg>
  );
}
