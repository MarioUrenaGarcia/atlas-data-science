import { useId } from 'react';
import type { Matrix } from '../../../lib/linalg/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from '../../core/svg/svg.module.css';
import { useTransitionProgress } from '../../core/useTransitionProgress.ts';

interface Point {
  x: number;
  y: number;
}

export interface EdgeStyle {
  color?: string;
  /** Stroke width; by default it grows with the probability. */
  width?: number;
  opacity?: number;
  dashed?: boolean;
  /** Text at the middle of the edge; by default the probability. */
  label?: string;
}

export interface Token {
  current: number;
  previous: number | null;
  /** Changes on every move so the token travels again. */
  stepCount: number;
  color?: string;
}

interface ChainDiagramProps {
  states: readonly string[];
  transition: Matrix;
  label: string;
  layout?: 'circle' | 'line';
  /** Ring color of each node; by default the series color of the state. */
  nodeColor?: (index: number) => string;
  /** Filled nodes are drawn with a tinted background. */
  nodeFilled?: (index: number) => boolean;
  /** Absorbing states and other special nodes get a second ring. */
  doubleRing?: (index: number) => boolean;
  /** Short text drawn next to the node, such as its class or a probability. */
  nodeNote?: (index: number) => string | undefined;
  /** Style of an edge, or null to hide it. */
  edgeStyle?: (from: number, to: number, probability: number) => EdgeStyle | null;
  showProbabilities?: boolean;
  tokens?: readonly Token[];
  tokenDuration?: number;
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
}

const MIN_PROBABILITY = 0.005;
const MAX_NODE_RADIUS = 24;
const MIN_NODE_RADIUS = 13;
const LOOP_RADIUS = 12;
const BEND = 26;

function control(from: Point, to: Point, bend: number): Point {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: mx + (-dy / length) * bend, y: my + (dx / length) * bend };
}

function onQuadratic(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

/**
 * State diagram of a finite chain: one node per state, one arrow per
 * positive transition with its probability, self-loops outside the node and
 * optional tokens that travel along the last transition. Callers color
 * nodes and edges to show classes, flows or highlighted paths.
 */
export function ChainDiagram({
  states,
  transition,
  label,
  layout = 'circle',
  nodeColor = seriesColor,
  nodeFilled,
  doubleRing,
  nodeNote,
  edgeStyle,
  showProbabilities = states.length <= 6,
  tokens = [],
  tokenDuration = 400,
  aspect = 0.62,
  minHeight = 240,
  maxHeight = 420,
}: ChainDiagramProps) {
  const markerId = `chain-head-${useId().replace(/:/g, '')}`;
  const stepKey = tokens.map((token) => token.stepCount).join('-');
  const progress = useTransitionProgress(stepKey, tokenDuration);
  const size = states.length;
  const isLine = layout === 'line';
  return (
    <ChartSvg
      label={label}
      aspect={isLine ? Math.min(aspect, 0.42) : aspect}
      minHeight={isLine ? 170 : minHeight}
      maxHeight={maxHeight}
      margins={{ top: 8, right: 8, bottom: 8, left: 8 }}
    >
      {(box) => {
        const cx = box.inner.left + box.inner.width / 2;
        const cy = box.inner.top + box.inner.height / 2;
        let nodeRadius: number;
        let positions: Point[];
        if (isLine) {
          const gap = box.inner.width / size;
          nodeRadius = Math.max(MIN_NODE_RADIUS, Math.min(MAX_NODE_RADIUS, gap * 0.28));
          positions = states.map((_, i) => ({ x: box.inner.left + gap * (i + 0.5), y: cy + 6 }));
        } else {
          const room = Math.min(box.inner.width, box.inner.height) / 2;
          nodeRadius = Math.max(
            MIN_NODE_RADIUS,
            Math.min(MAX_NODE_RADIUS, (Math.PI * room) / (size * 2.6)),
          );
          const radius = Math.max(40, room - nodeRadius - LOOP_RADIUS * 2 - 8);
          const rx = Math.max(
            radius,
            Math.min(box.inner.width / 2 - nodeRadius - LOOP_RADIUS * 2 - 8, radius * 1.45),
          );
          positions = states.map((_, i) => {
            const angle = -Math.PI / 2 + (2 * Math.PI * i) / size;
            return { x: cx + rx * Math.cos(angle), y: cy + radius * Math.sin(angle) };
          });
        }
        const outward = (i: number) => {
          const p = positions[i] ?? { x: cx, y: cy };
          if (isLine) return -Math.PI / 2;
          return Math.atan2(p.y - cy, p.x - cx);
        };
        const loopCenter = (i: number) => {
          const p = positions[i] ?? { x: cx, y: cy };
          const angle = outward(i);
          return {
            x: p.x + Math.cos(angle) * (nodeRadius + LOOP_RADIUS - 2),
            y: p.y + Math.sin(angle) * (nodeRadius + LOOP_RADIUS - 2),
          };
        };
        const bendFor = (i: number, j: number) => {
          if (!isLine) return BEND;
          const distance = Math.abs(i - j);
          return distance === 1 ? 14 : 18 + 16 * distance;
        };
        const tokenPosition = (token: Token): Point => {
          const target = positions[token.current] ?? { x: cx, y: cy };
          if (token.previous === null || progress >= 1) return target;
          const origin = positions[token.previous];
          if (!origin) return target;
          if (token.previous === token.current) {
            const center = loopCenter(token.current);
            const angle = outward(token.current);
            const theta = progress * 2 * Math.PI;
            return {
              x: center.x - Math.cos(angle + theta) * LOOP_RADIUS,
              y: center.y - Math.sin(angle + theta) * LOOP_RADIUS,
            };
          }
          const c = control(origin, target, bendFor(token.previous, token.current));
          return onQuadratic(origin, c, target, progress);
        };
        const fontFor = (text: string) =>
          Math.max(8.5, Math.min(12, (2 * nodeRadius * 0.92) / Math.max(1, text.length * 0.6)));
        return (
          <>
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
              </marker>
            </defs>
            {transition.map((row, i) =>
              row.map((probability, j) => {
                if (probability < MIN_PROBABILITY) return null;
                const style = edgeStyle ? edgeStyle(i, j, probability) : {};
                if (style === null) return null;
                const from = positions[i];
                const to = positions[j];
                if (!from || !to) return null;
                const color = style.color ?? DATA_COLORS.muted;
                const width = style.width ?? 1 + probability * 3.5;
                const opacity = style.opacity ?? 0.6;
                const text =
                  style.label ?? (showProbabilities ? probability.toFixed(2) : undefined);
                if (i === j) {
                  const center = loopCenter(i);
                  const angle = outward(i);
                  return (
                    <g key={`${i}-${j}`} aria-hidden="true">
                      <circle
                        cx={center.x}
                        cy={center.y}
                        r={LOOP_RADIUS}
                        fill="none"
                        stroke={color}
                        strokeWidth={width}
                        strokeOpacity={opacity}
                        strokeDasharray={style.dashed ? '4 3' : undefined}
                      />
                      {text && (
                        <text
                          x={center.x + Math.cos(angle) * (LOOP_RADIUS + 10)}
                          y={center.y + Math.sin(angle) * (LOOP_RADIUS + 10)}
                          textAnchor="middle"
                          dy="0.32em"
                          className={styles.labelMuted}
                        >
                          {text}
                        </text>
                      )}
                    </g>
                  );
                }
                const c = control(from, to, bendFor(i, j));
                const distance = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y));
                const start = onQuadratic(from, c, to, nodeRadius / distance);
                const end = onQuadratic(from, c, to, 1 - (nodeRadius + 1) / distance);
                const middle = onQuadratic(from, c, to, 0.5);
                return (
                  <g key={`${i}-${j}`} aria-hidden="true">
                    <path
                      d={`M${start.x},${start.y} Q${c.x},${c.y} ${end.x},${end.y}`}
                      fill="none"
                      stroke={color}
                      strokeWidth={width}
                      strokeOpacity={opacity}
                      strokeDasharray={style.dashed ? '5 4' : undefined}
                      markerEnd={`url(#${markerId})`}
                    />
                    {text && (
                      <text
                        x={middle.x}
                        y={middle.y}
                        textAnchor="middle"
                        dy="0.32em"
                        className={styles.labelMuted}
                        paintOrder="stroke"
                        stroke="var(--color-surface)"
                        strokeWidth={3}
                      >
                        {text}
                      </text>
                    )}
                  </g>
                );
              }),
            )}
            {positions.map((position, index) => {
              const color = nodeColor(index);
              const filled = nodeFilled?.(index) ?? false;
              const note = nodeNote?.(index);
              const name = states[index] ?? '';
              const noteBelow = isLine || position.y >= cy - 1;
              return (
                <g key={`${name}-${index}`} aria-hidden="true">
                  {doubleRing?.(index) && (
                    <circle
                      cx={position.x}
                      cy={position.y}
                      r={nodeRadius + 4}
                      fill="none"
                      stroke={color}
                      strokeWidth={1.5}
                    />
                  )}
                  <circle
                    cx={position.x}
                    cy={position.y}
                    r={nodeRadius}
                    fill={filled ? color : 'var(--color-surface)'}
                    fillOpacity={filled ? 0.25 : 1}
                    stroke={color}
                    strokeWidth={filled ? 3.5 : 2}
                  />
                  <text
                    x={position.x}
                    y={position.y}
                    textAnchor="middle"
                    dy="0.34em"
                    className={styles.label}
                    style={{ fontSize: `${fontFor(name)}px` }}
                  >
                    {name}
                  </text>
                  {note && (
                    <text
                      x={position.x}
                      y={position.y + (noteBelow ? nodeRadius + 14 : -nodeRadius - 8)}
                      textAnchor="middle"
                      className={styles.labelMuted}
                      paintOrder="stroke"
                      stroke="var(--color-surface)"
                      strokeWidth={3}
                    >
                      {note}
                    </text>
                  )}
                </g>
              );
            })}
            {progress < 1 &&
              tokens.map((token, index) =>
                token.previous === null ? null : (
                  <circle
                    key={index}
                    cx={tokenPosition(token).x + index * 4}
                    cy={tokenPosition(token).y}
                    r={7}
                    fill={token.color ?? DATA_COLORS.text}
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ),
              )}
            {progress >= 1 &&
              tokens.map((token, index) => {
                const p = positions[token.current];
                if (!p) return null;
                return (
                  <circle
                    key={`rest-${index}`}
                    cx={p.x + (tokens.length > 1 ? (index - 0.5) * 10 : 0)}
                    cy={p.y - nodeRadius + 2}
                    r={5}
                    fill={token.color ?? DATA_COLORS.text}
                    stroke="var(--color-surface)"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                );
              })}
          </>
        );
      }}
    </ChartSvg>
  );
}
