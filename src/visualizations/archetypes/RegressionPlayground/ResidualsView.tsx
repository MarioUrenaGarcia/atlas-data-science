import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DEFAULT_NAMES, leastSquares, paddedDomain, toPairs } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const POINTS_PER_SECOND = 1.2;
const ROUNDING_NOISE = 1e-9;
const f2 = (x: number) => formatNumber(x, 2);

interface ResidualsViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * Residuals as the vertical gaps between the observations and the line,
 * and the same gaps redrawn against x in the residual plot underneath.
 * The reproduction walks through the observations: each one's gap is
 * highlighted in both charts with its value, so the link between the two
 * pictures is explicit.
 */
export function ResidualsView({ config, title }: ResidualsViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const pairs = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const line = useMemo(() => leastSquares(pairs) ?? { intercept: 0, slope: 0 }, [pairs]);
  const residuals = pairs.map((p) => p.y - line.intercept - line.slope * p.x);
  const xDomain = useMemo(() => paddedDomain(pairs.map((p) => p.x)), [pairs]);
  const yDomain = useMemo(() => paddedDomain(pairs.map((p) => p.y), 0.2), [pairs]);
  const rMax = Math.max(1e-9, ...residuals.map(Math.abs)) * 1.3;
  // Index of the highlighted observation; the view opens on the last one.
  const [current, setCurrent] = useResettableState(`${pairs.length}`, () => pairs.length - 1);
  const playback = usePlayback({
    step: () => setCurrent((c) => Math.min(pairs.length - 1, c + 1)),
    reset: () => setCurrent(() => 0),
    rate: POINTS_PER_SECOND,
    done: current >= pairs.length - 1,
    autoplay: false,
  });
  const p = pairs[current] ?? { x: 0, y: 0 };
  const r = residuals[current] ?? 0;
  const fitted = p.y - r;
  // Both sums are exactly zero for least squares; rounding noise of order 1e-14 is shown as 0.
  const clean = (value: number) => (Math.abs(value) < ROUNDING_NOISE ? 0 : value);
  const sum = clean(residuals.reduce((s, e) => s + e, 0));
  const weighted = clean(residuals.reduce((s, e, i) => s + e * (pairs[i]?.x ?? 0), 0));
  const description =
    `Observación ${current + 1}: ${names.x} ${f2(p.x)}, ${names.y} observada ${f2(p.y)} y ajustada ${f2(fitted)}, residuo ${f2(r)}. ` +
    `Los ${pairs.length} residuos suman ${f2(sum)} y su suma ponderada por x es ${f2(weighted)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Observación', value: `${current + 1} de ${pairs.length}` },
        { label: 'Valor observado y', value: f2(p.y) },
        { label: 'Valor ajustado ŷ', value: f2(fitted), color: DATA_COLORS.secondary },
        { label: 'Residuo e = y - ŷ', value: f2(r), color: r >= 0 ? DATA_COLORS.primary : DATA_COLORS.negative },
        { label: 'Suma de los residuos', value: f2(sum) },
        { label: 'Suma de x por residuo', value: f2(weighted) },
      ]}
      legend={[
        { label: 'Residuo positivo (punto arriba de la recta)', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Residuo negativo (punto abajo)', color: DATA_COLORS.negative, shape: 'line' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Observación actual', color: DATA_COLORS.highlight, shape: 'circle' as const },
      ]}
      description={description}
      dataTable={{
        caption: 'Valores ajustados y residuos',
        columns: [names.x, names.y, 'ajustado', 'residuo'],
        rows: pairs.map((q, i) => [f2(q.x), f2(q.y), f2(q.y - (residuals[i] ?? 0)), f2(residuals[i] ?? 0)]),
      }}
    >
      <FormulaLine tex={`e_{${current + 1}} = y_{${current + 1}} - \\hat{y}_{${current + 1}} = ${f2(p.y)} - ${f2(fitted)} = ${f2(r)},\\qquad \\sum e_i = ${f2(sum)}`} />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        aspect={0.5}
        xLabel={names.x}
        label={description}
        curves={[{ f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.secondary, width: 2.5 }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((q, i) => {
              const e = residuals[i] ?? 0;
              const active = i === current;
              return (
                <g key={i}>
                  <line x1={x(q.x)} x2={x(q.x)} y1={y(q.y)} y2={y(q.y - e)} stroke={e >= 0 ? DATA_COLORS.primary : DATA_COLORS.negative} strokeWidth={active ? 3.5 : 1.5} />
                  <circle cx={x(q.x)} cy={y(q.y)} r={active ? 7 : 5} fill={active ? DATA_COLORS.highlight : DATA_COLORS.primary} stroke="var(--color-surface)" strokeWidth={1.5} />
                </g>
              );
            })}
          </g>
        )}
      </FunctionPlot>
      <FunctionPlot
        xDomain={xDomain}
        yDomain={[-rMax, rMax]}
        aspect={0.3}
        minHeight={160}
        xLabel={names.x}
        label={`Gráfico de residuos contra ${names.x}`}
        curves={[]}
        overlay={(scales) => <YAxisTitle box={scales.box} text="residuo" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((q, i) => {
              const e = residuals[i] ?? 0;
              const active = i === current;
              return (
                <g key={i}>
                  <line x1={x(q.x)} x2={x(q.x)} y1={y(0)} y2={y(e)} stroke={e >= 0 ? DATA_COLORS.primary : DATA_COLORS.negative} strokeWidth={active ? 3.5 : 1.5} />
                  <circle cx={x(q.x)} cy={y(e)} r={active ? 7 : 4.5} fill={active ? DATA_COLORS.highlight : e >= 0 ? DATA_COLORS.primary : DATA_COLORS.negative} />
                </g>
              );
            })}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
