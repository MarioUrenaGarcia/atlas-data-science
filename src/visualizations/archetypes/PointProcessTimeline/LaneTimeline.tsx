import { scaleLinear } from 'd3-scale';
import type { ReactNode } from 'react';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import type { ChartBox } from '../../core/svg/chartBox.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from '../../core/svg/svg.module.css';

export interface Lane {
  label: string;
  times: readonly number[];
  color: string;
  /** Optional color per arrival, overriding the lane color. */
  colors?: readonly string[];
  /** Optional radius per arrival, for marks whose size encodes a value. */
  radii?: readonly number[];
}

export interface LaneScales {
  x: (t: number) => number;
  /** Baseline of each lane in pixels. */
  laneY: (index: number) => number;
  box: ChartBox;
}

interface LaneTimelineProps {
  lanes: readonly Lane[];
  /** Current model time: arrivals up to t are drawn. */
  t: number;
  domain: [number, number];
  /** Model time that a drop takes to fall onto its lane. */
  fall: number;
  label: string;
  axisLabel?: string;
  laneHeight?: number;
  /** Drawn behind the drops, for intervals and brackets. */
  under?: (scales: LaneScales) => ReactNode;
  /** Drawn over the drops. */
  over?: (scales: LaneScales) => ReactNode;
}

const DROP_RADIUS = 4.5;
const LANDED_RADIUS = 3.5;
const RIPPLE_GROWTH = 12;
const LABEL_OFFSET = 0.62;

/** Teardrop pointing down whose bottom is at (x, y). */
function dropPath(x: number, y: number, r: number): string {
  const top = y - 3.2 * r;
  return `M${x},${y} C${x - 1.6 * r},${y - 0.6 * r} ${x - 1.2 * r},${top + r} ${x},${top} C${x + 1.2 * r},${top + r} ${x + 1.6 * r},${y - 0.6 * r} ${x},${y} Z`;
}

/**
 * One or more horizontal time lines on which arrivals fall like drops: each
 * arrival appears at its time, falls during `fall` units of model time and
 * leaves a mark and a short ripple on its lane.
 */
export function LaneTimeline({
  lanes,
  t,
  domain,
  fall,
  label,
  axisLabel = 'tiempo t',
  laneHeight = 64,
  under,
  over,
}: LaneTimelineProps) {
  const height = lanes.length * laneHeight + 54;
  return (
    <ChartSvg
      label={label}
      aspect={0.1}
      minHeight={height}
      maxHeight={height}
      margins={{ top: 8, right: 16, bottom: 42, left: 16 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain(domain)
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const laneY = (index: number) => box.inner.top + (index + 1) * laneHeight - 8;
        const scales = { x, laneY, box };
        const clip = `lanes-clip-${Math.round(box.inner.width)}-${lanes.length}`;
        return (
          <>
            <defs>
              <clipPath id={clip}>
                <rect
                  x={box.inner.left - 8}
                  y={box.inner.top - 8}
                  width={box.inner.width + 16}
                  height={box.inner.height + 16}
                />
              </clipPath>
            </defs>
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={Math.max(3, Math.min(10, Math.round(box.inner.width / 70)))}
              label={axisLabel}
            />
            <g clipPath={`url(#${clip})`}>
              {under?.(scales)}
              {lanes.map((lane, index) => {
                const y = laneY(index);
                return (
                  <g key={lane.label} aria-hidden="true">
                    <line
                      x1={box.inner.left}
                      x2={box.inner.left + box.inner.width}
                      y1={y}
                      y2={y}
                      stroke={DATA_COLORS.muted}
                      strokeWidth={1.5}
                    />
                    <text
                      x={box.inner.left + 2}
                      y={y - laneHeight * LABEL_OFFSET}
                      className={styles.labelMuted}
                    >
                      {lane.label}
                    </text>
                    {lane.times.map((time, i) => {
                      if (time > t || time < domain[0] - fall * 2 || time > domain[1]) return null;
                      const color = lane.colors?.[i] ?? lane.color;
                      const r = lane.radii?.[i] ?? LANDED_RADIUS;
                      const progress = fall > 0 ? (t - time) / fall : 2;
                      const cx = x(time);
                      if (progress < 1) {
                        const height0 = laneHeight * 0.55;
                        const cy = y - height0 * (1 - progress) * (1 - progress);
                        return (
                          <path
                            key={i}
                            d={dropPath(cx, cy, Math.max(DROP_RADIUS, r))}
                            fill={color}
                            fillOpacity={0.9}
                          />
                        );
                      }
                      const ripple = progress - 1;
                      return (
                        <g key={i}>
                          {ripple < 1 && (
                            <ellipse
                              cx={cx}
                              cy={y}
                              rx={r + RIPPLE_GROWTH * ripple}
                              ry={(r + RIPPLE_GROWTH * ripple) * 0.35}
                              fill="none"
                              stroke={color}
                              strokeOpacity={1 - ripple}
                              strokeWidth={1.5}
                            />
                          )}
                          <line
                            x1={cx}
                            x2={cx}
                            y1={y - 7}
                            y2={y + 7}
                            stroke={color}
                            strokeWidth={1.5}
                          />
                          <circle cx={cx} cy={y} r={r} fill={color} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
              {t >= domain[0] && t <= domain[1] && (
                <line
                  aria-hidden="true"
                  x1={x(t)}
                  x2={x(t)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.text}
                  strokeOpacity={0.35}
                  strokeDasharray="3 3"
                />
              )}
              {over?.(scales)}
            </g>
          </>
        );
      }}
    </ChartSvg>
  );
}
