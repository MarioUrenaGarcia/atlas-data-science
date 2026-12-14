import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  ransacIterations,
  ransacTrace,
  weightedLine,
  type Line,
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

const N = 40;
const TRUE_LINE: Line = { intercept: 8, slope: 0.15 };
const NOISE = 1.2;
const X_RANGE: [number, number] = [40, 140];
const Y_RANGE: [number, number] = [0, 45];

interface RansacViewProps {
  title: string;
  outlierShare: number;
  threshold: number;
  iterations: number;
  seed: SeedState;
}

/**
 * RANSAC on gas use against floor area with a large share of junk records
 * spread over the whole box. Each step draws two homes, fits the line through
 * them and counts how many homes fall inside the band of half-width
 * `threshold`; the line with the largest consensus is kept and refitted.
 */
export function RansacView({
  title,
  outlierShare: o0,
  threshold: t0,
  iterations: i0,
  seed,
}: RansacViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'share',
        label: 'Proporción de registros basura',
        symbol: 'ε',
        min: 0,
        max: 0.7,
        step: 0.05,
        default: o0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'threshold',
        label: 'Umbral de consenso',
        symbol: 't',
        unit: 'm³',
        min: 0.5,
        max: 10,
        step: 0.5,
        default: t0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'iterations',
        label: 'Iteraciones',
        symbol: 'K',
        min: 5,
        max: 100,
        step: 1,
        default: i0,
      },
    ],
    [o0, t0, i0],
  );
  const parameters = useParameters(definitions);
  const share = Number(parameters.values.share);
  const threshold = Number(parameters.values.threshold);
  const iterations = Number(parameters.values.iterations);

  const { x, y, junk } = useMemo(() => {
    const g = new Random(seed.seed);
    const bad = Math.round(share * N);
    const xs: number[] = [];
    const ys: number[] = [];
    const flags: boolean[] = [];
    for (let i = 0; i < N; i += 1) {
      const xi = g.uniform(...X_RANGE);
      const isJunk = i < bad;
      xs.push(Math.round(xi));
      ys.push(
        Math.round(
          (isJunk
            ? g.uniform(...Y_RANGE)
            : TRUE_LINE.intercept + TRUE_LINE.slope * xi + g.normal(0, NOISE)) * 10,
        ) / 10,
      );
      flags.push(isJunk);
    }
    return { x: xs, y: ys, junk: flags };
  }, [seed.seed, share]);
  const steps = useMemo(
    () => ransacTrace(new Random(seed.seed + 1), x, y, iterations, threshold),
    [seed.seed, x, y, iterations, threshold],
  );
  const ols = useMemo(
    () =>
      weightedLine(
        x,
        y,
        x.map(() => 1),
      ),
    [x, y],
  );
  const { index: shown, playback } = useStepTimeline({
    count: iterations,
    rate: 2,
    resetKey: `${seed.seed}|${share}|${threshold}|${iterations}`,
  });
  const step = shown > 0 ? steps[shown - 1] : undefined;
  const finished = shown >= iterations;
  const best = step?.best;
  const inlierMask = best
    ? x.map((xi, i) => Math.abs((y[i] as number) - best.intercept - best.slope * xi) <= threshold)
    : x.map(() => false);
  const refit =
    finished && best
      ? weightedLine(
          x,
          y,
          inlierMask.map((m) => (m ? 1 : 0)),
        )
      : null;
  const needed = share < 1 ? ransacIterations(1 - share, 2, 0.99) : Infinity;
  const success = 1 - (1 - (1 - share) ** 2) ** iterations;

  const header = !step
    ? `K \\ge \\frac{\\log(1 - p)}{\\log\\big(1 - (1 - \\varepsilon)^2\\big)} = ${Number.isFinite(needed) ? needed : '\\infty'} \\text{ iteraciones para } p = 0.99`
    : finished && refit
      ? `\\text{mejor consenso: } ${step.bestInliers} \\text{ de } ${N};\\ \\text{reajuste: } \\hat{y} = ${formatNumber(refit.intercept, 2)} + ${formatNumber(refit.slope, 4)}\\,x`
      : `\\text{iteración } ${shown}: \\text{recta por } (${x[step.pair[0]]}, ${y[step.pair[0]]}) \\text{ y } (${x[step.pair[1]]}, ${y[step.pair[1]]});\\ ${step.inliers} \\text{ dentro de la banda (mejor: } ${step.bestInliers})`;
  const description =
    `${N} viviendas, ${junk.filter(Boolean).length} registros basura. Iteración ${shown} de ${iterations}; ` +
    (step ? `consenso actual ${step.inliers}, mejor ${step.bestInliers}. ` : '') +
    (refit
      ? `Pendiente reajustada ${formatNumber(refit.slope, 4)}; mínimos cuadrados ${formatNumber(ols.slope, 4)}; real ${TRUE_LINE.slope}.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Iteración', value: `${shown} de ${iterations}` },
        {
          label: 'Viviendas en la banda (recta actual)',
          value: step ? String(step.inliers) : 'pendiente',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Mejor consenso',
          value: step ? String(step.bestInliers) : 'pendiente',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Pendiente RANSAC reajustada',
          value: refit ? formatNumber(refit.slope, 4) : 'pendiente',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Pendiente de mínimos cuadrados',
          value: formatNumber(ols.slope, 4),
          color: DATA_COLORS.negative,
        },
        { label: 'Probabilidad de acertar al menos una vez', value: formatNumber(success, 3) },
        {
          label: 'Iteraciones necesarias para 99 %',
          value: Number.isFinite(needed) ? String(needed) : 'infinitas',
        },
      ]}
      legend={[
        {
          label: 'Vivienda (bien registrada o basura)',
          color: DATA_COLORS.neutral,
          shape: 'circle',
        },
        { label: 'Par elegido en esta iteración', color: DATA_COLORS.highlight, shape: 'ring' },
        { label: 'Recta candidata y su banda', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Mejor recta hasta ahora', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Mínimos cuadrados', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Iteraciones de RANSAC',
        columns: ['Iteración', 'Par elegido', 'En la banda', 'Mejor hasta ahora'],
        rows: steps
          .slice(0, shown)
          .map((s, k) => [k + 1, `${s.pair[0] + 1} y ${s.pair[1] + 1}`, s.inliers, s.bestInliers]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.62}
        minHeight={280}
        maxHeight={440}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const sx = scaleLinear()
            .domain(X_RANGE)
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const sy = scaleLinear().domain(Y_RANGE).range([bottom, box.inner.top]).clamp(true);
          const lineAt = (l: Line, v: number) => l.intercept + l.slope * v;
          const band = (l: Line, color: string) => (
            <polygon
              points={[
                `${sx(X_RANGE[0])},${sy(lineAt(l, X_RANGE[0]) + threshold)}`,
                `${sx(X_RANGE[1])},${sy(lineAt(l, X_RANGE[1]) + threshold)}`,
                `${sx(X_RANGE[1])},${sy(lineAt(l, X_RANGE[1]) - threshold)}`,
                `${sx(X_RANGE[0])},${sy(lineAt(l, X_RANGE[0]) - threshold)}`,
              ].join(' ')}
              fill={color}
              opacity={0.15}
            />
          );
          const seg = (l: Line, color: string, width: number, dash?: string) => (
            <line
              x1={sx(X_RANGE[0])}
              y1={sy(lineAt(l, X_RANGE[0]))}
              x2={sx(X_RANGE[1])}
              y2={sy(lineAt(l, X_RANGE[1]))}
              stroke={color}
              strokeWidth={width}
              strokeDasharray={dash}
            />
          );
          const candidate = step && !finished ? step.line : null;
          const inBand = candidate
            ? x.map((xi, i) => Math.abs((y[i] as number) - lineAt(candidate, xi)) <= threshold)
            : inlierMask;
          return (
            <g>
              <Axis
                scale={sy}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Consumo de gas (m³ al mes)"
              />
              <Axis
                scale={sx}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Superficie de la vivienda (m²)"
              />
              <g aria-hidden="true">
                {candidate && band(candidate, DATA_COLORS.highlight)}
                {finished && best && band(best, DATA_COLORS.primary)}
                {seg(ols, DATA_COLORS.negative, 2, '6 4')}
                {best && seg(refit ?? best, DATA_COLORS.primary, 3)}
                {candidate && seg(candidate, DATA_COLORS.highlight, 2)}
                {x.map((v, i) => {
                  const picked = step && !finished && (step.pair[0] === i || step.pair[1] === i);
                  return (
                    <circle
                      key={i}
                      cx={sx(v)}
                      cy={sy(y[i] as number)}
                      r={picked ? 7 : 4.5}
                      fill={inBand[i] ? DATA_COLORS.primary : DATA_COLORS.neutral}
                      stroke={picked ? DATA_COLORS.highlight : 'none'}
                      strokeWidth={3}
                      opacity={0.85}
                    />
                  );
                })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada punto es una vivienda; en azul las que quedan dentro de la banda de la recta que se
        evalúa. En cada iteración se eligen dos viviendas al azar (con anillo) y se traza la recta
        que pasa por ellas. Al terminar, la mejor recta se reajusta por mínimos cuadrados usando
        solo sus viviendas dentro de la banda.
      </p>
    </VizFrame>
  );
}
