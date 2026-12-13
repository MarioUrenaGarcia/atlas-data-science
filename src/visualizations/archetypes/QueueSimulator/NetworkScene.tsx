import { useId } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { StationState } from '../../../lib/stochastic/queueNetwork.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from './QueueSimulator.module.css';

interface NetworkSceneProps {
  stations: readonly StationState[];
  names: readonly string[];
  servers: readonly number[];
  routing: readonly (readonly number[])[];
  label: string;
}

const HEIGHT = 230;
const BOX_HEIGHT = 74;
const LEFT = 64;
const RIGHT = 16;
const GAP = 34;
const DOT = 5;
const MAX_DOTS = 8;

/**
 * Stations of an open network as boxes with their busy servers and waiting
 * customers; arrows carry the routing probabilities, arcs above are returns
 * to an earlier station and arrows below are departures from the network.
 */
export function NetworkScene({ stations, names, servers, routing, label }: NetworkSceneProps) {
  const marker = `flecha-${useId().replace(/:/g, '')}`;
  return (
    <ChartSvg
      label={label}
      aspect={0}
      minHeight={HEIGHT}
      maxHeight={HEIGHT}
      margins={{ top: 0, right: 0, bottom: 0, left: 0 }}
    >
      {(box) => {
        const k = stations.length;
        const boxWidth = Math.min(170, (box.width - LEFT - RIGHT - GAP * (k - 1)) / k);
        const top = 70;
        const midY = top + BOX_HEIGHT / 2;
        const x0 = (i: number) => LEFT + i * (boxWidth + GAP);
        const center = (i: number) => x0(i) + boxWidth / 2;
        const p = (v: number) => formatNumber(v, 2);
        return (
          <>
            <defs>
              <marker
                id={marker}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={DATA_COLORS.muted} />
              </marker>
            </defs>
            <g aria-hidden="true" className={styles.sceneText}>
              <text x={4} y={midY - 10}>
                llegan
              </text>
              <line
                x1={4}
                x2={x0(0) - 3}
                y1={midY}
                y2={midY}
                stroke={DATA_COLORS.muted}
                strokeWidth={1.5}
                markerEnd={`url(#${marker})`}
              />
              {routing.map((row, i) => {
                const exit = 1 - row.reduce((s, v) => s + v, 0);
                return (
                  <g key={`r${i}`}>
                    {row.map((prob, j) => {
                      if (prob <= 0) return null;
                      if (j === i + 1) {
                        return (
                          <g key={j}>
                            <line
                              x1={x0(i) + boxWidth + 2}
                              x2={x0(j) - 3}
                              y1={midY}
                              y2={midY}
                              stroke={DATA_COLORS.muted}
                              strokeWidth={1.5}
                              markerEnd={`url(#${marker})`}
                            />
                            {prob < 1 && (
                              <text x={x0(i) + boxWidth + GAP / 2} y={midY - 6} textAnchor="middle">
                                {p(prob)}
                              </text>
                            )}
                          </g>
                        );
                      }
                      const from = center(i) + (j === i ? 18 : -8);
                      const to = center(j) + (j === i ? -18 : 8);
                      const lift = j === i ? 40 : 52;
                      return (
                        <g key={j}>
                          <path
                            d={`M ${from} ${top - 2} C ${from} ${top - lift}, ${to} ${top - lift}, ${to} ${top - 3}`}
                            fill="none"
                            stroke={DATA_COLORS.muted}
                            strokeWidth={1.5}
                            markerEnd={`url(#${marker})`}
                          />
                          <text x={(from + to) / 2} y={top - lift * 0.75 - 4} textAnchor="middle">
                            {p(prob)}
                          </text>
                        </g>
                      );
                    })}
                    {exit > 1e-9 && (
                      <g>
                        <line
                          x1={center(i)}
                          x2={center(i)}
                          y1={top + BOX_HEIGHT + 2}
                          y2={top + BOX_HEIGHT + 34}
                          stroke={DATA_COLORS.muted}
                          strokeWidth={1.5}
                          markerEnd={`url(#${marker})`}
                        />
                        <text x={center(i) + 6} y={top + BOX_HEIGHT + 28}>
                          {`sale ${p(exit)}`}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
            {stations.map((station, i) => {
              const c = servers[i] ?? 1;
              const n = station.queue.length + station.inService.length;
              const serverSize = Math.min(16, (boxWidth - 16) / c - 4);
              const shownDots = Math.min(MAX_DOTS, station.queue.length);
              const dotStep = Math.min(2 * DOT + 3, (boxWidth - 40) / MAX_DOTS);
              return (
                <g key={i} aria-hidden="true">
                  <rect
                    x={x0(i)}
                    y={top}
                    width={boxWidth}
                    height={BOX_HEIGHT}
                    rx={8}
                    className={styles.station}
                  />
                  <text x={center(i)} y={top + 15} textAnchor="middle" className={styles.sceneText}>
                    {names[i]}
                  </text>
                  {Array.from({ length: c }, (_, s) => {
                    const busy = station.inService.some((entry) => entry.server === s);
                    return (
                      <rect
                        key={s}
                        x={center(i) - (c * (serverSize + 4)) / 2 + s * (serverSize + 4)}
                        y={top + 24}
                        width={serverSize}
                        height={serverSize}
                        rx={3}
                        fill={busy ? DATA_COLORS.secondary : 'none'}
                        stroke={DATA_COLORS.secondary}
                      />
                    );
                  })}
                  {Array.from({ length: shownDots }, (_, d) => (
                    <circle
                      key={d}
                      cx={x0(i) + 10 + d * dotStep}
                      cy={top + 56}
                      r={DOT}
                      fill={DATA_COLORS.primary}
                    />
                  ))}
                  {station.queue.length > MAX_DOTS && (
                    <text
                      x={x0(i) + boxWidth - 6}
                      y={top + 60}
                      textAnchor="end"
                      className={styles.sceneText}
                    >
                      {`+${station.queue.length - MAX_DOTS}`}
                    </text>
                  )}
                  <text
                    x={center(i)}
                    y={top + BOX_HEIGHT + 16}
                    textAnchor="middle"
                    className={styles.sceneText}
                    dx={-24}
                  >
                    {`N = ${n}`}
                  </text>
                </g>
              );
            })}
          </>
        );
      }}
    </ChartSvg>
  );
}
