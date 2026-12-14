import { scaleLinear } from 'd3-scale';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

export type Lagged = { lag: number; value: number }[];

/** Bars of a cross-correlation over lags -maxLag..maxLag with the white-noise band. */
export function CrossBars({
  values,
  band,
  label,
  color,
  maxLag,
}: {
  values: Lagged;
  band: number;
  label: string;
  color: string;
  maxLag: number;
}) {
  return (
    <ChartSvg
      label={label}
      aspect={0.45}
      minHeight={170}
      maxHeight={280}
      margins={{ left: 62, bottom: 46 }}
    >
      {(box) => {
        const { left, top, width, height } = box.inner;
        const x = scaleLinear()
          .domain([-maxLag - 0.7, maxLag + 0.7])
          .range([left, left + width]);
        const y = scaleLinear()
          .domain([-1, 1])
          .range([top + height, top]);
        const w = Math.max(2, (width / (2 * maxLag + 2)) * 0.55);
        return (
          <>
            <rect
              x={left}
              width={width}
              y={y(band)}
              height={y(-band) - y(band)}
              fill={DATA_COLORS.secondary}
              opacity={0.18}
            />
            <Axis
              scale={y}
              orientation="left"
              position={left}
              gridLength={width}
              ticks={5}
              label="correlación"
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={top + height}
              tickValues={[-10, -5, 0, 5, 10]}
              label="desplazamiento h"
            />
            <line x1={left} x2={left + width} y1={y(0)} y2={y(0)} stroke={DATA_COLORS.muted} />
            {values.map((v) => (
              <rect
                key={v.lag}
                x={x(v.lag) - w / 2}
                width={w}
                y={Math.min(y(0), y(v.value))}
                height={Math.abs(y(v.value) - y(0))}
                fill={Math.abs(v.value) > band ? color : DATA_COLORS.muted}
              />
            ))}
          </>
        );
      }}
    </ChartSvg>
  );
}
