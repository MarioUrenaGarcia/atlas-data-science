import type { StationState } from '../../../lib/stochastic/queueNetwork.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import styles from './QueueSimulator.module.css';

interface QueueSceneProps {
  station: StationState;
  servers: number;
  capacity: number;
  clock: number;
  /** Time of the most recent rejected arrival, if any. */
  lastBlocked: number | null;
  /** How long a rejection stays visible, in simulated time. */
  flash: number;
  label: string;
  /** Shows customer numbers inside the circles. */
  showIds?: boolean;
}

const SLOT = 22;
const RADIUS = 8;
const SERVER_HEIGHT = 28;
const SERVER_GAP = 6;
const SERVER_WIDTH = 92;
/** Above this many servers the service area is drawn as a pool of dots. */
const MAX_DRAWN_SERVERS = 6;
const POOL_COLUMNS = 8;
const ENTRY_WIDTH = 64;
const EXIT_WIDTH = 56;

/**
 * Snapshot of one station: customers waiting in line from right to left,
 * servers with the customer in service and a bar with the elapsed fraction
 * of the service, and the waiting room limit when capacity is finite.
 */
export function QueueScene({
  station,
  servers,
  capacity,
  clock,
  lastBlocked,
  flash,
  label,
  showIds = false,
}: QueueSceneProps) {
  const reduced = useReducedMotion();
  const pooled = !Number.isFinite(servers) || servers > MAX_DRAWN_SERVERS;
  const rows = pooled ? 4 : servers;
  const serviceHeight = rows * SERVER_HEIGHT + (rows - 1) * SERVER_GAP;
  const height = Math.max(110, serviceHeight + 48);
  const transition = reduced ? undefined : 'transform 260ms ease-out';
  const blockedVisible = lastBlocked !== null && clock - lastBlocked < flash;

  return (
    <ChartSvg
      label={label}
      aspect={0}
      minHeight={height}
      maxHeight={height}
      margins={{ top: 0, right: 0, bottom: 0, left: 0 }}
    >
      {(box) => {
        const width = box.width;
        const serviceWidth = pooled ? Math.min(200, width * 0.36) : SERVER_WIDTH;
        const serviceX = width - EXIT_WIDTH - serviceWidth;
        const top = (height - serviceHeight) / 2;
        const midY = height / 2;
        const queueRight = serviceX - 18;
        const queueLeft = ENTRY_WIDTH;
        const visibleSlots = Math.max(1, Math.floor((queueRight - queueLeft) / SLOT));
        const waitingRoom = Number.isFinite(capacity)
          ? Math.max(0, capacity - (Number.isFinite(servers) ? servers : capacity))
          : null;
        const shown = station.queue.slice(0, visibleSlots);
        const hidden = station.queue.length - shown.length;
        const slotX = (i: number) => queueRight - RADIUS - i * SLOT;
        const poolDot = (i: number) => {
          const cell = (serviceWidth - 16) / POOL_COLUMNS;
          return {
            x: serviceX + 8 + cell * ((i % POOL_COLUMNS) + 0.5),
            y: top + 12 + Math.floor(i / POOL_COLUMNS) * 16,
          };
        };
        const poolCapacity = POOL_COLUMNS * Math.max(1, Math.floor((serviceHeight - 12) / 16));
        return (
          <>
            <g aria-hidden="true" className={styles.sceneText}>
              <text x={6} y={midY - 14}>
                llegan
              </text>
              <path
                d={`M 6 ${midY} L ${queueLeft - 12} ${midY} M ${queueLeft - 18} ${midY - 5} L ${queueLeft - 12} ${midY} L ${queueLeft - 18} ${midY + 5}`}
                fill="none"
                stroke={DATA_COLORS.muted}
                strokeWidth={1.5}
              />
              <text x={width - EXIT_WIDTH + 12} y={midY - 14}>
                salen
              </text>
              <path
                d={`M ${width - EXIT_WIDTH + 8} ${midY} L ${width - 8} ${midY} M ${width - 14} ${midY - 5} L ${width - 8} ${midY} L ${width - 14} ${midY + 5}`}
                fill="none"
                stroke={DATA_COLORS.muted}
                strokeWidth={1.5}
              />
              <line
                x1={queueLeft - 6}
                x2={queueRight + 4}
                y1={midY + RADIUS + 5}
                y2={midY + RADIUS + 5}
                stroke={DATA_COLORS.grid}
                strokeWidth={2}
              />
              {waitingRoom !== null && waitingRoom <= visibleSlots && (
                <g>
                  {Array.from({ length: waitingRoom }, (_, i) => (
                    <circle
                      key={i}
                      cx={slotX(i)}
                      cy={midY}
                      r={RADIUS + 1}
                      fill="none"
                      stroke={DATA_COLORS.muted}
                      strokeDasharray="2 2"
                    />
                  ))}
                  <line
                    x1={slotX(waitingRoom - 1) - RADIUS - 5}
                    x2={slotX(waitingRoom - 1) - RADIUS - 5}
                    y1={midY - 16}
                    y2={midY + 16}
                    stroke={DATA_COLORS.negative}
                    strokeWidth={2}
                  />
                </g>
              )}
              {hidden > 0 && (
                <text x={queueLeft} y={midY + 34}>
                  {`y ${hidden} más en la fila`}
                </text>
              )}
              {blockedVisible && (
                <text x={6} y={midY + 30} className={styles.blocked}>
                  rechazado
                </text>
              )}
            </g>
            {pooled ? (
              <g aria-hidden="true">
                <rect
                  x={serviceX}
                  y={top}
                  width={serviceWidth}
                  height={serviceHeight}
                  rx={6}
                  className={styles.server}
                />
                <text
                  x={serviceX + serviceWidth / 2}
                  y={top + serviceHeight + 16}
                  textAnchor="middle"
                  className={styles.sceneText}
                >
                  {`en servicio: ${station.inService.length}`}
                </text>
                {station.inService.slice(0, poolCapacity).map((entry, i) => {
                  const p = poolDot(i);
                  return (
                    <circle
                      key={entry.customer}
                      cx={p.x}
                      cy={p.y}
                      r={5}
                      fill={DATA_COLORS.secondary}
                    />
                  );
                })}
              </g>
            ) : (
              <g aria-hidden="true">
                {Array.from({ length: servers }, (_, s) => {
                  const y = top + s * (SERVER_HEIGHT + SERVER_GAP);
                  return (
                    <rect
                      key={s}
                      x={serviceX}
                      y={y}
                      width={serviceWidth}
                      height={SERVER_HEIGHT}
                      rx={5}
                      className={styles.server}
                    />
                  );
                })}
                {station.inService.map((entry) => {
                  const y = top + entry.server * (SERVER_HEIGHT + SERVER_GAP);
                  const total = entry.end - entry.start;
                  const fraction = total > 0 ? Math.min(1, (clock - entry.start) / total) : 1;
                  const barWidth = serviceWidth - 34;
                  return (
                    <g key={entry.customer}>
                      <rect
                        x={serviceX + 26}
                        y={y + SERVER_HEIGHT / 2 - 3}
                        width={barWidth}
                        height={6}
                        rx={3}
                        fill={DATA_COLORS.grid}
                      />
                      <rect
                        x={serviceX + 26}
                        y={y + SERVER_HEIGHT / 2 - 3}
                        width={barWidth * fraction}
                        height={6}
                        rx={3}
                        fill={DATA_COLORS.secondary}
                      />
                    </g>
                  );
                })}
              </g>
            )}
            {/* One keyed list for the line and the servers keeps each customer's
                element, so moving from the line to a server is drawn as a slide. */}
            <g aria-hidden="true">
              {[
                ...(pooled
                  ? []
                  : station.inService.map((entry) => ({
                      id: entry.customer,
                      x: serviceX + 13,
                      y: top + entry.server * (SERVER_HEIGHT + SERVER_GAP) + SERVER_HEIGHT / 2,
                      color: DATA_COLORS.secondary,
                    }))),
                ...shown.map((customer, i) => ({
                  id: customer,
                  x: slotX(i),
                  y: midY,
                  color: DATA_COLORS.primary,
                })),
              ].map((c) => (
                <g key={c.id} style={{ transform: `translate(${c.x}px, ${c.y}px)`, transition }}>
                  <circle r={RADIUS} fill={c.color} />
                  {showIds && (
                    <text dy="0.35em" textAnchor="middle" className={styles.customerId}>
                      {c.id + 1}
                    </text>
                  )}
                </g>
              ))}
            </g>
          </>
        );
      }}
    </ChartSvg>
  );
}
