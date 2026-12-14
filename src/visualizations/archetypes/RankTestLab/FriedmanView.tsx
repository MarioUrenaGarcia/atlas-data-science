import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { friedman, kruskalWallis } from '../../../lib/inference/nonparametric.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { NullChart } from './NullChart.tsx';
import styles from './RankTestLab.module.css';

const STEPS_PER_SECOND = 1.5;
const BASE_MS = 520;
const NOISE_MS = 40;
const SIGNALS = ['S1', 'S2', 'S3', 'S4', 'S5'];

interface FriedmanViewProps {
  title: string;
  b: number;
  k: number;
  effect: number;
  blockSpread: number;
  seed: SeedState;
}

/**
 * Reaction times of b drivers to k road-sign designs. Each driver is a block:
 * the times are ranked within the row, so a driver who is slow for every
 * sign does not weigh more than the rest. Friedman's Q compares the column
 * rank sums; Kruskal-Wallis on the same numbers ignores the blocks.
 */
export function FriedmanView({
  title,
  b: b0,
  k: k0,
  effect: e0,
  blockSpread: s0,
  seed,
}: FriedmanViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'b',
        label: 'Conductores (bloques)',
        symbol: 'b',
        min: 3,
        max: 10,
        step: 1,
        default: b0,
      },
      {
        type: 'number',
        key: 'k',
        label: 'Diseños de señal (tratamientos)',
        symbol: 'k',
        min: 3,
        max: 5,
        step: 1,
        default: k0,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Diferencia entre la primera y la última señal',
        symbol: 'δ',
        unit: 'ms',
        min: -120,
        max: 120,
        step: 5,
        default: e0 * NOISE_MS,
      },
      {
        type: 'number',
        key: 'blockSpread',
        label: 'Diferencias entre conductores (desviación)',
        symbol: 'σ_b',
        unit: 'ms',
        min: 0,
        max: 400,
        step: 10,
        default: s0 * NOISE_MS,
      },
    ],
    [b0, k0, e0, s0],
  );
  const parameters = useParameters(definitions);
  const b = Number(parameters.values.b);
  const k = Number(parameters.values.k);
  const effect = Number(parameters.values.effect);
  const blockSpread = Number(parameters.values.blockSpread);

  const table = useMemo(() => {
    const g = new Random(seed.seed);
    return Array.from({ length: b }, () => {
      const driver = g.normal(0, blockSpread);
      return Array.from({ length: k }, (_, j) =>
        Math.round(BASE_MS + driver + (effect * j) / (k - 1) + g.normal(0, NOISE_MS)),
      );
    });
  }, [seed.seed, b, k, effect, blockSpread]);
  const result = friedman(table);
  const columns = Array.from({ length: k }, (_, j) => table.map((row) => row[j] as number));
  const ignoring = kruskalWallis(columns);

  const { index: shown, playback } = useStepTimeline({
    count: b + 2,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${b}|${k}|${effect}|${blockSpread}`,
  });
  const rowsRanked = Math.min(shown, b);
  const sumsShown = shown >= b + 1;
  const finished = shown >= b + 2;
  const partialSums = Array.from({ length: k }, (_, j) =>
    result.withinRanks.slice(0, rowsRanked).reduce((s, row) => s + (row[j] as number), 0),
  );

  let header: string;
  if (shown === 0) {
    header = `\\text{cada conductor ordena sus } k = ${k} \\text{ tiempos: rangos de 1 a } ${k} \\text{ dentro de la fila}`;
  } else if (!sumsShown) {
    const row = result.withinRanks[rowsRanked - 1] as number[];
    header = `\\text{conductor } ${rowsRanked}:\\ ${row.map((r, j) => `r_{${rowsRanked}${j + 1}} = ${formatNumber(r, 1)}`).join(',\\ ')}`;
  } else if (!finished) {
    header =
      result.rankSums.map((r, j) => `R_{${j + 1}} = ${formatNumber(r, 1)}`).join(',\\ ') +
      `\\quad \\text{(si no hay efecto, cada } R_j \\approx ${formatNumber((b * (k + 1)) / 2, 1)})`;
  } else {
    header = `Q = \\frac{12}{bk(k+1)}\\sum_j R_j^2 - 3b(k+1) = ${formatNumber(result.statistic, 2)},\\quad p = ${formatNumber(result.pValue, 4)}`;
  }
  const description =
    `${b} conductores y ${k} señales; ${rowsRanked} filas ya tienen rangos. ` +
    (finished
      ? `Q de Friedman = ${formatNumber(result.statistic, 2)}, valor p ${formatNumber(result.pValue, 4)}; Kruskal-Wallis sin bloques da valor p ${formatNumber(ignoring.pValue, 4)}.`
      : 'La prueba se calcula al terminar.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...partialSums.map((s, j) => ({
          label: `Suma de rangos de ${SIGNALS[j]}`,
          value: formatNumber(s, 1),
          color: seriesColor(j),
        })),
        {
          label: 'Q de Friedman',
          value: finished ? formatNumber(result.statistic, 2) : 'pendiente',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Valor p de Friedman (χ²)',
          value: finished ? formatNumber(result.pValue, 4) : 'pendiente',
          color: DATA_COLORS.negative,
        },
        {
          label: 'Valor p de Kruskal-Wallis ignorando los bloques',
          value: finished ? formatNumber(ignoring.pValue, 4) : 'pendiente',
        },
      ]}
      legend={[
        ...Array.from({ length: k }, (_, j) => ({
          label: `Señal ${SIGNALS[j]}`,
          color: seriesColor(j),
          shape: 'square' as const,
        })),
        { label: 'Fila que se ordena ahora', color: DATA_COLORS.highlight, shape: 'ring' },
      ]}
      description={description}
      dataTable={{
        caption: 'Tiempos de reacción (ms) y rangos dentro de cada conductor',
        columns: ['Conductor', ...SIGNALS.slice(0, k).map((s) => `${s} (ms, rango)`)],
        rows: table.map((row, i) => [
          i + 1,
          ...row.map((v, j) =>
            i < rowsRanked
              ? `${v} (${formatNumber(result.withinRanks[i]?.[j] as number, 1)})`
              : String(v),
          ),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Tabla de ${b} conductores por ${k} señales con sus rangos`}
          aspect={0.9}
          minHeight={240}
          maxHeight={420}
          margins={{ top: 26, right: 8, bottom: 8, left: 78 }}
        >
          {(box) => {
            const x = scaleBand<number>()
              .domain(Array.from({ length: k }, (_, j) => j))
              .range([box.inner.left, box.inner.left + box.inner.width])
              .padding(0.08);
            const y = scaleBand<number>()
              .domain(Array.from({ length: b }, (_, i) => i))
              .range([box.inner.top, box.inner.top + box.inner.height])
              .padding(0.08);
            return (
              <g>
                {Array.from({ length: k }, (_, j) => (
                  <text
                    key={j}
                    x={(x(j) ?? 0) + x.bandwidth() / 2}
                    y={box.inner.top - 8}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {`Señal ${SIGNALS[j]}`}
                  </text>
                ))}
                {table.map((row, i) => (
                  <g key={i}>
                    <text
                      x={box.inner.left - 8}
                      y={(y(i) ?? 0) + y.bandwidth() / 2}
                      dy="0.35em"
                      textAnchor="end"
                      className={styles.chartLabel}
                    >
                      {`Conductor ${i + 1}`}
                    </text>
                    {i === rowsRanked - 1 && !sumsShown && (
                      <rect
                        x={box.inner.left - 2}
                        y={(y(i) ?? 0) - 2}
                        width={box.inner.width + 4}
                        height={y.bandwidth() + 4}
                        fill="none"
                        stroke={DATA_COLORS.highlight}
                        strokeWidth={3}
                        rx={4}
                      />
                    )}
                    {row.map((v, j) => {
                      const ranked = i < rowsRanked;
                      const r = result.withinRanks[i]?.[j] as number;
                      return (
                        <g key={j}>
                          <rect
                            x={x(j)}
                            y={y(i)}
                            width={x.bandwidth()}
                            height={y.bandwidth()}
                            rx={3}
                            fill={ranked ? seriesColor(j) : DATA_COLORS.grid}
                            opacity={ranked ? 0.2 + (0.6 * (r - 1)) / Math.max(1, k - 1) : 0.4}
                          />
                          <text
                            x={(x(j) ?? 0) + x.bandwidth() / 2}
                            y={(y(i) ?? 0) + y.bandwidth() / 2}
                            dy="0.35em"
                            textAnchor="middle"
                            className={styles.valueLabel}
                          >
                            {ranked ? `${v} | ${formatNumber(r, 1)}` : String(v)}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                ))}
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label="Suma de rangos de cada señal"
          aspect={0.9}
          minHeight={240}
          maxHeight={420}
          margins={{ top: 26, right: 12, bottom: 46, left: 56 }}
        >
          {(box) => {
            const bottom = box.inner.top + box.inner.height;
            const x = scaleBand<number>()
              .domain(Array.from({ length: k }, (_, j) => j))
              .range([box.inner.left, box.inner.left + box.inner.width])
              .padding(0.25);
            const y = scaleLinear()
              .domain([0, b * k])
              .range([bottom, box.inner.top]);
            const expected = (rowsRanked * (k + 1)) / 2;
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Suma de rangos R_j"
                />
                {Array.from({ length: k }, (_, j) => (
                  <text
                    key={j}
                    x={(x(j) ?? 0) + x.bandwidth() / 2}
                    y={bottom + 18}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {SIGNALS[j]}
                  </text>
                ))}
                <g aria-hidden="true">
                  {partialSums.map((s, j) => (
                    <rect
                      key={j}
                      x={x(j)}
                      width={x.bandwidth()}
                      y={y(s)}
                      height={bottom - y(s)}
                      fill={seriesColor(j)}
                    />
                  ))}
                  {rowsRanked > 0 && (
                    <>
                      <line
                        x1={box.inner.left}
                        x2={box.inner.left + box.inner.width}
                        y1={y(expected)}
                        y2={y(expected)}
                        stroke={DATA_COLORS.text}
                        strokeDasharray="5 4"
                      />
                      <text
                        x={box.inner.left + box.inner.width}
                        y={box.inner.top - 10}
                        textAnchor="end"
                        className={styles.chartLabel}
                      >
                        {`punteada, sin efecto: ${formatNumber(expected, 1)}`}
                      </text>
                    </>
                  )}
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
      <p className={styles.note}>
        Izquierda: tiempo de reacción en milisegundos y, tras la barra vertical, su rango dentro de
        la fila del conductor (1 = la señal a la que reaccionó más rápido). Derecha: suma de rangos
        de cada señal; la línea punteada es lo que se espera si las señales son equivalentes.
      </p>
      <NullChart
        law={{ kind: 'chi2', degrees: k - 1 }}
        observed={finished ? result.statistic : null}
        xLabel={`Q (referencia χ² con ${k - 1} grados de libertad)`}
        name="Q"
        label={`Ley aproximada de Q bajo la hipótesis nula: ji cuadrada con ${k - 1} grados de libertad`}
        note="Curva: densidad de la ji cuadrada que aproxima la ley de Q cuando las señales no difieren. El área roja a la derecha del valor observado es el valor p."
      />
    </VizFrame>
  );
}
