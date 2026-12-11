import { scaleLinear, scaleLog } from 'd3-scale';
import { useMemo, useState } from 'react';
import { standardNormalQuantile } from '../../../lib/distributions/special.ts';
import { twoSamplePower, twoSampleSize } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './PowerAnalysis.module.css';
import { metricSd, type PowerConfig } from './schema.ts';
import { axisTicks, thinTicks } from '../../shared/axisTicks.ts';
import { AxisTitles } from '../../shared/AxisTitles.tsx';

const SWEEP_STEPS = 40;
const STEPS_PER_SECOND = 10;
const CURVE_POINTS = 160;

const normalPdf = (x: number, m: number, s: number) =>
  Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

/** Sampling distributions of the estimated difference under H0 and H1, with α, β and power shaded. */
export function PowerView({ config, title }: { config: PowerConfig; title: string }) {
  const sigma = metricSd(config);
  const proportion = config.tasaBase !== undefined;
  const sides = config.colas ?? 2;
  const nMax = config.nMaximo ?? Math.max(config.n * 4, 100);
  const digits = proportion ? 4 : 2;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Unidades por grupo',
        symbol: 'n',
        min: 2,
        max: nMax,
        step: 1,
        default: config.n,
      },
      {
        type: 'number',
        key: 'efecto',
        label: 'Efecto real',
        symbol: 'δ',
        min: 0,
        max: Math.max(Math.abs(config.efecto) * 3, sigma),
        // A power of ten keeps round effects such as 5 or 0.02 exactly on the slider grid.
        step: 10 ** Math.floor(Math.log10(Math.max(Math.abs(config.efecto), sigma) / 200)),
        default: Math.abs(config.efecto),
        digits,
      },
      {
        type: 'select',
        key: 'alfa',
        label: 'Nivel de significancia',
        options: [
          { value: '0.01', label: 'α = 0.01' },
          { value: '0.05', label: 'α = 0.05' },
          { value: '0.1', label: 'α = 0.10' },
        ],
        default: String(config.alfa),
      },
    ],
    [nMax, config.n, config.efecto, sigma, digits, config.alfa],
  );
  const parameters = useParameters(definitions);
  const nTarget = Number(parameters.values.n);
  const delta = Number(parameters.values.efecto);
  const alpha = Number(parameters.values.alfa);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [sweep, update] = useResettableState<number>(`${nTarget}|${run}`, () =>
    reducedMotion ? SWEEP_STEPS : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(SWEEP_STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sweep >= SWEEP_STEPS,
  });
  const nStart = Math.max(2, Math.round(nTarget / 20));
  const n = Math.round(nStart * (nTarget / nStart) ** (sweep / SWEEP_STEPS));
  const se = sigma * Math.sqrt(2 / n);
  const z = standardNormalQuantile(1 - alpha / sides);
  const crit = z * se;
  const power = twoSamplePower(delta, sigma, n, alpha, sides);
  const needed = delta > 0 ? twoSampleSize(delta, sigma, alpha, 0.8, sides) : Infinity;
  const f = (v: number, d = digits) => formatNumber(v, d);
  const header = `1 - \\beta = P\\Big(Z > z_{1-\\alpha/${sides}} - \\frac{\\delta}{\\sigma\\sqrt{2/n}}\\Big) = P\\Big(Z > ${formatNumber(z, 3)} - \\frac{${f(delta)}}{${f(sigma, 3)}\\sqrt{2/${n}}}\\Big) = ${formatNumber(power, 3)}`;
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const description =
    `Con ${n} unidades por grupo, error estándar ${f(se)} y efecto real ${f(delta)}, la potencia es ${formatNumber(power * 100, 1)} %. ` +
    `Para 80 % de potencia se necesitan ${Number.isFinite(needed) ? needed : 'infinitas'} unidades por grupo.`;
  const lo = Math.min(-4 * se, delta - 4 * se);
  const hi = Math.max(4 * se, delta + 4 * se);
  const xsCurve = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Unidades por grupo', value: String(n) },
        { label: 'Error estándar de la diferencia', value: `${f(se)}${unit}` },
        { label: 'Valor crítico de la diferencia', value: `${f(crit)}${unit}` },
        {
          label: 'Probabilidad de error tipo I (α)',
          value: formatNumber(alpha, 3),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Probabilidad de error tipo II (β)',
          value: formatNumber(1 - power, 3),
          color: DATA_COLORS.neutral,
        },
        {
          label: 'Potencia (1 - β)',
          value: `${formatNumber(power * 100, 1)} %`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'n por grupo para 80 % de potencia',
          value: Number.isFinite(needed) ? String(needed) : 'infinito',
        },
      ]}
      legend={[
        { label: 'Distribución si no hay efecto (H₀)', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Distribución con el efecto real (H₁)',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'α: falso positivo', color: DATA_COLORS.negative },
        { label: 'β: efecto no detectado', color: DATA_COLORS.neutral },
        { label: 'Potencia', color: DATA_COLORS.primary },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.42}
        minHeight={220}
        maxHeight={320}
        margins={{ left: 20, right: 20, bottom: 54, top: 12 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const peak = normalPdf(0, 0, se);
          const y = scaleLinear()
            .domain([0, peak * 1.15])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const area = (m: number, from: number, to: number) => {
            const pts = xsCurve.filter((v) => v >= from && v <= to);
            if (pts.length < 2) return '';
            return (
              `M${x(pts[0] ?? 0)},${y(0)} ` +
              pts.map((v) => `L${x(v)},${y(normalPdf(v, m, se))}`).join(' ') +
              ` L${x(pts[pts.length - 1] ?? 0)},${y(0)} Z`
            );
          };
          const line = (m: number) =>
            xsCurve
              .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(v)},${y(normalPdf(v, m, se))}`)
              .join(' ');
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={axisTicks(box.inner.width, 6)}
              />
              <AxisTitles
                box={box}
                x={`Diferencia estimada entre grupos${unit ? ` (${config.unidad})` : ''}`}
              />
              <path d={area(delta, crit, hi)} fill={DATA_COLORS.primary} fillOpacity={0.3} />
              {sides === 2 && (
                <path d={area(delta, lo, -crit)} fill={DATA_COLORS.primary} fillOpacity={0.3} />
              )}
              <path
                d={area(delta, sides === 2 ? -crit : lo, crit)}
                fill={DATA_COLORS.neutral}
                fillOpacity={0.3}
              />
              <path d={area(0, crit, hi)} fill={DATA_COLORS.negative} fillOpacity={0.5} />
              {sides === 2 && (
                <path d={area(0, lo, -crit)} fill={DATA_COLORS.negative} fillOpacity={0.5} />
              )}
              <path d={line(0)} fill="none" stroke={DATA_COLORS.text} strokeWidth={2} />
              <path d={line(delta)} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2.5} />
              {[crit, ...(sides === 2 ? [-crit] : [])].map((c, i) => (
                <line
                  key={i}
                  x1={x(c)}
                  x2={x(c)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="5 4"
                />
              ))}
              <text x={x(crit) + 4} y={box.inner.top + 12} className={styles.labelMuted}>
                valor crítico
              </text>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label="Potencia según el tamaño de muestra"
        aspect={0.3}
        minHeight={150}
        maxHeight={220}
        margins={{ left: 48, bottom: 54, top: 10, right: 28 }}
      >
        {(box) => {
          const x = scaleLog()
            .domain([2, nMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, 1])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const pts = Array.from({ length: 120 }, (_, i) => 2 * (nMax / 2) ** (i / 119));
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                format={(v) => `${Math.round(v * 100)} %`}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                tickValues={thinTicks(
                  [2, 10, 100, 1000, 10000, 100000].filter((v) => v <= nMax),
                  box.inner.width,
                )}
                format={(v) => formatNumber(v, 0)}
              />
              <AxisTitles box={box} x="Unidades por grupo (escala logarítmica)" />
              <line
                x1={box.inner.left}
                x2={box.inner.left + box.inner.width}
                y1={y(0.8)}
                y2={y(0.8)}
                stroke={DATA_COLORS.muted}
                strokeDasharray="4 3"
              />
              <path
                d={pts
                  .map(
                    (m, i) =>
                      `${i === 0 ? 'M' : 'L'}${x(m)},${y(twoSamplePower(delta, sigma, m, alpha, sides))}`,
                  )
                  .join(' ')}
                fill="none"
                stroke={DATA_COLORS.primary}
                strokeWidth={2.5}
              />
              <circle
                cx={x(n)}
                cy={y(power)}
                r={6}
                fill={DATA_COLORS.highlight}
                stroke={DATA_COLORS.text}
              />
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
