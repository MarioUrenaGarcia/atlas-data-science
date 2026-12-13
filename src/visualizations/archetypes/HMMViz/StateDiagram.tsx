import { useId } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Hmm } from '../../../lib/stochastic/hmm.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';

interface StateDiagramProps {
  model: Hmm;
  states: readonly string[];
  symbols: readonly string[];
  /** Hidden state drawn as active, or null. */
  active: number | null;
  /** Symbol just emitted, highlighted in the emission bars, or null. */
  emitted: number | null;
  label: string;
}

const RADIUS = 30;
const BAR_HEIGHT = 46;
const LOOP = 22;

/**
 * Two hidden states with their transition probabilities as arrows and their
 * emission laws as bars under each state. The active state and the symbol it
 * just emitted are highlighted, so the generative mechanism reads at a glance.
 */
export function StateDiagram({
  model,
  states,
  symbols,
  active,
  emitted,
  label,
}: StateDiagramProps) {
  const markerId = `hmm-arrow-${useId().replace(/:/g, '')}`;
  return (
    <ChartSvg
      label={label}
      aspect={0.42}
      minHeight={200}
      maxHeight={220}
      margins={{ top: 8, right: 8, bottom: 8, left: 8 }}
    >
      {(box) => {
        const cy = box.inner.top + LOOP + RADIUS + 18;
        const centers = [
          box.inner.left + box.inner.width * 0.27,
          box.inner.left + box.inner.width * 0.73,
        ];
        const barsTop = cy + RADIUS + 26;
        const barsWidth = Math.min(150, box.inner.width * 0.36);
        return (
          <>
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto"
              >
                <path d="M0,0 L10,5 L0,10 z" fill={DATA_COLORS.muted} />
              </marker>
            </defs>
            {[0, 1].map((i) => {
              const j = 1 - i;
              const from = centers[i] ?? 0;
              const to = centers[j] ?? 0;
              const direction = Math.sign(to - from);
              const offset = i === 0 ? -9 : 9;
              const stay = model.transition[i]?.[i] ?? 0;
              const move = model.transition[i]?.[j] ?? 0;
              return (
                <g key={`arrows-${i}`}>
                  <path
                    d={`M ${from + direction * RADIUS} ${cy + offset} L ${to - direction * (RADIUS + 2)} ${cy + offset}`}
                    stroke={DATA_COLORS.muted}
                    strokeWidth={1.5}
                    fill="none"
                    markerEnd={`url(#${markerId})`}
                  />
                  <text
                    className={svgStyles.tickLabel}
                    x={(from + to) / 2}
                    y={cy + offset + (i === 0 ? -6 : 14)}
                    textAnchor="middle"
                  >
                    {formatNumber(move, 2)}
                  </text>
                  <path
                    d={`M ${from - 12} ${cy - RADIUS + 3} C ${from - 30} ${cy - RADIUS - LOOP - 8}, ${from + 30} ${cy - RADIUS - LOOP - 8}, ${from + 12} ${cy - RADIUS + 3}`}
                    stroke={DATA_COLORS.muted}
                    strokeWidth={1.5}
                    fill="none"
                    markerEnd={`url(#${markerId})`}
                  />
                  <text
                    className={svgStyles.tickLabel}
                    x={from}
                    y={cy - RADIUS - LOOP - 6}
                    textAnchor="middle"
                  >
                    {formatNumber(stay, 2)}
                  </text>
                </g>
              );
            })}
            {states.map((name, i) => {
              const cx = centers[i] ?? 0;
              const isActive = active === i;
              const left = cx - barsWidth / 2;
              const row = model.emission[i] ?? [];
              const slot = barsWidth / Math.max(1, row.length);
              return (
                <g key={name}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={RADIUS}
                    fill={`color-mix(in srgb, ${seriesColor(i)} ${isActive ? 85 : 25}%, var(--color-surface))`}
                    stroke={isActive ? DATA_COLORS.highlight : seriesColor(i)}
                    strokeWidth={isActive ? 3.5 : 1.5}
                  />
                  <text
                    className={svgStyles.label}
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {name}
                  </text>
                  {row.map((p, k) => {
                    const h = BAR_HEIGHT * Math.min(1, p / Math.max(...row, 1e-9));
                    const isEmitted = isActive && emitted === k;
                    return (
                      <g key={k}>
                        <rect
                          x={left + k * slot + 1}
                          y={barsTop + BAR_HEIGHT - h}
                          width={Math.max(1, slot - 2)}
                          height={h}
                          fill={isEmitted ? DATA_COLORS.highlight : seriesColor(i)}
                          opacity={isEmitted ? 1 : 0.7}
                        />
                        <text
                          className={svgStyles.tickLabel}
                          x={left + k * slot + slot / 2}
                          y={barsTop + BAR_HEIGHT + 12}
                          textAnchor="middle"
                        >
                          {symbols[k]}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </>
        );
      }}
    </ChartSvg>
  );
}
