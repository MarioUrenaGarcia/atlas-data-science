import { scaleLinear, scaleLog } from 'd3-scale';
import { useMemo, useState } from 'react';
import { standardNormalQuantile } from '../../../lib/distributions/special.ts';
import { minimumDetectableEffect } from '../../../lib/experiments/index.ts';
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
import { metricSd, type MdeConfig } from './schema.ts';
import { AxisTitles } from '../../shared/AxisTitles.tsx';
import { thinTicks } from '../../shared/axisTicks.ts';

const SWEEP_STEPS = 40;
const STEPS_PER_SECOND = 10;

/** Minimum detectable effect as a function of the sample size per group. */
export function MdeView({ config, title }: { config: MdeConfig; title: string }) {
  const proportion = config.tasaBase !== undefined;
  const nMax = config.nMaximo ?? config.n * 10;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Unidades por grupo',
        symbol: 'n',
        min: 10,
        max: nMax,
        step: 10,
        default: config.n,
      },
      ...(proportion
        ? [
            {
              type: 'number' as const,
              key: 'p',
              label: 'Tasa base',
              symbol: 'p',
              min: 0.005,
              max: 0.5,
              step: 0.005,
              default: config.tasaBase ?? 0.1,
              digits: 3,
            },
          ]
        : []),
      {
        type: 'select',
        key: 'potencia',
        label: 'Potencia',
        options: [
          { value: '0.8', label: '80 %' },
          { value: '0.9', label: '90 %' },
        ],
        default: String(config.potencia),
      },
    ],
    [nMax, config.n, proportion, config.tasaBase, config.potencia],
  );
  const parameters = useParameters(definitions);
  const nTarget = Number(parameters.values.n);
  const p = Number(parameters.values.p ?? config.tasaBase ?? 0);
  const power = Number(parameters.values.potencia);
  const sigma = proportion ? Math.sqrt(p * (1 - p)) : metricSd(config);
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
  const nStart = Math.max(10, Math.round(nTarget / 30));
  const n = Math.round(nStart * (nTarget / nStart) ** (sweep / SWEEP_STEPS));
  const mde = minimumDetectableEffect(sigma, n, config.alfa, power);
  const za = standardNormalQuantile(1 - config.alfa / 2);
  const zb = standardNormalQuantile(power);
  const digits = proportion ? 4 : 2;
  const f = (v: number, d = digits) => formatNumber(v, d);
  const relative = proportion && p > 0 ? mde / p : Number.NaN;
  const header = `\\text{EMD} = (z_{1-\\alpha/2} + z_{1-\\beta})\\,\\sigma\\sqrt{2/n} = (${formatNumber(za, 3)} + ${formatNumber(zb, 3)}) \\cdot ${f(sigma, 3)}\\sqrt{2/${n}} = ${f(mde)}`;
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const description =
    `Con ${n} unidades por grupo el efecto mínimo detectable es ${f(mde)}${unit}` +
    (proportion
      ? `, ${formatNumber(relative * 100, 1)} % relativo a la tasa base de ${formatNumber(p * 100, 1)} %.`
      : '.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Unidades por grupo', value: formatNumber(n, 0) },
        { label: 'Desviación estándar de la métrica', value: f(sigma, 4) },
        {
          label: 'Efecto mínimo detectable absoluto',
          value: `${f(mde)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        ...(proportion
          ? [
              {
                label: 'Efecto mínimo detectable relativo',
                value: `${formatNumber(relative * 100, 1)} %`,
              },
            ]
          : []),
        {
          label: 'Para detectar la mitad se necesita',
          value: `${formatNumber(4 * n, 0)} por grupo`,
        },
      ]}
      legend={[
        { label: 'Efecto mínimo detectable', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Tamaño elegido', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        Efectos más pequeños que la curva pasan inadvertidos con frecuencia mayor a la tolerada
      </p>
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={360}
        margins={{ left: 74, bottom: 54, top: 12, right: 28 }}
      >
        {(box) => {
          const x = scaleLog()
            .domain([10, nMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const top = minimumDetectableEffect(sigma, 10, config.alfa, power);
          const y = scaleLinear()
            .domain([0, top])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const pts = Array.from({ length: 140 }, (_, i) => 10 * (nMax / 10) ** (i / 139));
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                format={(v) => formatNumber(v, proportion ? 3 : 1)}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                tickValues={thinTicks(
                  [10, 100, 1000, 10000, 100000, 1000000].filter((v) => v <= nMax),
                  box.inner.width,
                )}
                format={(v) => formatNumber(v, 0)}
              />
              <AxisTitles
                box={box}
                y={`Efecto mínimo detectable${unit ? ` (${config.unidad})` : ''}`}
                x="Unidades por grupo (escala logarítmica)"
              />
              <path
                d={
                  `M${x(10)},${y(top)} ` +
                  pts
                    .map(
                      (m) => `L${x(m)},${y(minimumDetectableEffect(sigma, m, config.alfa, power))}`,
                    )
                    .join(' ') +
                  ` L${x(nMax)},${y(top)} Z`
                }
                fill={DATA_COLORS.neutral}
                fillOpacity={0.08}
              />
              <path
                d={pts
                  .map(
                    (m, i) =>
                      `${i === 0 ? 'M' : 'L'}${x(m)},${y(minimumDetectableEffect(sigma, m, config.alfa, power))}`,
                  )
                  .join(' ')}
                fill="none"
                stroke={DATA_COLORS.primary}
                strokeWidth={2.5}
              />
              <line
                x1={x(n)}
                x2={x(n)}
                y1={y(mde)}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.highlight}
                strokeDasharray="4 3"
              />
              <circle
                cx={x(n)}
                cy={y(mde)}
                r={7}
                fill={DATA_COLORS.highlight}
                stroke={DATA_COLORS.text}
              />
              <text
                x={x(n) + 10}
                y={y(mde) - 10}
                className={styles.label}
              >{`EMD = ${f(mde)}`}</text>
              <text
                x={x(nMax) - 6}
                y={box.inner.top + 14}
                textAnchor="end"
                className={styles.labelMuted}
              >
                zona sombreada: efectos detectables
              </text>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
