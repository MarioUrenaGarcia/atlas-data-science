import { scaleLinear } from 'd3-scale';
import type { Complex } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';

interface RootPlaneProps {
  arRoots: readonly Complex[];
  maRoots: readonly Complex[];
  label: string;
  /** Eigenvalues of a VAR are stable inside the circle, the reverse of polynomial roots. */
  insideIsStable?: boolean;
}

const MARK = 6;

/**
 * Complex plane with the unit circle: AR roots as crosses and MA roots as
 * rings. A root inside the circle breaks stationarity (AR) or invertibility (MA).
 */
export function RootPlane({ arRoots, maRoots, label, insideIsStable = false }: RootPlaneProps) {
  const all = [...arRoots, ...maRoots];
  const extent = Math.min(
    4,
    Math.max(1.6, ...all.map((z) => Math.max(Math.abs(z.re), Math.abs(z.im)) * 1.15)),
  );
  return (
    <ChartSvg
      label={label}
      aspect={1}
      minHeight={220}
      maxHeight={300}
      margins={{ left: 48, bottom: 42, right: 12, top: 12 }}
    >
      {(box) => {
        const { left, top, width, height } = box.inner;
        const side = Math.min(width, height);
        const x0 = left + (width - side) / 2;
        const x = scaleLinear()
          .domain([-extent, extent])
          .range([x0, x0 + side]);
        const y = scaleLinear()
          .domain([-extent, extent])
          .range([top + side, top]);
        const r = x(1) - x(0);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={x0}
              gridLength={side}
              ticks={5}
              label="parte imaginaria"
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={top + side}
              ticks={5}
              label="parte real"
            />
            <circle
              cx={x(0)}
              cy={y(0)}
              r={r}
              fill={DATA_COLORS.secondary}
              fillOpacity={0.1}
              stroke={DATA_COLORS.muted}
              strokeWidth={1.5}
            />
            {arRoots.map((z, i) => {
              const inside = insideIsStable
                ? Math.hypot(z.re, z.im) >= 1
                : Math.hypot(z.re, z.im) <= 1;
              const c = inside ? DATA_COLORS.negative : DATA_COLORS.primary;
              return (
                <g key={`a${i}`} stroke={c} strokeWidth={2.5}>
                  <line
                    x1={x(z.re) - MARK}
                    x2={x(z.re) + MARK}
                    y1={y(z.im) - MARK}
                    y2={y(z.im) + MARK}
                  />
                  <line
                    x1={x(z.re) - MARK}
                    x2={x(z.re) + MARK}
                    y1={y(z.im) + MARK}
                    y2={y(z.im) - MARK}
                  />
                  <title>{`${insideIsStable ? 'Valor propio' : 'Raíz AR'} ${z.re.toFixed(3)} ${z.im >= 0 ? '+' : '-'} ${Math.abs(z.im).toFixed(3)}i, módulo ${Math.hypot(z.re, z.im).toFixed(3)}`}</title>
                </g>
              );
            })}
            {maRoots.map((z, i) => {
              const inside = insideIsStable
                ? Math.hypot(z.re, z.im) >= 1
                : Math.hypot(z.re, z.im) <= 1;
              return (
                <circle
                  key={`m${i}`}
                  cx={x(z.re)}
                  cy={y(z.im)}
                  r={MARK}
                  fill="none"
                  stroke={inside ? DATA_COLORS.negative : DATA_COLORS.tertiary}
                  strokeWidth={2.5}
                >
                  <title>{`Raíz MA ${z.re.toFixed(3)} ${z.im >= 0 ? '+' : '-'} ${Math.abs(z.im).toFixed(3)}i, módulo ${Math.hypot(z.re, z.im).toFixed(3)}`}</title>
                </circle>
              );
            })}
          </>
        );
      }}
    </ChartSvg>
  );
}
