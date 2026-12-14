import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  kruskalWallis,
  mannWhitney,
  mannWhitneyDistribution,
} from '../../../lib/inference/nonparametric.ts';
import { oneWayAnova, tTestWelch } from '../../../lib/inference/tests.ts';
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
import { drawSample, SHAPE_OPTIONS, sortOrder, type Shape } from './shared.ts';

const STEPS_PER_SECOND = 3;
const BASE_MINUTES = 12;
const SCALE_MINUTES = 3;
const OUTLIER_MINUTES = 60;
const GROUP_NAMES = ['A', 'B', 'C', 'D', 'E'];

interface RankingViewProps {
  title: string;
  k: number;
  n: number;
  effect: number;
  shape: Shape;
  outlier: boolean;
  seed: SeedState;
}

/**
 * Waiting times at k branches converted to ranks one value at a time, from
 * the smallest to the largest. With two groups the rank sum gives the
 * Mann-Whitney U and its exact null law; with more groups, Kruskal-Wallis H
 * against chi-square(k - 1). The classical t or F test is shown alongside.
 */
export function RankingView({
  title,
  k: k0,
  n: n0,
  effect: e0,
  shape: s0,
  outlier: o0,
  seed,
}: RankingViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'k',
        label: 'Número de sucursales',
        symbol: 'k',
        min: 2,
        max: 5,
        step: 1,
        default: k0,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Clientes por sucursal',
        symbol: 'n',
        min: 3,
        max: 15,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Diferencia entre la primera y la última sucursal',
        symbol: 'δ',
        unit: 'min',
        min: -9,
        max: 9,
        step: 0.5,
        default: e0 * SCALE_MINUTES,
        digits: 1,
      },
      {
        type: 'select',
        key: 'shape',
        label: 'Forma de las esperas',
        options: SHAPE_OPTIONS,
        default: s0,
      },
      { type: 'toggle', key: 'outlier', label: 'Un cliente esperó 60 min', default: o0 },
    ],
    [k0, n0, e0, s0, o0],
  );
  const parameters = useParameters(definitions);
  const k = Number(parameters.values.k);
  const n = Number(parameters.values.n);
  const effect = Number(parameters.values.effect);
  const shape = String(parameters.values.shape) as Shape;
  const outlier = Boolean(parameters.values.outlier);

  const groups = useMemo(() => {
    const g = new Random(seed.seed);
    const result = Array.from({ length: k }, (_, j) =>
      drawSample(g, n, shape, BASE_MINUTES + (effect * j) / (k - 1), SCALE_MINUTES).map((v) =>
        Math.max(0.1, v),
      ),
    );
    if (outlier) (result[k - 1] as number[])[n - 1] = OUTLIER_MINUTES;
    return result;
  }, [seed.seed, k, n, effect, shape, outlier]);
  const values = groups.flat();
  const groupOf = values.map((_, i) => Math.floor(i / n));
  const N = values.length;
  const order = sortOrder(values);
  const rankOf = new Array<number>(N);
  order.forEach((index, r) => {
    rankOf[index] = r + 1;
  });

  const twoGroups = k === 2;
  const mw = twoGroups ? mannWhitney(groups[0] as number[], groups[1] as number[]) : null;
  const kw = kruskalWallis(groups);
  const classical = twoGroups
    ? tTestWelch(groups[0] as number[], groups[1] as number[])
    : oneWayAnova(groups);
  const law = useMemo(() => (twoGroups ? mannWhitneyDistribution(n, n) : null), [twoGroups, n]);

  const count = N + 2;
  const { index: shown, playback } = useStepTimeline({
    count,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${k}|${n}|${effect}|${shape}|${outlier}`,
  });
  const ranked = Math.min(shown, N);
  const sumsShown = shown >= N + 1;
  const finished = shown >= N + 2;
  const statistic = mw ? mw.statistic : kw.statistic;
  const pValue = mw ? mw.pValue : kw.pValue;
  const rankSums = kw.rankSums;

  const current = ranked > 0 ? (order[ranked - 1] as number) : -1;
  let header: string;
  if (shown === 0) {
    header = `\\text{se ordenan los } N = ${N} \\text{ tiempos de menor a mayor}`;
  } else if (!sumsShown) {
    header = `x = ${formatNumber(values[current] as number, 1)}\\ \\text{min (sucursal ${GROUP_NAMES[groupOf[current] as number]})}\\ \\longrightarrow\\ \\text{rango } ${ranked}`;
  } else if (!finished) {
    header = rankSums.map((s, j) => `R_{${GROUP_NAMES[j]}} = ${formatNumber(s, 0)}`).join(',\\ ');
  } else if (mw) {
    header = `U = R_A - \\frac{n(n+1)}{2} = ${formatNumber(mw.rankSumX, 0)} - ${(n * (n + 1)) / 2} = ${formatNumber(mw.statistic, 0)},\\quad p = ${formatNumber(mw.pValue, 4)}`;
  } else {
    header = `H = \\frac{12}{N(N+1)}\\sum_j \\frac{R_j^2}{n_j} - 3(N+1) = ${formatNumber(kw.statistic, 2)},\\quad p = ${formatNumber(kw.pValue, 4)}`;
  }

  const description =
    `${k} sucursales con ${n} clientes cada una; ${ranked} de ${N} tiempos ya tienen rango. ` +
    (finished
      ? `${mw ? `U de Mann-Whitney = ${formatNumber(statistic, 0)}` : `H de Kruskal-Wallis = ${formatNumber(statistic, 2)}`}, valor p ${formatNumber(pValue, 4)}; ` +
        `la prueba ${twoGroups ? 't de Welch' : 'F del ANOVA'} da valor p ${formatNumber(classical.pValue, 4)}.`
      : 'La prueba se calcula al terminar de asignar los rangos.');

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const pad = (maxValue - minValue) * 0.05 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        ...rankSums.map((s, j) => ({
          label: `Suma de rangos de ${GROUP_NAMES[j]}`,
          value: sumsShown ? formatNumber(s, 0) : 'pendiente',
          color: seriesColor(j),
        })),
        {
          label: mw ? 'U de Mann-Whitney' : 'H de Kruskal-Wallis',
          value: finished ? formatNumber(statistic, mw ? 0 : 2) : 'pendiente',
          color: DATA_COLORS.highlight,
        },
        {
          label: mw ? 'Valor p exacto de Mann-Whitney' : 'Valor p de Kruskal-Wallis (χ²)',
          value: finished ? formatNumber(pValue, 4) : 'pendiente',
          color: DATA_COLORS.negative,
        },
        {
          label: twoGroups ? 'Valor p de la t de Welch' : 'Valor p del ANOVA (F)',
          value: finished ? formatNumber(classical.pValue, 4) : 'pendiente',
        },
      ]}
      legend={[
        ...groups.map((_, j) => ({
          label: `Sucursal ${GROUP_NAMES[j]}`,
          color: seriesColor(j),
          shape: 'circle' as const,
        })),
        { label: 'Valor que recibe su rango ahora', color: DATA_COLORS.highlight, shape: 'ring' },
      ]}
      description={description}
      dataTable={{
        caption: 'Tiempos de espera y sus rangos',
        columns: ['Sucursal', 'Espera (min)', 'Rango'],
        rows: order.map((index) => [
          GROUP_NAMES[groupOf[index] as number] ?? '',
          formatNumber(values[index] as number, 1),
          (rankOf[index] as number) <= ranked ? (rankOf[index] as number) : 'pendiente',
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.62}
        minHeight={300}
        maxHeight={460}
        margins={{ top: 12, right: 18, bottom: 46, left: 92 }}
      >
        {(box) => {
          const right = box.inner.left + box.inner.width;
          const bottom = box.inner.top + box.inner.height;
          const dataBottom = box.inner.top + box.inner.height * 0.52;
          const rankTop = box.inner.top + box.inner.height * 0.72;
          const x = scaleLinear()
            .domain([minValue - pad, maxValue + pad])
            .range([box.inner.left, right]);
          const xr = scaleLinear()
            .domain([0.5, N + 0.5])
            .range([box.inner.left, right]);
          const rowHeight = (dataBottom - box.inner.top) / k;
          const rowY = (j: number) => box.inner.top + rowHeight * (j + 0.5);
          const rankY = (rankTop + bottom) / 2;
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={dataBottom}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label="Tiempo de espera (min)"
              />
              <Axis
                scale={xr}
                orientation="bottom"
                position={bottom}
                tickValues={Array.from({ length: N }, (_, i) => i + 1).filter(
                  (r) => N <= 20 || r % 5 === 0 || r === 1,
                )}
                format={(v) => formatNumber(v, 0)}
                label="Rango en la lista ordenada"
              />
              {groups.map((_, j) => (
                <text
                  key={j}
                  x={box.inner.left - 8}
                  y={rowY(j)}
                  dy="0.35em"
                  textAnchor="end"
                  className={styles.chartLabel}
                >
                  {`Sucursal ${GROUP_NAMES[j]}`}
                </text>
              ))}
              <text
                x={box.inner.left - 8}
                y={rankY}
                dy="0.35em"
                textAnchor="end"
                className={styles.chartLabel}
              >
                Rangos
              </text>
              <g aria-hidden="true">
                {values.map((v, i) => {
                  const r = rankOf[i] as number;
                  if (r > ranked) return null;
                  return (
                    <line
                      key={`c${i}`}
                      x1={x(v)}
                      y1={rowY(groupOf[i] as number)}
                      x2={xr(r)}
                      y2={rankY}
                      stroke={
                        i === current ? DATA_COLORS.highlight : seriesColor(groupOf[i] as number)
                      }
                      strokeWidth={i === current ? 2.5 : 1}
                      opacity={i === current ? 1 : 0.35}
                    />
                  );
                })}
                {values.map((v, i) => (
                  <circle
                    key={`v${i}`}
                    cx={x(v)}
                    cy={rowY(groupOf[i] as number)}
                    r={5}
                    fill={seriesColor(groupOf[i] as number)}
                    stroke={i === current ? DATA_COLORS.highlight : 'none'}
                    strokeWidth={3}
                  />
                ))}
                {values.map((_, i) => {
                  const r = rankOf[i] as number;
                  if (r > ranked) return null;
                  return (
                    <circle
                      key={`r${i}`}
                      cx={xr(r)}
                      cy={rankY}
                      r={Math.min(7, (box.inner.width / N) * 0.4)}
                      fill={seriesColor(groupOf[i] as number)}
                      stroke={i === current ? DATA_COLORS.highlight : 'none'}
                      strokeWidth={3}
                    />
                  );
                })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, cada punto es un cliente en la fila de su sucursal, colocado según su espera en
        minutos. Abajo, el mismo cliente en la posición que ocupa al ordenar todas las esperas: su
        rango. El rango solo conserva el orden, por eso una espera enorme recibe apenas el rango más
        alto.
      </p>
      {law ? (
        <NullChart
          law={{ kind: 'discrete', probabilities: law, mean: (n * n) / 2 }}
          observed={finished ? statistic : null}
          xLabel="U: pares (cliente de A, cliente de B) en que A esperó más"
          name="U"
          label={`Distribución exacta de U bajo la hipótesis nula con n = ${n} por grupo`}
          note="Barras: probabilidad de cada valor de U si las dos sucursales tienen la misma distribución de esperas. En rojo, los valores al menos tan alejados del centro como el observado; su suma es el valor p."
        />
      ) : (
        <NullChart
          law={{ kind: 'chi2', degrees: k - 1 }}
          observed={finished ? statistic : null}
          xLabel={`H (referencia χ² con ${k - 1} grados de libertad)`}
          name="H"
          label={`Distribución aproximada de H bajo la hipótesis nula: ji cuadrada con ${k - 1} grados de libertad`}
          note="Curva: densidad de la ji cuadrada que aproxima la ley de H cuando todas las sucursales tienen la misma distribución. El área roja a la derecha del valor observado es el valor p."
        />
      )}
    </VizFrame>
  );
}
