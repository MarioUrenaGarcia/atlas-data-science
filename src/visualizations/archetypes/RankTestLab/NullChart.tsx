import { scaleBand, scaleLinear } from 'd3-scale';
import { chiSquare } from '../../../lib/distributions/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import styles from './RankTestLab.module.css';

const CURVE_POINTS = 160;

interface DiscreteNull {
  kind: 'discrete';
  /** P(T = t) for t = 0, 1, 2, ... */
  probabilities: readonly number[];
  /** Mean of the statistic; the two-sided tail is everything at least as far from it. */
  mean: number;
}

interface ChiSquareNull {
  kind: 'chi2';
  degrees: number;
}

interface NullChartProps {
  law: DiscreteNull | ChiSquareNull;
  /** Observed statistic; nothing is marked while it is null. */
  observed: number | null;
  xLabel: string;
  label: string;
  /** Short name of the statistic written next to the observed line, such as "U". */
  name: string;
  /** Text under the chart that says what the vertical axis means. */
  note: string;
}

/**
 * Null distribution of a rank statistic with the observed value and the
 * region that is at least as extreme shaded: bars for an exact discrete law,
 * a curve for the chi-square approximation.
 */
export function NullChart({ law, observed, xLabel, label, name, note }: NullChartProps) {
  return (
    <div>
      <ChartSvg
        label={label}
        aspect={0.42}
        minHeight={180}
        maxHeight={260}
        margins={{ top: 22, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const right = box.inner.left + box.inner.width;
          if (law.kind === 'discrete') {
            const support = law.probabilities.map((_, t) => t);
            const first = support.findIndex((t) => (law.probabilities[t] as number) > 1e-6);
            let last = support.length - 1;
            while (last > first && (law.probabilities[last] as number) <= 1e-6) last -= 1;
            const shown = support.slice(Math.max(0, first), last + 1);
            const x = scaleBand<number>()
              .domain(shown)
              .range([box.inner.left, right])
              .padding(0.15);
            const xs = scaleLinear()
              .domain([shown[0] ?? 0, shown[shown.length - 1] ?? 1])
              .range([
                (x(shown[0] ?? 0) ?? 0) + x.bandwidth() / 2,
                (x(shown[shown.length - 1] ?? 0) ?? 0) + x.bandwidth() / 2,
              ]);
            const maxP = Math.max(...shown.map((t) => law.probabilities[t] as number));
            const y = scaleLinear()
              .domain([0, maxP * 1.1])
              .range([bottom, box.inner.top]);
            const distance = observed === null ? Infinity : Math.abs(observed - law.mean);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="Probabilidad bajo H₀"
                />
                <Axis
                  scale={xs}
                  orientation="bottom"
                  position={bottom}
                  ticks={Math.max(3, Math.min(10, Math.round(box.inner.width / 60)))}
                  label={xLabel}
                />
                <g aria-hidden="true">
                  {shown.map((t) => {
                    const extreme = observed !== null && Math.abs(t - law.mean) >= distance - 1e-9;
                    return (
                      <rect
                        key={t}
                        x={x(t)}
                        width={x.bandwidth()}
                        y={y(law.probabilities[t] as number)}
                        height={bottom - y(law.probabilities[t] as number)}
                        fill={extreme ? DATA_COLORS.negative : DATA_COLORS.neutral}
                        opacity={extreme ? 0.85 : 0.6}
                      />
                    );
                  })}
                  {observed !== null && (
                    <ObservedLine
                      x={xs(observed)}
                      top={box.inner.top}
                      bottom={bottom}
                      text={`${name} observado`}
                    />
                  )}
                </g>
              </g>
            );
          }
          const dist = chiSquare(law.degrees);
          const xMax = Math.max(dist.quantile(0.995), (observed ?? 0) * 1.1);
          const x = scaleLinear().domain([0, xMax]).range([box.inner.left, right]);
          const grid = Array.from(
            { length: CURVE_POINTS + 1 },
            (_, i) => (i / CURVE_POINTS) * xMax,
          );
          // The density of chi-square(1) and (2) is unbounded or maximal at 0; start slightly right.
          const densities = grid.map((v) => dist.pdf(Math.max(v, xMax / 400)));
          const y = scaleLinear()
            .domain([0, Math.min(Math.max(...densities), 1) * 1.1])
            .range([bottom, box.inner.top])
            .clamp(true);
          const path = grid.map((v, i) => `${x(v)},${y(densities[i] as number)}`).join(' ');
          const tail =
            observed === null
              ? ''
              : [
                  `${x(Math.min(observed, xMax))},${bottom}`,
                  ...grid
                    .map((v, i) => [v, densities[i] as number] as const)
                    .filter(([v]) => v >= observed)
                    .map(([v, d]) => `${x(v)},${y(d)}`),
                  `${x(xMax)},${bottom}`,
                ].join(' ');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Densidad bajo H₀"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label={xLabel}
              />
              <g aria-hidden="true">
                {tail && <polygon points={tail} fill={DATA_COLORS.negative} opacity={0.6} />}
                <polyline points={path} fill="none" stroke={DATA_COLORS.neutral} strokeWidth={2} />
                {observed !== null && (
                  <ObservedLine
                    x={x(Math.min(observed, xMax))}
                    top={box.inner.top}
                    bottom={bottom}
                    text={`${name} observado`}
                  />
                )}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>{note}</p>
    </div>
  );
}

function ObservedLine({
  x,
  top,
  bottom,
  text,
}: {
  x: number;
  top: number;
  bottom: number;
  text: string;
}) {
  return (
    <g>
      <line x1={x} x2={x} y1={top - 4} y2={bottom} stroke={DATA_COLORS.highlight} strokeWidth={3} />
      <text x={x} y={top - 8} textAnchor="middle" className={styles.chartLabel}>
        {text}
      </text>
    </g>
  );
}
