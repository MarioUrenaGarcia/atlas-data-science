import { useId } from 'react';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import type { Layout } from './layouts.ts';

const NODE_RADIUS = 30;
const ARROW = 12;
const LABEL_SIZE = 12;
const VALUE_SIZE = 13;

export interface DiagramEdge {
  from: string;
  to: string;
  /** Faded edges are drawn thin and light, for example blocked path segments. */
  faded?: boolean;
  /** Emphasized edges are drawn thick in the highlight color. */
  emphasized?: boolean;
  /** Text placed at the middle of the edge, such as a message. */
  label?: string;
}

interface GraphDiagramProps {
  layout: Layout;
  edges: readonly DiagramEdge[];
  directed: boolean;
  label: string;
  names?: Readonly<Record<string, string>>;
  /** Probability shown inside each node as a fill level from the bottom, between 0 and 1. */
  values?: Readonly<Record<string, number | undefined>>;
  /** Text printed under the node name, usually the value with digits. */
  captions?: Readonly<Record<string, string | undefined>>;
  observed?: ReadonlySet<string>;
  emphasized?: ReadonlySet<string>;
  aspect?: number;
}

/**
 * Nodes and edges of a small graphical model. Observed nodes are drawn with a
 * dark ring, emphasized ones in the highlight color, and each node can show a
 * probability as a fill level, like a small gauge.
 */
export function GraphDiagram({
  layout,
  edges,
  directed,
  label,
  names,
  values,
  captions,
  observed,
  emphasized,
  aspect = 0.62,
}: GraphDiagramProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <ChartSvg
      label={label}
      aspect={aspect}
      minHeight={240}
      maxHeight={420}
      margins={{ left: 10, right: 10, top: 10, bottom: 10 }}
    >
      {(box) => {
        const px = (id: string) => box.inner.left + (layout[id]?.[0] ?? 0) * box.inner.width;
        const py = (id: string) => box.inner.top + (layout[id]?.[1] ?? 0) * box.inner.height;
        return (
          <g aria-hidden="true">
            <defs>
              <marker
                id={`gm-arrow-${uid}`}
                viewBox="0 0 10 10"
                refX="10"
                refY="5"
                markerWidth={ARROW}
                markerHeight={ARROW}
                orient="auto-start-reverse"

                markerUnits="userSpaceOnUse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill="var(--color-text-muted)" />
              </marker>
            </defs>
            {edges.map((e, i) => {
              const x1 = px(e.from);
              const y1 = py(e.from);
              const x2 = px(e.to);
              const y2 = py(e.to);
              const length = Math.hypot(x2 - x1, y2 - y1) || 1;
              const ux = (x2 - x1) / length;
              const uy = (y2 - y1) / length;
              return (
                <g key={i}>
                  <line
                    x1={x1 + ux * NODE_RADIUS}
                    y1={y1 + uy * NODE_RADIUS}
                    x2={x2 - ux * (NODE_RADIUS + 2)}
                    y2={y2 - uy * (NODE_RADIUS + 2)}
                    stroke={e.emphasized ? DATA_COLORS.highlight : 'var(--color-text-muted)'}
                    strokeOpacity={e.faded ? 0.25 : 1}
                    strokeWidth={e.emphasized ? 3.5 : 2}
                    markerEnd={directed ? `url(#gm-arrow-${uid})` : undefined}
                  />
                  {e.label && (
                    <text
                      x={(x1 + x2) / 2 - uy * 14}
                      y={(y1 + y2) / 2 + ux * 14 + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fill="var(--color-text)"
                    >
                      {e.label}
                    </text>
                  )}
                </g>
              );
            })}
            {Object.keys(layout).map((id) => {
              const cx = px(id);
              const cy = py(id);
              const value = values?.[id];
              const fillHeight =
                value === undefined ? 0 : 2 * NODE_RADIUS * Math.max(0, Math.min(1, value));
              const ring = emphasized?.has(id)
                ? DATA_COLORS.highlight
                : observed?.has(id)
                  ? 'var(--color-text)'
                  : 'var(--color-border)';
              return (
                <g key={id}>
                  <clipPath id={`gm-clip-${uid}-${id}`}>
                    <circle cx={cx} cy={cy} r={NODE_RADIUS} />
                  </clipPath>
                  <circle cx={cx} cy={cy} r={NODE_RADIUS} fill="var(--color-surface)" />
                  {value !== undefined && (
                    <rect
                      x={cx - NODE_RADIUS}
                      y={cy + NODE_RADIUS - fillHeight}
                      width={2 * NODE_RADIUS}
                      height={fillHeight}
                      fill={DATA_COLORS.primary}
                      fillOpacity={0.45}
                      clipPath={`url(#gm-clip-${uid}-${id})`}
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={NODE_RADIUS}
                    fill="none"
                    stroke={ring}
                    strokeWidth={observed?.has(id) || emphasized?.has(id) ? 3.5 : 1.5}
                  />
                  <text
                    x={cx}
                    y={cy + (captions?.[id] ? -3 : 4)}
                    textAnchor="middle"
                    fontSize={LABEL_SIZE}
                    fill="var(--color-text)"
                  >
                    {names?.[id] ?? id}
                  </text>
                  {captions?.[id] && (
                    <text
                      x={cx}
                      y={cy + 13}
                      textAnchor="middle"
                      fontSize={VALUE_SIZE}
                      fontFamily="var(--font-mono)"
                      fill="var(--color-text)"
                    >
                      {captions[id]}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      }}
    </ChartSvg>
  );
}
