import { formatNumber } from '../../../lib/format/number.ts';
import type { SpreadMeasure } from '../../../lib/stats/dispersion.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { spreadCenter } from './spreadFormulas.ts';
import styles from './DataStrip.module.css';

const GAP = 14;
const TOP = 30;
const BOTTOM = 34;
const MAX_SIDE_PX = 150;
const SQUARE_OPACITY = 0.22;
const AVERAGE_OPACITY = 0.3;

interface SquaresStripProps {
  values: readonly number[];
  measure: SpreadMeasure;
  revealed: number;
  unit: string;
  decimals: number;
  label: string;
}

/** Denominator of the average square, or null when the measure is not built from squares. */
function denominator(measure: SpreadMeasure, n: number): number | null {
  if (measure === 'varianza' || measure === 'desviacion') return n - 1;
  if (measure === 'varianza-n') return n;
  return null;
}

/**
 * The squared deviations as real squares side by side, all at one scale, so
 * their areas can be compared directly. When every deviation is drawn, a last
 * square has the average area: its side is the standard deviation.
 */
export function SquaresStrip(props: SquaresStripProps) {
  const { values, measure, revealed, unit, decimals } = props;
  const n = values.length;
  const center = spreadCenter(measure, values);
  const deviations = values.map((value) => value - center);
  const sumSquares = deviations.reduce((sum, d) => sum + d * d, 0);
  const divisor = denominator(measure, n);
  const done = revealed >= n;
  const average = divisor && divisor > 0 ? sumSquares / divisor : null;
  const sides = [...deviations.map((d) => Math.abs(d)), average === null ? 0 : Math.sqrt(average)];
  const maxSide = Math.max(1e-9, ...sides);
  const totalSide = sides.reduce((sum, side) => sum + side, 0);
  const height = TOP + MAX_SIDE_PX + BOTTOM;
  const unitSquared = unit ? ` ${unit}²` : '';
  return (
    <ChartSvg
      label={props.label}
      aspect={height / 640}
      minHeight={height}
      maxHeight={height}
      margins={{ top: TOP, right: 16, bottom: BOTTOM, left: 16 }}
    >
      {(box) => {
        const gaps = GAP * sides.length;
        const scale = Math.min(MAX_SIDE_PX / maxSide, (box.inner.width - gaps) / totalSide);
        const baseline = box.inner.top + MAX_SIDE_PX;
        let left = box.inner.left;
        const items = deviations.map((deviation, i) => {
          const side = Math.abs(deviation) * scale;
          const x = left;
          left += side + GAP;
          if (i >= revealed) return null;
          const color = deviation >= 0 ? DATA_COLORS.positive : DATA_COLORS.negative;
          return (
            <g key={i}>
              <rect
                x={x}
                y={baseline - side}
                width={side}
                height={side}
                fill={color}
                fillOpacity={SQUARE_OPACITY}
                stroke={color}
              />
              <text
                x={x + side / 2}
                y={baseline + 16}
                textAnchor="middle"
                className={styles.pointLabel}
              >
                {formatNumber(deviation * deviation, decimals + 1)}
              </text>
            </g>
          );
        });
        const averageSide = average === null ? 0 : Math.sqrt(average) * scale;
        return (
          <g aria-hidden="true">
            <text x={box.inner.left} y={box.inner.top - 12} className={styles.chartLabel}>
              {`Cuadrado de cada desviación: lado |xᵢ - x̄|, área (xᵢ - x̄)²${unitSquared ? ` en${unitSquared}` : ''}`}
            </text>
            <line
              x1={box.inner.left}
              x2={box.inner.left + box.inner.width}
              y1={baseline}
              y2={baseline}
              stroke={DATA_COLORS.grid}
            />
            {items}
            {done && average !== null && divisor !== null && (
              <g>
                <rect
                  x={left}
                  y={baseline - averageSide}
                  width={averageSide}
                  height={averageSide}
                  fill={DATA_COLORS.highlight}
                  fillOpacity={AVERAGE_OPACITY}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2}
                />
                <text
                  x={left + averageSide / 2}
                  y={baseline + 16}
                  textAnchor="middle"
                  className={styles.markerLabel}
                  fill={DATA_COLORS.text}
                >
                  {`${formatNumber(sumSquares, decimals + 1)} / ${divisor} = ${formatNumber(average, decimals + 2)}`}
                </text>
                <text
                  x={left + averageSide / 2}
                  y={baseline + 30}
                  textAnchor="middle"
                  className={styles.pointLabel}
                >
                  {`lado ${formatNumber(Math.sqrt(average), decimals + 2)}${unit ? ` ${unit}` : ''}`}
                </text>
              </g>
            )}
          </g>
        );
      }}
    </ChartSvg>
  );
}
