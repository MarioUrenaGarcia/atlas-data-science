import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { zPower, type Alternative } from '../../../lib/inference/tests.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ALTERNATIVE_OPTIONS, criticalValues, isRejected } from './shared.ts';

const MAX_SAMPLES = 400;
const STEPS_PER_SECOND = 8;
const CURVE_POINTS = 240;
const DOT_ROWS = 14;

const standard = normal(0, 1);

export type Truth = 'nula' | 'alternativa';

interface Sim {
  statistics: number[];
  rejections: number;
}

interface PowerViewProps {
  title: string;
  effect: number;
  n: number;
  alpha: number;
  alternative: Alternative;
  truth: Truth;
  seed: SeedState;
}

/**
 * Sampling distributions of the z statistic under the null and under the
 * alternative. The rejection region has area alpha under the null; its area
 * under the alternative is the power and the rest is beta. Simulated
 * studies drop their statistic on the axis and are counted as correct
 * decisions or as type I or type II errors.
 */
export function PowerView({
  title,
  effect: e0,
  n: n0,
  alpha: a0,
  alternative: t0,
  truth: tr0,
  seed,
}: PowerViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'effect',
        label: 'Efecto estandarizado',
        symbol: 'δ',
        min: -1.5,
        max: 1.5,
        step: 0.05,
        default: e0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 1,
        max: 200,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'alpha',
        label: 'Nivel de significancia',
        symbol: 'α',
        min: 0.005,
        max: 0.2,
        step: 0.005,
        default: a0,
        digits: 3,
      },
      {
        type: 'select',
        key: 'tails',
        label: 'Hipótesis alternativa',
        options: ALTERNATIVE_OPTIONS,
        default: t0,
      },
      {
        type: 'select',
        key: 'truth',
        label: 'Los datos se generan bajo',
        options: [
          { value: 'nula', label: 'La hipótesis nula' },
          { value: 'alternativa', label: 'La hipótesis alternativa' },
        ],
        default: tr0,
      },
    ],
    [e0, n0, a0, t0, tr0],
  );
  const parameters = useParameters(definitions);
  const effect = Number(parameters.values.effect);
  const n = Number(parameters.values.n);
  const alpha = Number(parameters.values.alpha);
  const tails = String(parameters.values.tails) as Alternative;
  const truth = String(parameters.values.truth) as Truth;
  const shift = effect * Math.sqrt(n);
  const crit = criticalValues(alpha, tails);
  const power = zPower(effect, n, alpha, tails);
  const beta = 1 - power;
  const [run, setRun] = useState(0);
  const runKey = `${effect}|${n}|${alpha}|${tails}|${truth}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    statistics: [],
    rejections: 0,
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const fresh: number[] = [];
      let rejections = prev.rejections;
      for (let k = 0; k < count && prev.statistics.length + fresh.length < MAX_SAMPLES; k += 1) {
        const z = g.normal(truth === 'nula' ? 0 : shift, 1);
        fresh.push(z);
        if (isRejected(z, crit, tails)) rejections += 1;
      }
      return { statistics: [...prev.statistics, ...fresh], rejections };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.statistics.length >= MAX_SAMPLES,
  });
  const total = sim.statistics.length;
  const rate = total ? sim.rejections / total : Number.NaN;
  const lo = Math.min(-4, shift - 4);
  const hi = Math.max(4, shift + 4);
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );
  const critTex =
    tails === 'dos-colas'
      ? `|Z| > z_{1-\\alpha/2} = ${formatNumber(crit.upper, 3)}`
      : tails === 'mayor'
        ? `Z > z_{1-\\alpha} = ${formatNumber(crit.upper, 3)}`
        : `Z < -z_{1-\\alpha} = ${formatNumber(crit.lower, 3)}`;
  const header = `Z = \\frac{\\bar{X} - \\mu_0}{\\sigma/\\sqrt{n}},\\quad \\text{rechazar si } ${critTex},\\quad \\delta\\sqrt{n} = ${formatNumber(shift, 2)},\\quad 1 - \\beta = ${formatNumber(power, 3)}`;
  const errorLabel = truth === 'nula' ? 'Errores tipo I' : 'Decisiones correctas (rechazos)';
  const description =
    `Prueba z con efecto ${formatNumber(effect, 2)}, n = ${n}, alfa ${formatNumber(alpha, 3)} y alternativa ${tails}. ` +
    `La potencia es ${formatNumber(power, 3)} y beta ${formatNumber(beta, 3)}. ` +
    `Con datos generados bajo la hipótesis ${truth}, se rechazó en ${sim.rejections} de ${total} estudios simulados.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Valor crítico',
          value:
            tails === 'dos-colas'
              ? `±${formatNumber(crit.upper, 3)}`
              : formatNumber(tails === 'mayor' ? crit.upper : crit.lower, 3),
        },
        { label: 'α (error tipo I)', value: formatNumber(alpha, 3), color: DATA_COLORS.negative },
        { label: 'β (error tipo II)', value: formatNumber(beta, 3), color: DATA_COLORS.neutral },
        { label: 'Potencia 1 - β', value: formatNumber(power, 3), color: DATA_COLORS.tertiary },
        { label: 'Estudios simulados', value: String(total) },
        {
          label: errorLabel,
          value: total ? `${sim.rejections} (${formatNumber(100 * rate, 1)} %)` : '0',
        },
      ]}
      legend={[
        { label: 'Distribución bajo H₀', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Distribución bajo H₁', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'α: rechazo bajo H₀', color: DATA_COLORS.negative },
        { label: 'Potencia: rechazo bajo H₁', color: DATA_COLORS.tertiary },
        { label: 'β: no rechazo bajo H₁', color: DATA_COLORS.neutral },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 20, bottom: 46, left: 52 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const dotZone = box.inner.height * 0.22;
          const y = scaleLinear()
            .domain([0, 0.45])
            .range([box.inner.top + box.inner.height - dotZone, box.inner.top]);
          const base = y(0);
          const area = (center: number, keep: (v: number) => boolean) => {
            const pts = xs.filter(keep);
            if (pts.length < 2) return '';
            return [
              `${x(pts[0] ?? 0)},${base}`,
              ...pts.map((v) => `${x(v)},${y(standard.pdf(v - center))}`),
              `${x(pts[pts.length - 1] ?? 0)},${base}`,
            ].join(' ');
          };
          const rejected = (v: number) => isRejected(v, crit, tails);
          const accepted = (v: number) => !isRejected(v, crit, tails);
          const lowerSide = (v: number) => v <= crit.lower;
          const upperSide = (v: number) => v >= crit.upper;
          const regions = tails === 'dos-colas' ? [lowerSide, upperSide] : [rejected];
          const curve = (center: number) =>
            xs.map((v) => `${x(v)},${y(standard.pdf(v - center))}`).join(' ');
          const rowH = dotZone / DOT_ROWS;
          const counts = new Map<number, number>();
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="Estadístico Z"
              />
              <g aria-hidden="true">
                {regions.map((keep, i) => (
                  <polygon
                    key={`a${i}`}
                    points={area(shift, keep)}
                    fill={DATA_COLORS.tertiary}
                    opacity={0.35}
                  />
                ))}
                <polygon points={area(shift, accepted)} fill={DATA_COLORS.neutral} opacity={0.3} />
                {regions.map((keep, i) => (
                  <polygon
                    key={`b${i}`}
                    points={area(0, keep)}
                    fill={DATA_COLORS.negative}
                    opacity={0.55}
                  />
                ))}
                <polyline
                  points={curve(0)}
                  fill="none"
                  stroke={DATA_COLORS.primary}
                  strokeWidth={2.5}
                />
                <polyline
                  points={curve(shift)}
                  fill="none"
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2.5}
                />
                {[crit.lower, crit.upper]
                  .filter((c) => Number.isFinite(c))
                  .map((c) => (
                    <line
                      key={c}
                      x1={x(c)}
                      x2={x(c)}
                      y1={box.inner.top}
                      y2={box.inner.top + box.inner.height}
                      stroke={DATA_COLORS.text}
                      strokeDasharray="4 3"
                    />
                  ))}
                {sim.statistics.slice(-MAX_SAMPLES).map((z, i) => {
                  const bucket = Math.round(x(z) / 6);
                  const level = counts.get(bucket) ?? 0;
                  counts.set(bucket, level + 1);
                  const cy = box.inner.top + box.inner.height - 4 - (level % DOT_ROWS) * rowH;
                  return (
                    <circle
                      key={i}
                      cx={x(z)}
                      cy={cy}
                      r={2.5}
                      fill={
                        rejected(z)
                          ? truth === 'nula'
                            ? DATA_COLORS.negative
                            : DATA_COLORS.tertiary
                          : truth === 'nula'
                            ? DATA_COLORS.muted
                            : DATA_COLORS.neutral
                      }
                    />
                  );
                })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
