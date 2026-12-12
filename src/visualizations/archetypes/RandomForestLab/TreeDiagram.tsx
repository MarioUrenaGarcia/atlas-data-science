import type { ReactNode } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { TreeNode } from '../../../lib/ml/forest.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CLASS_COLORS } from './shared.ts';

const LEVEL_HEIGHT = 58;
const NODE_HEIGHT = 24;
const LEAF_RADIUS = 11;
const FONT = 11;

interface TreeDiagramProps {
  tree: TreeNode;
  /** Whether a split node is already drawn as a split; otherwise it shows as a node still to divide. */
  expanded: (id: number) => boolean;
  /** Node highlighted as the current step. */
  current?: number;
  names: readonly string[];
  label: string;
}

interface Placed {
  node: TreeNode;
  open: boolean;
  slot: number;
  children: Placed[];
}

/** Leaf slots from left to right; each open split sits above the middle of its children. */
function layoutTree(tree: TreeNode, expanded: (id: number) => boolean) {
  let slots = 0;
  let deepest = 0;
  const place = (node: TreeNode): Placed => {
    deepest = Math.max(deepest, node.depth);
    if (node.kind === 'corte' && expanded(node.id)) {
      const left = place(node.left);
      const right = place(node.right);
      return { node, open: true, slot: (left.slot + right.slot) / 2, children: [left, right] };
    }
    const slot = slots;
    slots += 1;
    return { node, open: false, slot, children: [] };
  };
  const root = place(tree);
  return { root, slots, deepest };
}

/**
 * The tree as it grows: split nodes show their question, nodes that still
 * have to be divided are dashed, and leaves are colored by their majority
 * class with the number of training points that reach them.
 */
export function TreeDiagram({ tree, expanded, current, names, label }: TreeDiagramProps) {
  const { root, slots, deepest } = layoutTree(tree, expanded);
  const height = (deepest + 1) * LEVEL_HEIGHT;

  return (
    <ChartSvg label={label} aspect={0.42} minHeight={Math.max(150, height)} maxHeight={320}>
      {(box) => {
        const slotWidth = box.inner.width / Math.max(1, slots);
        const level = box.inner.height / Math.max(1, deepest + 0.6);
        const px = (slot: number) => box.inner.left + (slot + 0.5) * slotWidth;
        const py = (depth: number) => box.inner.top + 12 + depth * level;
        const edges: ReactNode[] = [];
        const nodes: ReactNode[] = [];
        const draw = (placed: Placed) => {
          const { node } = placed;
          const cx = px(placed.slot);
          const cy = py(node.depth);
          const isCurrent = node.id === current;
          for (const child of placed.children) {
            edges.push(
              <line
                key={`e${child.node.id}`}
                x1={cx}
                y1={cy}
                x2={px(child.slot)}
                y2={py(child.node.depth)}
                stroke={DATA_COLORS.muted}
                strokeWidth={1.2}
              />,
            );
            draw(child);
          }
          if (placed.open && node.kind === 'corte') {
            const text = `${names[node.feature] ?? ''} ≤ ${formatNumber(node.threshold, 2)}`;
            const width = Math.min(slotWidth * 2 - 4, text.length * 6.6 + 12);
            nodes.push(
              <g key={`n${node.id}`}>
                <rect
                  x={cx - width / 2}
                  y={cy - NODE_HEIGHT / 2}
                  width={width}
                  height={NODE_HEIGHT}
                  rx={6}
                  fill="var(--color-surface)"
                  stroke={isCurrent ? DATA_COLORS.highlight : 'var(--color-border-strong)'}
                  strokeWidth={isCurrent ? 3 : 1.2}
                />
                <text x={cx} y={cy + 4} textAnchor="middle" fontSize={FONT} fill={DATA_COLORS.text}>
                  {text}
                </text>
              </g>,
            );
            return;
          }
          const pending = node.kind === 'corte';
          nodes.push(
            <g key={`n${node.id}`}>
              <circle
                cx={cx}
                cy={cy}
                r={LEAF_RADIUS}
                fill={pending ? 'var(--color-surface)' : CLASS_COLORS[node.p1 >= 0.5 ? 1 : 0]}
                fillOpacity={1}
                stroke={isCurrent ? DATA_COLORS.highlight : DATA_COLORS.text}
                strokeWidth={isCurrent ? 3 : 1}
                strokeDasharray={pending ? '3 3' : undefined}
              />
              <text
                x={cx}
                y={cy + LEAF_RADIUS + 13}
                textAnchor="middle"
                fontSize={FONT - 1}
                fill={DATA_COLORS.text}
              >
                {formatNumber(node.weight, 0)}
              </text>
            </g>,
          );
        };
        draw(root);
        return (
          <g aria-hidden="true">
            {edges}
            {nodes}
          </g>
        );
      }}
    </ChartSvg>
  );
}
