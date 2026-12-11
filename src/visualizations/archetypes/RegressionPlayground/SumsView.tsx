import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DEFAULT_NAMES, leastSquares, paddedDomain, toPairs } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const POINTS_PER_SECOND = 1;
const BAR_HEIGHT = 22;
const f2 = (x: number) => formatNumber(x, 2);

interface SumsViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * The decomposition SST = SSR + SSE, built one observation at a time.
 * For the highlighted observation the vertical distance to the mean is
 * split at the line into an explained part (from the mean to the line)
 * and a residual part (from the line to the point). The bars below add up
 * the squares of each part over the observations visited so far, and
 * once every observation is in, the two bars together match the total.
 */
export function SumsView({ config, title }: SumsViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const pairs = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const line = useMemo(() => leastSquares(pairs) ?? { intercept: 0, slope: 0 }, [pairs]);
  const mean = pairs.reduce((s, p) => s + p.y, 0) / Math.max(1, pairs.length);
  const xDomain = useMemo(() => paddedDomain(pairs.map((p) => p.x)), [pairs]);
  const yDomain = useMemo(() => paddedDomain(pairs.map((p) => p.y), 0.2), [pairs]);
  const [count, setCount] = useResettableState(`${pairs.length}`, () => pairs.length);
  const playback = usePlayback({
    step: () => setCount((c) => Math.min(pairs.length, c + 1)),
    reset: () => setCount(() => 1),
    rate: POINTS_PER_SECOND,
    done: count >= pairs.length,
    autoplay: false,
  });
  const parts = pairs.map((p) => {
    const fitted = line.intercept + line.slope * p.x;
    return { total: (p.y - mean) ** 2, explained: (fitted - mean) ** 2, residual: (p.y - fitted) ** 2, fitted };
  });
  const visited = parts.slice(0, count);
  const sst = visited.reduce((s, q) => s + q.total, 0);
  const ssr = visited.reduce((s, q) => s + q.explained, 0);
  const sse = visited.reduce((s, q) => s + q.residual, 0);
  const fullTotal = parts.reduce((s, q) => s + q.total, 0);
  const current = count - 1;
  const p = pairs[current] ?? { x: 0, y: 0 };
  const part = parts[current] ?? { total: 0, explained: 0, residual: 0, fitted: 0 };
  const complete = count === pairs.length;
  const description =
    `Observación ${count}: distancia a la media ${f2(p.y - mean)}, parte explicada ${f2(part.fitted - mean)} y residuo ${f2(p.y - part.fitted)}. ` +
    `Sumando los cuadrados de ${count} observaciones: total ${f2(sst)}, explicada ${f2(ssr)} y residual ${f2(sse)}.` +
    (complete ? ` Con todas, ${f2(ssr)} + ${f2(sse)} = ${f2(ssr + sse)}, igual a la suma total.` : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Observaciones sumadas', value: `${count} de ${pairs.length}` },
        { label: 'Suma total (SST)', value: f2(sst) },
        { label: 'Suma explicada (SSR)', value: f2(ssr), color: DATA_COLORS.secondary },
        { label: 'Suma residual (SSE)', value: f2(sse), color: DATA_COLORS.primary },
        { label: 'SSR + SSE', value: f2(ssr + sse) },
      ]}
      legend={[
        { label: 'Parte explicada: de la media a la recta', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Residuo: de la recta al punto', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Media de y', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
      dataTable={{
        caption: 'Cuadrados de cada parte',
        columns: [names.x, names.y, 'total', 'explicada', 'residual'],
        rows: pairs.map((q, i) => [f2(q.x), f2(q.y), f2(parts[i]?.total ?? 0), f2(parts[i]?.explained ?? 0), f2(parts[i]?.residual ?? 0)]),
      }}
    >
      <FormulaLine
        tex={`\\underbrace{${f2(sst)}}_{\\text{SST}} ${complete ? '=' : '\\to'} \\underbrace{${f2(ssr)}}_{\\text{SSR}} + \\underbrace{${f2(sse)}}_{\\text{SSE}}`}
      />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        aspect={0.5}
        xLabel={names.x}
        label={description}
        curves={[
          { f: () => mean, color: DATA_COLORS.muted, width: 1.5, dashed: true },
          { f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.text, width: 2 },
        ]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((q, i) => (
              <circle key={i} cx={x(q.x)} cy={y(q.y)} r={i === current ? 7 : 5} fill={i < count ? DATA_COLORS.neutral : DATA_COLORS.grid} stroke="var(--color-surface)" strokeWidth={1.5} />
            ))}
            <line x1={x(p.x) - 3} x2={x(p.x) - 3} y1={y(mean)} y2={y(part.fitted)} stroke={DATA_COLORS.secondary} strokeWidth={4} />
            <line x1={x(p.x) + 3} x2={x(p.x) + 3} y1={y(part.fitted)} y2={y(p.y)} stroke={DATA_COLORS.primary} strokeWidth={4} />
          </g>
        )}
      </FunctionPlot>
      <ChartSvg label={`Suma total ${f2(sst)}, explicada ${f2(ssr)}, residual ${f2(sse)}`} aspect={0.16} minHeight={92} maxHeight={110} margins={{ left: 70, right: 16, top: 10, bottom: 10 }}>
        {(box) => {
          const scale = (value: number) => (box.inner.width * value) / Math.max(1e-9, fullTotal);
          const rows = [
            { name: 'total', segments: [{ value: sst, color: DATA_COLORS.neutral }] },
            {
              name: 'partes',
              segments: [
                { value: ssr, color: DATA_COLORS.secondary },
                { value: sse, color: DATA_COLORS.primary },
              ],
            },
          ];
          return (
            <g aria-hidden="true">
              {rows.map((row, r) => {
                const top = box.inner.top + r * (BAR_HEIGHT + 12);
                let left = box.inner.left;
                return (
                  <g key={row.name}>
                    <text x={box.inner.left - 8} y={top + BAR_HEIGHT / 2 + 4} fontSize={12} textAnchor="end" fill="var(--color-text-muted)">
                      {row.name}
                    </text>
                    {row.segments.map((s, k) => {
                      const width = scale(s.value);
                      const rect = <rect key={k} x={left} y={top} width={width} height={BAR_HEIGHT} fill={s.color} fillOpacity={0.8} />;
                      left += width;
                      return rect;
                    })}
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
