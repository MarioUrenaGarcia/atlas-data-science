import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  gaussian2,
  mahalanobis2,
  mcdTrace,
  type Gaussian2,
} from '../../../lib/inference/robustness.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './RobustnessLab.module.css';
import { CHI2_2_975, ellipsePoints } from './shared.ts';

const N = 60;
const C_STEPS = 8;
const POUNDS_PER_KG = 2.2046;

interface McdViewProps {
  title: string;
  outlierShare: number;
  hFraction: number;
  seed: SeedState;
}

/**
 * Height and weight of adults where some weights were typed in pounds. The
 * classical mean and covariance stretch toward the bad records; the minimum
 * covariance determinant keeps the h points whose ellipse is smallest. Each
 * C-step refits on the h points closest to the current fit, and the
 * determinant can only go down.
 */
export function McdView({ title, outlierShare: o0, hFraction: h0, seed }: McdViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'share',
        label: 'Proporción de pesos en libras',
        symbol: 'ε',
        min: 0,
        max: 0.45,
        step: 0.05,
        default: o0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'h',
        label: 'Fracción de puntos que conserva el MCD',
        symbol: 'h/n',
        min: 0.5,
        max: 1,
        step: 0.05,
        default: h0,
        digits: 2,
      },
    ],
    [o0, h0],
  );
  const parameters = useParameters(definitions);
  const share = Number(parameters.values.share);
  const hFraction = Number(parameters.values.h);
  const h = Math.max(3, Math.round(hFraction * N));

  const { points, bad } = useMemo(() => {
    const g = new Random(seed.seed);
    const count = Math.round(share * N);
    const pts: [number, number][] = [];
    const flags: boolean[] = [];
    for (let i = 0; i < N; i += 1) {
      const zh = g.normal(0, 1);
      const zw = 0.7 * zh + Math.sqrt(1 - 0.49) * g.normal(0, 1);
      const height = 170 + 8 * zh;
      let weight = 70 + 10 * zw;
      const isBad = i < count;
      if (isBad) weight *= POUNDS_PER_KG;
      pts.push([Math.round(height * 10) / 10, Math.round(weight * 10) / 10]);
      flags.push(isBad);
    }
    return { points: pts, bad: flags };
  }, [seed.seed, share]);
  const classical = gaussian2(points);
  const trace = useMemo(() => {
    const g = new Random(seed.seed + 1);
    const start = g
      .sample(
        Array.from({ length: N }, (_, i) => i),
        h,
      )
      .sort((a, b) => a - b);
    return mcdTrace(points, h, start, C_STEPS);
  }, [seed.seed, points, h]);
  const { index: shown, playback } = useStepTimeline({
    count: C_STEPS,
    rate: 1,
    resetKey: `${seed.seed}|${share}|${h}`,
  });
  const step = trace[shown] as (typeof trace)[number];
  const inSubset = new Set(step.subset);
  const flagged = (fit: Gaussian2) =>
    points.filter((p) => mahalanobis2(fit, p) > CHI2_2_975).length;
  const flaggedBad = (fit: Gaussian2) =>
    points.filter((p, i) => bad[i] && mahalanobis2(fit, p) > CHI2_2_975).length;
  const badCount = bad.filter(Boolean).length;
  const classicalDet = classical.cov[0] * classical.cov[2] - classical.cov[1] ** 2;

  const header = `\\text{paso C } ${shown}:\\ \\det \\hat{\\boldsymbol{\\Sigma}}_H = ${formatNumber(step.determinant, 0)}\\quad (\\text{clásica: } ${formatNumber(classicalDet, 0)}),\\quad h = ${h}`;
  const description =
    `${N} personas, ${badCount} con el peso capturado en libras. Paso C ${shown}: determinante ${formatNumber(step.determinant, 0)}; ` +
    `la elipse robusta deja fuera ${flagged(step.fit)} puntos (${flaggedBad(step.fit)} de los ${badCount} erróneos) y la clásica ${flagged(classical)} (${flaggedBad(classical)} erróneos).`;

  // The classical ellipse can reach beyond the data, so it sets the axis limits too.
  const outline = ellipsePoints(classical.center, classical.cov, CHI2_2_975);
  const xs = [...points.map((p) => p[0]), ...outline.map((p) => p[0])];
  const ys = [...points.map((p) => p[1]), ...outline.map((p) => p[1])];
  const xLo = Math.min(...xs) - 2;
  const xHi = Math.max(...xs) + 2;
  const yLo = Math.min(...ys) - 4;
  const yHi = Math.max(...ys) + 4;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso C', value: `${shown} de ${C_STEPS}` },
        {
          label: 'Determinante del subconjunto',
          value: formatNumber(step.determinant, 0),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Determinante clásico (todos)',
          value: formatNumber(classicalDet, 0),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Erróneos detectados (robusta)',
          value: `${flaggedBad(step.fit)} de ${badCount}`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Erróneos detectados (clásica)',
          value: `${flaggedBad(classical)} de ${badCount}`,
          color: DATA_COLORS.negative,
        },
        {
          label: 'Correlación robusta',
          value: formatNumber(step.fit.cov[1] / Math.sqrt(step.fit.cov[0] * step.fit.cov[2]), 3),
        },
        {
          label: 'Correlación clásica',
          value: formatNumber(classical.cov[1] / Math.sqrt(classical.cov[0] * classical.cov[2]), 3),
        },
      ]}
      legend={[
        { label: 'Persona en el subconjunto H', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Persona fuera del subconjunto', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Peso capturado en libras', color: DATA_COLORS.highlight, shape: 'ring' },
        { label: 'Elipse robusta al 97.5 %', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Elipse clásica al 97.5 %', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: `Distancias de Mahalanobis al cuadrado en el paso C ${shown}`,
        columns: [
          'Persona',
          'Estatura (cm)',
          'Peso registrado (kg)',
          'Distancia robusta²',
          'Distancia clásica²',
        ],
        rows: points.map((p, i) => [
          i + 1,
          formatNumber(p[0], 1),
          formatNumber(p[1], 1),
          formatNumber(mahalanobis2(step.fit, p), 2),
          formatNumber(mahalanobis2(classical, p), 2),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.7}
        minHeight={300}
        maxHeight={460}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const sx = scaleLinear()
            .domain([xLo, xHi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const sy = scaleLinear().domain([yLo, yHi]).range([bottom, box.inner.top]);
          const poly = (fit: Gaussian2) =>
            ellipsePoints(fit.center, fit.cov, CHI2_2_975)
              .map(([a, b]) => `${sx(a)},${sy(b)}`)
              .join(' ');
          return (
            <g>
              <Axis
                scale={sy}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Peso registrado (kg)"
              />
              <Axis
                scale={sx}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Estatura (cm)"
              />
              <g aria-hidden="true">
                <polygon
                  points={poly(classical)}
                  fill="none"
                  stroke={DATA_COLORS.negative}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                <polygon
                  points={poly(step.fit)}
                  fill={DATA_COLORS.primary}
                  fillOpacity={0.08}
                  stroke={DATA_COLORS.primary}
                  strokeWidth={2.5}
                />
                {points.map((p, i) => (
                  <circle
                    key={i}
                    cx={sx(p[0])}
                    cy={sy(p[1])}
                    r={4.5}
                    fill={inSubset.has(i) ? DATA_COLORS.primary : DATA_COLORS.neutral}
                    stroke={bad[i] ? DATA_COLORS.highlight : 'none'}
                    strokeWidth={2.5}
                    opacity={0.85}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada punto es una persona; los de anillo ámbar tienen el peso capturado en libras. Los
        azules forman el subconjunto H del paso actual, con su elipse al 97.5 % en azul. La elipse
        punteada roja usa la media y la covarianza de todos los puntos y se estira hacia los
        erróneos.
      </p>
    </VizFrame>
  );
}
