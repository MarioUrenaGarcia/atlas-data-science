import { scaleLinear } from 'd3-scale';
import { useId, useMemo, useState } from 'react';
import { ellipsePoints } from '../../../lib/distributions/multivariate.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  covarianceMatrix,
  mahalanobisSquared,
  meanVector,
} from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DEFAULT_COVARIANCE_2, DEFAULT_MEAN_2, drawSample, formatVector } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

/** Half-width of the plot window; the height keeps the same scale so circles look round. */
const HALF_WIDTH = 5;
const ASPECT = 0.75;
const LEVELS = [1, 2, 3];
const POINT_COLORS = [DATA_COLORS.highlight, DATA_COLORS.secondary];

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

/** Probability that a bivariate normal point lies within Mahalanobis distance d: 1 - e^{-d²/2}. */
function withinProbability(d2: number): number {
  return 1 - Math.exp(-d2 / 2);
}

/**
 * Mahalanobis distance against Euclidean distance. The ellipses are the
 * points at Mahalanobis distance 1, 2 and 3 from the sample mean, computed
 * with the sample covariance; the dashed circles are the same Euclidean
 * distances. Two draggable points can sit at the same Euclidean distance
 * from the center and be ordinary or extreme depending on the direction.
 */
export function MahalanobisView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const clipId = `recorte-${useId().replace(/:/g, '')}`;
  const mean = config.media ?? DEFAULT_MEAN_2;
  const sigma = config.covarianza ?? DEFAULT_COVARIANCE_2;
  const n = config.n ?? 120;
  const names = config.nombres ?? ['x₁', 'x₂'];
  const sample = useMemo(() => drawSample(mean, sigma, n, seed.seed), [mean, sigma, n, seed.seed]);
  const population = config.usarPoblacion ?? false;
  const xbar = population ? mean : meanVector(sample);
  const s = population ? sigma : covarianceMatrix(sample);
  const initial = config.puntos ?? [
    [2, 1.2],
    [1.2, -2],
  ];
  const [points, setPoints] = useState<[number, number][]>(() => initial.map((p) => [p[0], p[1]]));
  const halfHeight = HALF_WIDTH * ASPECT;
  const measures = points.map((p) => {
    const d2 = mahalanobisSquared(p, xbar, s);
    return {
      euclid: Math.hypot(p[0] - (xbar[0] ?? 0), p[1] - (xbar[1] ?? 0)),
      mahalanobis: Math.sqrt(d2),
      within: withinProbability(d2),
    };
  });
  const first = measures[0];
  const center = population ? '\\boldsymbol{\\mu}' : '\\bar{\\mathbf{x}}';
  const spread = population ? '\\boldsymbol{\\Sigma}' : '\\mathbf{S}';
  const header =
    `D(\\mathbf{x}) = \\sqrt{(\\mathbf{x} - ${center})^\\top ${spread}^{-1} (\\mathbf{x} - ${center})} = ${formatNumber(first?.mahalanobis ?? 0, 2)}` +
    `\\qquad \\lVert \\mathbf{x} - ${center} \\rVert = ${formatNumber(first?.euclid ?? 0, 2)}`;
  const description =
    `Nube de ${n} observaciones con media ${formatVector(xbar)}. ` +
    points
      .map(
        (p, i) =>
          `Punto ${i + 1} en ${formatVector(p)}: distancia euclidiana ${formatNumber(measures[i]?.euclid ?? 0, 2)}, ` +
          `distancia de Mahalanobis ${formatNumber(measures[i]?.mahalanobis ?? 0, 2)}.`,
      )
      .join(' ');

  return (
    <VizFrame
      title={title}
      seed={seed}
      readouts={[
        {
          label: population ? 'Vector de medias μ' : 'Vector de medias muestral',
          value: formatVector(xbar),
        },
        {
          label: population ? 'Matriz de covarianza Σ' : 'Covarianza muestral S',
          value: `[${formatNumber(s[0]?.[0] ?? 0, 2)}, ${formatNumber(s[0]?.[1] ?? 0, 2)}; ${formatNumber(s[1]?.[0] ?? 0, 2)}, ${formatNumber(s[1]?.[1] ?? 0, 2)}]`,
        },
        ...measures.flatMap((m, i) => [
          {
            label: `Punto ${i + 1}: distancia euclidiana`,
            value: formatNumber(m.euclid, 2),
            color: POINT_COLORS[i],
          },
          {
            label: `Punto ${i + 1}: distancia de Mahalanobis`,
            value: formatNumber(m.mahalanobis, 2),
            color: POINT_COLORS[i],
          },
          {
            label: `Punto ${i + 1}: fracción esperada más cerca`,
            value: `${formatNumber(100 * m.within, 1)} %`,
            color: POINT_COLORS[i],
          },
        ]),
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Mahalanobis 1, 2 y 3', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Euclidiana 1, 2 y 3', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Puntos arrastrables', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ChartSvg interactive label={description} aspect={ASPECT} minHeight={280} maxHeight={520}>
        {(box) => {
          const x = scaleLinear()
            .domain([-HALF_WIDTH, HALF_WIDTH])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([-halfHeight, halfHeight])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const clamp = (v: number, h: number) => Math.min(h, Math.max(-h, v));
          return (
            <>
              <defs>
                <clipPath id={clipId}>
                  <rect
                    x={box.inner.left}
                    y={box.inner.top}
                    width={box.inner.width}
                    height={box.inner.height}
                  />
                </clipPath>
              </defs>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={names[1] ?? 'x₂'}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label={names[0] ?? 'x₁'}
              />
              <g aria-hidden="true" clipPath={`url(#${clipId})`}>
                {sample.map((p, i) => (
                  <circle
                    key={i}
                    cx={x(p[0] ?? 0)}
                    cy={y(p[1] ?? 0)}
                    r={3}
                    fill={DATA_COLORS.primary}
                    fillOpacity={0.45}
                  />
                ))}
                {LEVELS.map((level) => (
                  <ellipse
                    key={`c${level}`}
                    cx={x(xbar[0] ?? 0)}
                    cy={y(xbar[1] ?? 0)}
                    rx={x(level) - x(0)}
                    ry={y(0) - y(level)}
                    fill="none"
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="5 4"
                  />
                ))}
                {LEVELS.map((level) => (
                  <path
                    key={`m${level}`}
                    d={`M${ellipsePoints(xbar, s, level * level)
                      .map((p) => `${x(p[0] ?? 0)},${y(p[1] ?? 0)}`)
                      .join('L')}Z`}
                    fill="none"
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={2}
                  />
                ))}
                <circle cx={x(xbar[0] ?? 0)} cy={y(xbar[1] ?? 0)} r={5} fill={DATA_COLORS.text} />
              </g>
              {points.map((p, i) => (
                <DraggablePoint
                  key={i}
                  x={x(p[0])}
                  y={y(p[1])}
                  radius={8}
                  color={POINT_COLORS[i] ?? DATA_COLORS.highlight}
                  label={`Punto ${i + 1}`}
                  valueText={`${formatVector(p)}, distancia de Mahalanobis ${formatNumber(measures[i]?.mahalanobis ?? 0, 2)}`}
                  onDrag={(px, py) =>
                    setPoints((previous) =>
                      previous.map((q, j) =>
                        j === i
                          ? [clamp(x.invert(px), HALF_WIDTH), clamp(y.invert(py), halfHeight)]
                          : q,
                      ),
                    )
                  }
                />
              ))}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
