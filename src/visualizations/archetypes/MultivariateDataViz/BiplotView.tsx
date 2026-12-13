import { scaleLinear } from 'd3-scale';
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { correlationMatrix, pca } from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { defaultNames, principalSample } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

const POINTS_PER_SECOND = 40;
/** Frames in which the variable arrows grow from the origin to full length. */
const ARROW_STEPS = 20;
const ASPECT = 1;
const PAIR_COLORS = [DATA_COLORS.highlight, DATA_COLORS.tertiary, DATA_COLORS.quaternary];

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

const fmt = (value: number) => formatNumber(value, 2);
const signed = (value: number) => (value < 0 ? `(${fmt(value)})` : fmt(value));
const degrees = (radians: number) => `${formatNumber((180 * radians) / Math.PI, 0)}°`;

/**
 * Correlation biplot of the first two components. Points are the scores
 * divided by √λ_k, so each axis has unit variance; arrows are the loadings,
 * the correlations of each variable with the two components, drawn on the
 * same axes times a fixed factor. The dot product of two arrows is the
 * correlation that the two-component approximation reproduces, so the angle
 * between them reads as the correlation when both arrows are long; a short
 * arrow means a variable that the plane represents poorly.
 */
export function BiplotView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const clipId = `recorte-${useId().replace(/:/g, '')}`;
  const sample = useMemo(() => principalSample(config, seed.seed, 120), [config, seed.seed]);
  const n = sample.length;
  const p = sample[0]?.length ?? 0;
  const names = config.nombres ?? defaultNames(p);
  const pairs = (
    config.pares ?? [
      [0, 1],
      [0, p - 1],
    ]
  ).filter(([a, b]) => a < p && b < p && a !== b);
  const { scores, loadings, variances, explained } = useMemo(() => pca(sample, true), [sample]);
  const r = useMemo(() => correlationMatrix(sample), [sample]);
  const total = n + ARROW_STEPS;
  const [run, setRun] = useState(0);
  const [frame, update] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () => 1);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(total, previous + 1)),
    stepMany: (steps) => update((previous) => Math.min(total, previous + steps)),
    reset: () => setRun((value) => value + 1),
    rate: POINTS_PER_SECOND,
    done: frame >= total,
  });
  const shownPoints = Math.min(n, frame);
  const growth = Math.max(0, frame - n) / ARROW_STEPS;
  const unit = scores.map((row) => [0, 1].map((k) => (row[k] ?? 0) / Math.sqrt(variances[k] || 1)));
  const limit = Math.max(3, Math.ceil(Math.max(...unit.flat().map(Math.abs)) * 1.05));
  // Arrows of length 1 (perfect representation) reach 85 % of the half width.
  const factor = 0.85 * limit;
  const arrow = (j: number) => [loadings[j]?.[0] ?? 0, loadings[j]?.[1] ?? 0];
  const pairInfo = pairs.map(([a, b]) => {
    const la = arrow(a);
    const lb = arrow(b);
    const dot = (la[0] ?? 0) * (lb[0] ?? 0) + (la[1] ?? 0) * (lb[1] ?? 0);
    const norms = Math.hypot(la[0] ?? 0, la[1] ?? 0) * Math.hypot(lb[0] ?? 0, lb[1] ?? 0);
    return {
      a,
      b,
      la,
      lb,
      dot,
      angle: Math.acos(Math.max(-1, Math.min(1, dot / (norms || 1)))),
      actual: r[a]?.[b] ?? 0,
    };
  });
  const first = pairInfo[0];
  const header =
    frame <= n || !first
      ? `\\left(\\frac{z_{i1}}{\\sqrt{\\lambda_1}},\\ \\frac{z_{i2}}{\\sqrt{\\lambda_2}}\\right),\\quad i = 1, \\dots, ${shownPoints}`
      : `\\hat r_{${first.a + 1}${first.b + 1}} = \\boldsymbol{\\ell}_{${first.a + 1}}^\\top \\boldsymbol{\\ell}_{${first.b + 1}} = ` +
        `${signed(first.la[0] ?? 0)} \\cdot ${signed(first.lb[0] ?? 0)} + ${signed(first.la[1] ?? 0)} \\cdot ${signed(first.lb[1] ?? 0)} = ${fmt(first.dot)}` +
        `\\quad r_{${first.a + 1}${first.b + 1}} = ${fmt(first.actual)}`;
  const description =
    `Biplot de ${p} variables (${names.join(', ')}) con ${shownPoints} de ${n} observaciones; CP1 y CP2 explican ` +
    `${formatNumber(100 * ((explained[0] ?? 0) + (explained[1] ?? 0)), 1)} % de la varianza. ` +
    pairInfo
      .map(
        (info) =>
          `${names[info.a]} y ${names[info.b]}: ángulo ${degrees(info.angle)}, producto de cargas ${fmt(info.dot)}, correlación ${fmt(info.actual)}.`,
      )
      .join(' ');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={config.datos ? undefined : seed}
      readouts={[
        { label: 'Observaciones', value: `${shownPoints} de ${n}` },
        {
          label: 'Varianza que explica el plano',
          value: `${formatNumber(100 * ((explained[0] ?? 0) + (explained[1] ?? 0)), 1)} %`,
        },
        ...pairInfo.flatMap((info, index) => [
          {
            label: `${names[info.a]} y ${names[info.b]}: ángulo`,
            value: degrees(info.angle),
            color: PAIR_COLORS[index],
          },
          {
            label: `${names[info.a]} y ${names[info.b]}: correlación del plano y real`,
            value: `${fmt(info.dot)} y ${fmt(info.actual)}`,
            color: PAIR_COLORS[index],
          },
        ]),
        ...names.map((name, j) => ({
          label: `Largo de la flecha de ${name}`,
          value: fmt(Math.hypot(...arrow(j))),
        })),
      ]}
      legend={[
        { label: 'Observaciones (puntuaciones / √λ)', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Variables (cargas)', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Círculo de largo 1: variable representada por completo',
          color: DATA_COLORS.muted,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <ChartSvg label={description} aspect={ASPECT} minHeight={280} maxHeight={520}>
        {(box) => {
          // Equal scales, with the shorter side spanning the limit so the unit circle always fits.
          const halfWidth = limit * Math.max(1, box.inner.width / box.inner.height);
          const halfHeight = limit * Math.max(1, box.inner.height / box.inner.width);
          const x = scaleLinear()
            .domain([-halfWidth, halfWidth])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([-halfHeight, halfHeight])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const radius = x(factor) - x(0);
          const highlighted = new Map<number, string>();
          pairInfo.forEach((info, index) => {
            const color = PAIR_COLORS[index] ?? DATA_COLORS.highlight;
            if (!highlighted.has(info.a)) highlighted.set(info.a, color);
            if (!highlighted.has(info.b)) highlighted.set(info.b, color);
          });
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
                <marker
                  id={`${clipId}-punta`}
                  viewBox="0 0 10 10"
                  refX={9}
                  refY={5}
                  markerWidth={7}
                  markerHeight={7}
                  orient="auto"
                >
                  <path d="M0,0L10,5L0,10Z" fill="context-stroke" />
                </marker>
              </defs>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="CP2 (puntuación / √λ₂)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={7}
                label="CP1 (puntuación / √λ₁)"
              />
              <g aria-hidden="true" clipPath={`url(#${clipId})`}>
                {unit.slice(0, shownPoints).map((pt, i) => (
                  <circle
                    key={i}
                    cx={x(pt[0] ?? 0)}
                    cy={y(pt[1] ?? 0)}
                    r={3.2}
                    fill={DATA_COLORS.primary}
                    fillOpacity={0.4}
                  />
                ))}
                <circle
                  cx={x(0)}
                  cy={y(0)}
                  r={radius}
                  fill="none"
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                {growth > 0 &&
                  names.map((name, j) => {
                    const [a1, a2] = arrow(j);
                    const tipX = x((a1 ?? 0) * factor * growth);
                    const tipY = y((a2 ?? 0) * factor * growth);
                    const color = highlighted.get(j) ?? DATA_COLORS.neutral;
                    return (
                      <g key={name}>
                        <line
                          x1={x(0)}
                          y1={y(0)}
                          x2={tipX}
                          y2={tipY}
                          stroke={color}
                          strokeWidth={2.5}
                          markerEnd={`url(#${clipId}-punta)`}
                        />
                        <text
                          x={tipX + ((a1 ?? 0) >= 0 ? 6 : -6)}
                          y={tipY + ((a2 ?? 0) >= 0 ? -6 : 14)}
                          textAnchor={(a1 ?? 0) >= 0 ? 'start' : 'end'}
                          fontSize={12}
                          fontWeight={600}
                          fill={DATA_COLORS.text}
                          opacity={growth}
                        >
                          {name}
                        </text>
                      </g>
                    );
                  })}
              </g>
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
