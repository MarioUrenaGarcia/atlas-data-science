import type { StationState } from '../../../lib/stochastic/queueNetwork.ts';
import { Person, Scene, sceneFont, Server, Shop } from '../../core/illustrations/index.ts';
import { toneColor } from '../../core/illustrations/tones.ts';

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
  /** Shows customer numbers above the people. */
  showIds?: boolean;
}

const WIDTH = 640;
/** Vertical space of one server row, enough for a person and its service bar. */
const ROW = 62;
const PERSON = 0.72;
const SLOT = 28;
const QUEUE_RIGHT = 440;
const QUEUE_LEFT = 70;
const SERVER_X = 560;
const SERVED_X = 512;
/** Above this many servers the service area is drawn as a shop with a counter. */
const MAX_DRAWN_SERVERS = 6;
const MAX_SHOWN_INSIDE = 10;
const BAR_WIDTH = 46;

/**
 * Illustrated snapshot of one station: people waiting in line from right to
 * left, each server with the person it is serving and a bar with the elapsed
 * fraction of that service, and the waiting room limit when capacity is
 * finite. Waiting customers use tone 0 and customers in service tone 1, the
 * same colors as the counts in the charts below.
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
  const pooled = !Number.isFinite(servers) || servers > MAX_DRAWN_SERVERS;
  const rows = pooled ? 2 : servers;
  const height = Math.max(170, rows * ROW + 60);
  const top = (height - rows * ROW) / 2;
  const floor = top + rows * ROW - 14;
  const lineFloor = pooled ? floor : top + ((rows - 1) / 2) * ROW + ROW - 14;
  const visibleSlots = Math.floor((QUEUE_RIGHT - QUEUE_LEFT) / SLOT) + 1;
  const waitingRoom = Number.isFinite(capacity)
    ? Math.max(0, capacity - (Number.isFinite(servers) ? servers : capacity))
    : null;
  const shown = station.queue.slice(0, visibleSlots);
  const hidden = station.queue.length - shown.length;
  const slotX = (i: number) => QUEUE_RIGHT - i * SLOT;
  const blockedVisible = lastBlocked !== null && clock - lastBlocked < flash;
  const text = { fontSize: sceneFont(12), fill: 'var(--color-text-muted)' };

  return (
    <Scene width={WIDTH} height={height} label={label}>
      <g aria-hidden="true">
        <text x={8} y={lineFloor - 52} style={text}>
          llegan
        </text>
        <path
          d={`M 8 ${lineFloor - 40} L ${QUEUE_LEFT - 30} ${lineFloor - 40} M ${QUEUE_LEFT - 36} ${lineFloor - 45} L ${QUEUE_LEFT - 30} ${lineFloor - 40} L ${QUEUE_LEFT - 36} ${lineFloor - 35}`}
          fill="none"
          stroke="var(--color-border-strong)"
          strokeWidth={1.5}
        />
        <line
          x1={QUEUE_LEFT - 20}
          x2={QUEUE_RIGHT + 16}
          y1={lineFloor}
          y2={lineFloor}
          stroke="var(--color-border-strong)"
          strokeWidth={2}
        />
        <text x={WIDTH - 46} y={floor - 52} style={text}>
          salen
        </text>
        {waitingRoom !== null && waitingRoom <= visibleSlots && waitingRoom > 0 && (
          <g>
            {Array.from({ length: waitingRoom }, (_, i) => (
              <rect
                key={i}
                x={slotX(i) - 11}
                y={lineFloor - 38}
                width={22}
                height={38}
                rx={4}
                fill="none"
                stroke="var(--color-border-strong)"
                strokeDasharray="3 3"
              />
            ))}
            <line
              x1={slotX(waitingRoom - 1) - 18}
              x2={slotX(waitingRoom - 1) - 18}
              y1={lineFloor - 48}
              y2={lineFloor + 4}
              stroke="var(--data-negative)"
              strokeWidth={2.5}
            />
          </g>
        )}
        {hidden > 0 && (
          <text x={QUEUE_LEFT - 20} y={lineFloor + 20} style={text}>
            {`y ${hidden} más en la fila`}
          </text>
        )}
        {blockedVisible && (
          <text x={8} y={lineFloor + 20} style={{ ...text, fill: 'var(--data-negative)' }}>
            rechazado
          </text>
        )}
      </g>

      {pooled ? (
        <g>
          <Shop
            x={SERVER_X - 20}
            y={floor}
            size={1.4}
            tone={1}
            open={1}
            sign={`en servicio: ${station.inService.length}`}
          />
          {station.inService.slice(0, MAX_SHOWN_INSIDE).map((entry, i) => (
            <Person
              key={entry.customer}
              x={SERVER_X - 60 + (i % 5) * 20}
              y={floor - (i < 5 ? 0 : 30)}
              size={0.45}
              tone={1}
            />
          ))}
        </g>
      ) : (
        <g>
          {Array.from({ length: servers }, (_, s) => {
            const base = top + s * ROW + ROW - 14;
            const entry = station.inService.find((item) => item.server === s);
            const total = entry ? entry.end - entry.start : 0;
            const fraction = entry && total > 0 ? Math.min(1, (clock - entry.start) / total) : 0;
            return (
              <g key={s}>
                <Server
                  x={SERVER_X}
                  y={base}
                  size={0.8}
                  tone={1}
                  busy={entry ? 3 : 0}
                  title={entry ? `Servidor ${s + 1} ocupado` : `Servidor ${s + 1} libre`}
                />
                <rect
                  x={SERVED_X - BAR_WIDTH / 2}
                  y={base + 4}
                  width={BAR_WIDTH}
                  height={5}
                  rx={2.5}
                  fill="var(--data-grid)"
                />
                <rect
                  x={SERVED_X - BAR_WIDTH / 2}
                  y={base + 4}
                  width={BAR_WIDTH * fraction}
                  height={5}
                  rx={2.5}
                  fill={toneColor(1)}
                />
              </g>
            );
          })}
        </g>
      )}

      {/* One keyed list for the line and the servers keeps each person mounted,
          so moving from the line to a server is drawn as a walk. */}
      <g>
        {[
          ...(pooled
            ? []
            : station.inService.map((entry) => ({
                id: entry.customer,
                x: SERVED_X,
                y: top + entry.server * ROW + ROW - 14,
                tone: 1,
              }))),
          ...shown.map((customer, i) => ({ id: customer, x: slotX(i), y: lineFloor, tone: 0 })),
        ].map((c) => (
          <g key={c.id}>
            <Person
              x={c.x}
              y={c.y}
              size={PERSON}
              tone={c.tone}
              animate
              title={`Cliente ${c.id + 1}`}
            />
            {showIds && (
              <text
                x={c.x}
                y={c.y - 40}
                textAnchor="middle"
                style={{ ...text, fill: 'var(--color-text)' }}
              >
                {c.id + 1}
              </text>
            )}
          </g>
        ))}
      </g>
    </Scene>
  );
}
