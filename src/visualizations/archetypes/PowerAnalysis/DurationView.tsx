import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { experimentDays, twoSampleSize } from '../../../lib/experiments/index.ts';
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
import { metricSd, type DurationConfig } from './schema.ts';
import { axisTicks } from '../../shared/axisTicks.ts';
import { AxisTitles } from '../../shared/AxisTitles.tsx';

const DAYS_PER_SECOND = 4;
const DAY_NAMES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Days of traffic needed to reach the sample size of an experiment, rounded up to whole weeks. */
export function DurationView({ config, title }: { config: DurationConfig; title: string }) {
  const proportion = config.tasaBase !== undefined;
  const sigma = metricSd(config);
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'efecto',
        label: 'Efecto mínimo que se quiere detectar',
        symbol: 'δ',
        min: config.efecto / 4,
        max: config.efecto * 3,
        step: config.efecto / 40,
        default: config.efecto,
        digits: proportion ? 4 : 2,
      },
      {
        type: 'number',
        key: 'asignacion',
        label: 'Fracción del tráfico en el experimento',
        min: 0.05,
        max: 1,
        step: 0.05,
        default: config.asignacion,
        digits: 2,
      },
    ],
    [config.efecto, proportion, config.asignacion],
  );
  const parameters = useParameters(definitions);
  const delta = Number(parameters.values.efecto);
  const allocation = Number(parameters.values.asignacion);
  const arms = config.variantes ?? 2;
  const n = twoSampleSize(delta, sigma, config.alfa, config.potencia);
  const days = experimentDays(n, config.traficoDiario, allocation, arms);
  const weeks = Math.max(1, Math.ceil(days / 7));
  const totalDays = weeks * 7;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [day, update] = useResettableState<number>(`${delta}|${allocation}|${run}`, () =>
    reducedMotion ? totalDays : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(totalDays, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: Math.max(DAYS_PER_SECOND, totalDays / 10),
    done: day >= totalDays,
  });
  const perDay = (config.traficoDiario * allocation) / arms;
  const accumulated = Math.round(perDay * day);
  const f = (v: number) => formatNumber(v, 0);
  const header = `\\text{días} = \\left\\lceil \\frac{${arms}\\,n}{\\text{tráfico} \\times \\text{fracción}} \\right\\rceil = \\left\\lceil \\frac{${arms} \\cdot ${n}}{${config.traficoDiario} \\cdot ${formatNumber(allocation, 2)}} \\right\\rceil = ${days} \\Rightarrow ${weeks}\\ \\text{semana${weeks === 1 ? '' : 's'}}`;
  const description =
    `Se necesitan ${n} usuarios por variante para detectar ${formatNumber(delta, proportion ? 4 : 2)} con ${formatNumber(config.potencia * 100, 0)} % de potencia. ` +
    `Con ${config.traficoDiario} usuarios diarios y ${formatNumber(allocation * 100, 0)} % del tráfico en el experimento se requieren ${days} días, que se redondean a ${weeks} semanas completas. Día ${day}: ${accumulated} por variante.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Usuarios necesarios por variante', value: f(n), color: DATA_COLORS.highlight },
        { label: 'Usuarios por variante por día', value: f(perDay) },
        { label: 'Días necesarios', value: String(days) },
        {
          label: 'Duración en semanas completas',
          value: String(weeks),
          color: DATA_COLORS.primary,
        },
        { label: 'Día actual', value: `${day} de ${totalDays}` },
        { label: 'Acumulados por variante', value: f(accumulated) },
      ]}
      legend={[
        { label: 'Usuarios acumulados por variante', color: DATA_COLORS.primary },
        { label: 'Meta de tamaño de muestra', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Fin de semana', color: DATA_COLORS.neutral },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        Se completan semanas enteras para que cada día de la semana pese lo mismo en ambas variantes
      </p>
      <ChartSvg
        label={description}
        aspect={0.45}
        minHeight={220}
        maxHeight={330}
        margins={{ left: 74, bottom: 54, top: 12, right: 28 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, totalDays])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const yMax = Math.max(n, perDay * totalDays) * 1.1;
          const y = scaleLinear()
            .domain([0, yMax])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const bw = box.inner.width / totalDays;
          return (
            <g>
              {Array.from({ length: totalDays }, (_, d) =>
                d % 7 >= 5 ? (
                  <rect
                    key={`w${d}`}
                    x={x(d)}
                    y={box.inner.top}
                    width={bw}
                    height={box.inner.height}
                    fill={DATA_COLORS.neutral}
                    fillOpacity={0.1}
                  />
                ) : null,
              )}
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                format={(v) => formatNumber(v, 0)}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={axisTicks(box.inner.width, Math.min(8, weeks + 1))}
              />
              <AxisTitles box={box} y="Usuarios por variante" x="Días desde el inicio" />
              {Array.from({ length: day }, (_, d) => (
                <rect
                  key={d}
                  x={x(d) + 0.5}
                  y={y(perDay * (d + 1))}
                  width={Math.max(0.5, bw - 1)}
                  height={y(0) - y(perDay * (d + 1))}
                  fill={DATA_COLORS.primary}
                  fillOpacity={perDay * (d + 1) >= n ? 0.9 : 0.5}
                />
              ))}
              <line
                x1={box.inner.left}
                x2={box.inner.left + box.inner.width}
                y1={y(n)}
                y2={y(n)}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2.5}
                strokeDasharray="6 4"
              />
              <text
                x={box.inner.left + 6}
                y={y(n) - 6}
                className={styles.label}
              >{`meta: ${f(n)}`}</text>
              {bw >= 14 &&
                Array.from({ length: totalDays }, (_, d) => (
                  <text
                    key={`n${d}`}
                    x={x(d) + bw / 2}
                    y={box.inner.top + 10}
                    textAnchor="middle"
                    className={styles.labelMuted}
                  >
                    {DAY_NAMES[d % 7]}
                  </text>
                ))}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
