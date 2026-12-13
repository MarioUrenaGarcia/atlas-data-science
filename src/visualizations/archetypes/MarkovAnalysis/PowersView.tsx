import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { matrixPower } from '../../../lib/stochastic/markovMixing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { chainSelect, chosenChain } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const CELLS_PER_SECOND = 0.8;
const MAX_POWER = 8;

const format3 = (value: number) => (Number.isNaN(value) ? '-' : value.toFixed(3));

interface LayeredPathsProps {
  states: readonly string[];
  from: number;
  to: number;
  first: readonly number[];
  second: readonly number[];
  m: number;
  n: number;
}

/** Every route i, k, j drawn as two arrows whose width is the probability of each leg. */
function LayeredPaths({ states, from, to, first, second, m, n }: LayeredPathsProps) {
  const size = states.length;
  return (
    <ChartSvg
      label={`Caminos de ${states[from]} a ${states[to]} pasando por cada estado intermedio`}
      aspect={0.42}
      minHeight={170}
      maxHeight={280}
      margins={{ top: 26, right: 12, bottom: 8, left: 12 }}
    >
      {(box) => {
        const left = box.inner.left + 34;
        const right = box.inner.left + box.inner.width - 34;
        const middle = (left + right) / 2;
        const top = box.inner.top + 12;
        const height = box.inner.height - 24;
        const yOf = (k: number) => top + (size === 1 ? height / 2 : (height * k) / (size - 1));
        const cy = top + height / 2;
        return (
          <>
            <text
              x={(left + middle) / 2}
              y={box.inner.top - 10}
              textAnchor="middle"
              className={svgStyles.labelMuted}
            >
              {`${m} paso${m === 1 ? '' : 's'}`}
            </text>
            <text
              x={(middle + right) / 2}
              y={box.inner.top - 10}
              textAnchor="middle"
              className={svgStyles.labelMuted}
            >
              {`${n} paso${n === 1 ? '' : 's'}`}
            </text>
            {states.map((state, k) => {
              const a = first[k] ?? 0;
              const b = second[k] ?? 0;
              const active = a * b > 1e-12;
              return (
                <g key={`${state}-${k}`} aria-hidden="true">
                  <line
                    x1={left}
                    y1={cy}
                    x2={middle}
                    y2={yOf(k)}
                    stroke={DATA_COLORS.primary}
                    strokeWidth={0.5 + a * 9}
                    strokeOpacity={active ? 0.75 : 0.2}
                  />
                  <line
                    x1={middle}
                    y1={yOf(k)}
                    x2={right}
                    y2={cy}
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={0.5 + b * 9}
                    strokeOpacity={active ? 0.75 : 0.2}
                  />
                  <text
                    x={(left + middle) / 2}
                    y={(cy + yOf(k)) / 2 - 4}
                    textAnchor="middle"
                    className={svgStyles.labelMuted}
                    paintOrder="stroke"
                    stroke="var(--color-surface)"
                    strokeWidth={3}
                  >
                    {a.toFixed(2)}
                  </text>
                  <text
                    x={(middle + right) / 2}
                    y={(cy + yOf(k)) / 2 - 4}
                    textAnchor="middle"
                    className={svgStyles.labelMuted}
                    paintOrder="stroke"
                    stroke="var(--color-surface)"
                    strokeWidth={3}
                  >
                    {b.toFixed(2)}
                  </text>
                  <circle
                    cx={middle}
                    cy={yOf(k)}
                    r={12}
                    fill="var(--color-surface)"
                    stroke={DATA_COLORS.muted}
                    strokeWidth={1.5}
                  />
                  <text
                    x={middle}
                    y={yOf(k)}
                    dy="0.34em"
                    textAnchor="middle"
                    className={svgStyles.label}
                    style={{ fontSize: '10px' }}
                  >
                    {state.slice(0, 3)}
                  </text>
                </g>
              );
            })}
            {[
              { x: left, name: states[from] ?? '' },
              { x: right, name: states[to] ?? '' },
            ].map((node, index) => (
              <g key={index} aria-hidden="true">
                <circle
                  cx={node.x}
                  cy={cy}
                  r={16}
                  fill="var(--color-surface)"
                  stroke={DATA_COLORS.text}
                  strokeWidth={2}
                />
                <text
                  x={node.x}
                  y={cy}
                  dy="0.34em"
                  textAnchor="middle"
                  className={svgStyles.label}
                  style={{ fontSize: '10px' }}
                >
                  {node.name.slice(0, 4)}
                </text>
              </g>
            ))}
          </>
        );
      }}
    </ChartSvg>
  );
}

interface PowersViewProps {
  config: ModeConfig<'potencias'>;
  title: string;
}

/**
 * Chapman-Kolmogorov equations computed entry by entry: row i of P^m times
 * column j of P^n gives entry (i, j) of P^(m+n). Each intermediate state k
 * contributes the probability of going i to k in m steps and then k to j in
 * n steps.
 */
export function PowersView({ config, title }: PowersViewProps) {
  const states = config.estados;
  const size = states.length;
  const definitions = useMemo(
    () => [
      ...chainSelect(config),
      {
        type: 'number' as const,
        key: 'm',
        label: 'Primer tramo',
        symbol: 'm',
        min: 1,
        max: MAX_POWER,
        step: 1,
        default: config.m ?? 1,
      },
      {
        type: 'number' as const,
        key: 'n',
        label: 'Segundo tramo',
        symbol: 'n',
        min: 1,
        max: MAX_POWER,
        step: 1,
        default: config.n ?? 2,
      },
    ],
    [config],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string>;
  const m = Number(values.m ?? 1);
  const n = Number(values.n ?? 2);
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const first = useMemo(() => matrixPower(transition, m), [transition, m]);
  const second = useMemo(() => matrixPower(transition, n), [transition, n]);
  const product = useMemo(() => matrixPower(transition, m + n), [transition, m, n]);
  const cells = size * size;

  const [run, setRun] = useState(0);
  const [revealed, update] = useResettableState<number>(
    `${JSON.stringify(transition)}|${m}|${n}|${run}`,
    () => 1,
  );
  const playback = usePlayback({
    step: () => update((value) => Math.min(cells, value + 1)),
    stepMany: (count) => update((value) => Math.min(cells, value + count)),
    reset: () => setRun((value) => value + 1),
    rate: CELLS_PER_SECOND,
    done: revealed >= cells,
  });

  const cursor = Math.max(0, revealed - 1);
  const i = Math.floor(cursor / size);
  const j = cursor % size;
  const rowFirst = first[i] ?? [];
  const columnSecond = second.map((row) => row[j] ?? 0);
  const contributions = rowFirst.map((value, k) => value * (columnSecond[k] ?? 0));
  const entry = product[i]?.[j] ?? 0;
  const shownProduct = product.map((row, a) =>
    row.map((value, b) => (a * size + b < revealed ? value : Number.NaN)),
  );
  const terms = rowFirst
    .map((value, k) => `${value.toFixed(2)} \\cdot ${(columnSecond[k] ?? 0).toFixed(2)}`)
    .join(' + ');
  const fromName = states[i] ?? '';
  const toName = states[j] ?? '';

  const description =
    `Entrada (${fromName}, ${toName}) de P elevada a ${m + n}: suma sobre los estados intermedios del producto ` +
    `de la probabilidad de ir de ${fromName} a cada estado en ${m} pasos por la de ir de ese estado a ${toName} en ${n} pasos, ` +
    `que da ${formatNumber(entry, 4)}. Entradas calculadas: ${revealed} de ${cells}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Entrada calculada', value: `(${fromName}, ${toName})` },
        {
          label: `p_ij en ${m + n} pasos`,
          value: formatNumber(entry, 4),
          color: DATA_COLORS.tertiary,
        },
        { label: 'Entradas reveladas', value: `${revealed} de ${cells}` },
      ]}
      legend={[
        { label: `Primer tramo, ${m} ${m === 1 ? 'paso' : 'pasos'}`, color: DATA_COLORS.primary },
        {
          label: `Segundo tramo, ${n} ${n === 1 ? 'paso' : 'pasos'}`,
          color: DATA_COLORS.secondary,
        },
        { label: 'Contribución de cada estado intermedio', color: DATA_COLORS.tertiary },
      ]}
      description={description}
      graphic="html"
      dataTable={{
        caption: `Matriz de transición en ${m + n} pasos`,
        columns: ['Desde', ...states],
        rows: product.map((row, a) => [
          states[a] ?? '',
          ...row.map((value) => formatNumber(value, 4)),
        ]),
      }}
    >
      <FormulaLine
        tex={`p^{(${m + n})}_{\\text{${fromName}},\\text{${toName}}} = \\sum_k p^{(${m})}_{\\text{${fromName}},k}\\, p^{(${n})}_{k,\\text{${toName}}} = ${terms} = ${formatNumber(entry, 4)}`}
      />
      <div className={styles.matrices} role="group" aria-label="Producto de matrices de transición">
        <div className={styles.matrixBlock}>
          <span className={styles.matrixName}>{`P elevada a ${m}`}</span>
          <MatrixDisplay
            matrix={first}
            label={`Matriz de transición en ${m} pasos`}
            format={format3}
            rowLabels={states.map((s) => s.slice(0, 3))}
            cellState={(a) => (a === i ? 'active' : undefined)}
            compact={size > 4}
          />
        </div>
        <div className={styles.matrixBlock}>
          <span className={styles.matrixName}>{`P elevada a ${n}`}</span>
          <MatrixDisplay
            matrix={second}
            label={`Matriz de transición en ${n} pasos`}
            format={format3}
            cellState={(_, b) => (b === j ? 'active' : undefined)}
            compact={size > 4}
          />
        </div>
        <div className={styles.matrixBlock}>
          <span className={styles.matrixName}>{`P elevada a ${m + n}`}</span>
          <MatrixDisplay
            matrix={shownProduct}
            label={`Matriz de transición en ${m + n} pasos, entradas calculadas hasta ahora`}
            format={format3}
            cellState={(a, b) =>
              a === i && b === j ? 'pivot' : a * size + b < revealed ? 'filled' : 'muted'
            }
            compact={size > 4}
          />
        </div>
      </div>
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>{`Caminos de ${fromName} a ${toName}`}</p>
          <LayeredPaths
            states={states}
            from={i}
            to={j}
            first={rowFirst}
            second={columnSecond}
            m={m}
            n={n}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Contribución de cada estado intermedio k</p>
          <GroupedBars
            groups={states.map((s) => s.slice(0, 6))}
            series={[{ values: contributions, color: DATA_COLORS.tertiary }]}
            yMax={Math.max(0.05, ...contributions) * 1.15}
            label={`Contribución de cada estado intermedio a la entrada (${fromName}, ${toName})`}
            format={(value) => value.toFixed(2)}
          />
        </div>
      </div>
    </VizFrame>
  );
}
