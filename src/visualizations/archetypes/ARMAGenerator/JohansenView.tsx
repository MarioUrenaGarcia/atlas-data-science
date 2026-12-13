import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { johansenTest } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const K = 3;
/** Drift of the common walks: the trace test uses an unrestricted constant, which assumes trending levels. */
const DRIFT = 0.2;
const COLORS = [DATA_COLORS.primary, DATA_COLORS.secondary, DATA_COLORS.tertiary];

/**
 * Three I(1) series built from 3 - r common random walks with drift plus stationary
 * AR(1) deviations, so that they have r cointegrating relations:
 * r = 0 independent walks; r = 1 y3 - y1 - y2 stationary; r = 2 one shared walk.
 */
function simulateSystem(rank: number, n: number, random: Random): number[][] {
  const walks = [0, 0, 0];
  const u = [0, 0, 0];
  const out: number[][] = [];
  for (let t = 0; t < n; t += 1) {
    for (let i = 0; i < K; i += 1) {
      walks[i] = (walks[i] ?? 0) + DRIFT + random.normal(0, 1);
      u[i] = 0.5 * (u[i] ?? 0) + random.normal(0, 1);
    }
    const [w1 = 0, w2 = 0, w3 = 0] = walks;
    const [u1 = 0, u2 = 0, u3 = 0] = u;
    if (rank === 0) out.push([w1, w2, w3]);
    else if (rank === 1) out.push([w1 + u1, w2 + u2, w1 + w2 + u3]);
    else out.push([w1 + u1, w1 + u2, w1 + u3]);
  }
  return out;
}

/**
 * Johansen trace test on three series with a chosen number of cointegrating
 * relations: the estimated eigenvalues appear as bars and the trace tests
 * run one per step, r = 0, 1, 2, until one does not reject.
 */
export function JohansenView({
  title,
  rank: rank0,
  length,
  seed: seed0,
}: {
  title: string;
  rank: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'rango',
      label: 'Relaciones de cointegración verdaderas',
      options: [
        { value: '0', label: 'ninguna' },
        { value: '1', label: 'una' },
        { value: '2', label: 'dos' },
      ],
      default: String(rank0),
    },
    {
      type: 'number',
      key: 'n',
      label: 'Número de observaciones',
      min: 50,
      max: 1000,
      step: 50,
      default: length,
      symbol: 'T',
    },
  ];
  const parameters = useParameters(definitions);
  const rank = Number(parameters.values.rango);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => simulateSystem(rank, n, new Random(seed.seed)),
    [rank, n, seed.seed],
  );
  const result = useMemo(() => johansenTest(series, 1), [series]);
  const firstAccept = result.trace.findIndex((v, r) => v < (result.critical5[r] ?? Infinity));
  const chosen = firstAccept === -1 ? K : firstAccept;
  const { index, playback } = useStepTimeline({
    count: K + 1,
    labels: ['Series', 'Valores propios', 'Prueba de r = 0', 'Prueba de r ≤ 1', 'Prueba de r ≤ 2'],
    rate: 0.7,
    resetKey: `${seed.seed}|${rank}|${n}`,
  });
  const tested = Math.max(0, Math.min(index - 1, chosen + 1));
  const g = (v: number, d = 3) => formatNumber(v, d);
  const r = index - 2;
  const tex =
    index === 0
      ? `\\text{${K} series con } ${rank} \\text{ relaciones de cointegración}`
      : index === 1
        ? `\\hat{\\lambda} = ${result.eigenvalues.map((v) => g(v)).join(',\\ ')}`
        : `\\lambda_{\\text{traza}}(${r}) = -T\\sum_{i>${r}}\\log(1 - \\hat{\\lambda}_i) = ${g(result.trace[r] ?? 0, 2)}\\ ${(result.trace[r] ?? 0) > (result.critical5[r] ?? 0) ? '>' : '<'}\\ ${g(result.critical5[r] ?? 0, 2)}`;
  const description =
    `${K} series con ${rank} relaciones de cointegración verdaderas y T = ${n}. Valores propios ${result.eigenvalues.map((v) => g(v)).join(', ')}. ` +
    result.trace
      .map((v, i) => `Traza para r ≤ ${i}: ${g(v, 2)} frente a ${g(result.critical5[i] ?? 0, 2)}`)
      .join('; ') +
    `. Rango elegido: ${chosen}.`;
  const all = series.flat();

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...result.trace.map((v, i) => ({
          label: `Traza para r ≤ ${i} (crítico ${g(result.critical5[i] ?? 0, 2)})`,
          value:
            index >= i + 2
              ? `${g(v, 2)}: ${v > (result.critical5[i] ?? Infinity) ? 'se rechaza' : 'no se rechaza'}`
              : 'pendiente',
          color: COLORS[i],
        })),
        {
          label: 'Rango elegido',
          value: index >= Math.min(K + 1, chosen + 2) ? String(chosen) : 'al terminar',
          color: DATA_COLORS.highlight,
        },
        { label: 'Rango verdadero', value: String(rank) },
      ]}
      legend={[
        { label: 'y₁', color: COLORS[0] ?? DATA_COLORS.primary, shape: 'line' },
        { label: 'y₂', color: COLORS[1] ?? DATA_COLORS.secondary, shape: 'line' },
        { label: 'y₃', color: COLORS[2] ?? DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Prueba que rechaza', color: DATA_COLORS.highlight, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Prueba de la traza',
        columns: ['r', 'valor propio', 'traza', 'crítico 5 %'],
        rows: result.trace.map((v, i) => [
          i,
          g(result.eigenvalues[i] ?? 0),
          g(v, 2),
          g(result.critical5[i] ?? 0, 2),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Las tres series"
        series={[0, 1, 2].map((i) => ({
          points: series.map((v, t) => ({ x: t + 1, y: v[i] ?? 0 })),
          color: COLORS[i] ?? DATA_COLORS.primary,
          width: 1.1,
        }))}
        xDomain={[1, n]}
        yDomain={[Math.min(...all) - 1, Math.max(...all) + 1]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.28}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Valores propios estimados</p>
          <ChartSvg
            label="Valores propios"
            aspect={0.7}
            minHeight={180}
            maxHeight={260}
            margins={{ left: 52, bottom: 46 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleBand<number>()
                .domain([1, 2, 3])
                .range([left, left + width])
                .padding(0.35);
              const y = scaleLinear()
                .domain([0, Math.max(0.2, ...result.eigenvalues) * 1.1])
                .range([top + height, top]);
              return (
                <>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={left}
                    gridLength={width}
                    ticks={4}
                    label="λ"
                  />
                  {result.eigenvalues.map((v, i) => (
                    <g key={i}>
                      {index >= 1 && (
                        <rect
                          x={x(i + 1)}
                          width={x.bandwidth()}
                          y={y(v)}
                          height={top + height - y(v)}
                          fill={DATA_COLORS.primary}
                        />
                      )}
                      <text
                        x={(x(i + 1) ?? 0) + x.bandwidth() / 2}
                        y={top + height + 18}
                        textAnchor="middle"
                        fontSize={12}
                        fill={DATA_COLORS.text}
                      >
                        {`λ${['₁', '₂', '₃'][i]}`}
                      </text>
                    </g>
                  ))}
                </>
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>Trazas contra valores críticos al 5 %</p>
          <ChartSvg
            label="Estadísticos de la traza"
            aspect={0.7}
            minHeight={180}
            maxHeight={260}
            margins={{ left: 52, bottom: 46 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleBand<number>()
                .domain([0, 1, 2])
                .range([left, left + width])
                .padding(0.35);
              const y = scaleLinear()
                .domain([0, Math.max(...result.trace, ...result.critical5) * 1.1])
                .range([top + height, top]);
              return (
                <>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={left}
                    gridLength={width}
                    ticks={4}
                    label="traza"
                  />
                  {result.trace.map((v, i) => {
                    const crit = result.critical5[i] ?? 0;
                    const shown = i < tested;
                    return (
                      <g key={i}>
                        {shown && (
                          <rect
                            x={x(i)}
                            width={x.bandwidth()}
                            y={y(v)}
                            height={top + height - y(v)}
                            fill={v > crit ? DATA_COLORS.highlight : DATA_COLORS.muted}
                          />
                        )}
                        <line
                          x1={(x(i) ?? 0) - 4}
                          x2={(x(i) ?? 0) + x.bandwidth() + 4}
                          y1={y(crit)}
                          y2={y(crit)}
                          stroke={DATA_COLORS.negative}
                          strokeWidth={2}
                          strokeDasharray="5 3"
                        />
                        <text
                          x={(x(i) ?? 0) + x.bandwidth() / 2}
                          y={top + height + 18}
                          textAnchor="middle"
                          fontSize={12}
                          fill={DATA_COLORS.text}
                        >
                          {`r ≤ ${i}`}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            }}
          </ChartSvg>
        </div>
      </div>
    </VizFrame>
  );
}
