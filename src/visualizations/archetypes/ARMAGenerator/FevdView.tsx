import { scaleBand, scaleLinear } from 'd3-scale';
import { formatNumber, formatPercent } from '../../../lib/format/number.ts';
import type { Matrix } from '../../../lib/linalg/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ARMAGenerator.module.css';
import { matrixFromValues } from './varModels.ts';
import { orderedDecomposition, shockParameters, type Ordering } from './varShocks.ts';

const HORIZON = 20;

/**
 * Forecast error variance decomposition of a two-variable VAR(1): for each
 * variable, stacked bars give the share of the h-step forecast error
 * variance due to each orthogonalized shock, one horizon per step.
 */
export function FevdView({
  title,
  matrix,
  rho: rho0,
  ordering: ordering0,
}: {
  title: string;
  matrix: Matrix;
  rho: number;
  ordering: Ordering;
}) {
  const parameters = useParameters(shockParameters(matrix, rho0, ordering0));
  const a = matrixFromValues(parameters.values);
  const rho = Number(parameters.values.rho);
  const ordering = parameters.values.orden as Ordering;
  const shares = orderedDecomposition(a, rho, ordering, HORIZON);
  const { index, playback } = useStepTimeline({
    count: HORIZON - 1,
    labels: Array.from({ length: HORIZON }, (_, h) => `Horizonte ${h + 1}`),
    rate: 2,
    resetKey: `${a.flat().join(',')}|${rho}|${ordering}`,
  });
  const h = index + 1;
  const current = shares[index] ?? [];
  const g = (v: number) => formatNumber(v, 3);
  const p = (v: number) => formatPercent(v, 1);
  const tex = `h = ${h}:\\quad \\omega_{21}(h) = \\frac{\\sum_{s<h}\\theta_{21,s}^2}{\\sum_{s<h}(\\theta_{21,s}^2 + \\theta_{22,s}^2)} = ${g(current[1]?.[0] ?? 0)}`;
  const description =
    `Horizonte ${h}: el choque de y₁ explica ${p(current[0]?.[0] ?? 0)} de la varianza del error de y₁ y ${p(current[1]?.[0] ?? 0)} de la de y₂. ` +
    `En el horizonte ${HORIZON}, ${p(shares[HORIZON - 1]?.[1]?.[0] ?? 0)} de y₂ se debe al choque de y₁.`;

  const panel = (variable: 0 | 1) => (
    <ChartSvg
      label={`Descomposición de la varianza de y${variable === 0 ? '₁' : '₂'}`}
      aspect={0.6}
      minHeight={180}
      maxHeight={280}
      margins={{ left: 52, bottom: 46 }}
    >
      {(box) => {
        const { left, top, width, height } = box.inner;
        const x = scaleBand<number>()
          .domain(shares.map((_, i) => i + 1))
          .range([left, left + width])
          .padding(0.15);
        const y = scaleLinear()
          .domain([0, 1])
          .range([top + height, top]);
        return (
          <>
            <Axis
              scale={y}
              orientation="left"
              position={left}
              gridLength={width}
              ticks={5}
              label="proporción"
            />
            <Axis
              scale={scaleLinear()
                .domain([0.5, HORIZON + 0.5])
                .range([left, left + width])}
              orientation="bottom"
              position={top + height}
              tickValues={[1, 5, 10, 15, 20]}
              label="horizonte h"
            />
            {shares.slice(0, h).map((m, i) => {
              const own = m[variable]?.[0] ?? 0;
              return (
                <g key={i}>
                  <rect
                    x={x(i + 1)}
                    width={x.bandwidth()}
                    y={y(own)}
                    height={top + height - y(own)}
                    fill={DATA_COLORS.primary}
                  />
                  <rect
                    x={x(i + 1)}
                    width={x.bandwidth()}
                    y={y(1)}
                    height={y(own) - y(1)}
                    fill={DATA_COLORS.secondary}
                  />
                </g>
              );
            })}
          </>
        );
      }}
    </ChartSvg>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        {
          label: `y₁ explicada por su choque (h = ${h})`,
          value: p(current[0]?.[0] ?? 0),
          color: DATA_COLORS.primary,
        },
        {
          label: `y₂ explicada por el choque de y₁ (h = ${h})`,
          value: p(current[1]?.[0] ?? 0),
          color: DATA_COLORS.primary,
        },
        {
          label: `y₂ explicada por su choque (h = ${h})`,
          value: p(current[1]?.[1] ?? 0),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Choque de y₁', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Choque de y₂', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Proporción explicada por el choque de y₁',
        columns: ['horizonte', 'en y₁', 'en y₂'],
        rows: shares.map((m, i) => [i + 1, g(m[0]?.[0] ?? 0), g(m[1]?.[0] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Varianza del error de y₁</p>
          {panel(0)}
        </div>
        <div>
          <p className={styles.panelTitle}>Varianza del error de y₂</p>
          {panel(1)}
        </div>
      </div>
    </VizFrame>
  );
}
