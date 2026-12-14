import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { binomial } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  signedRankDistribution,
  signTest,
  wilcoxonSignedRank,
} from '../../../lib/inference/nonparametric.ts';
import { tTestOne } from '../../../lib/inference/tests.ts';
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
import { NullChart } from './NullChart.tsx';
import styles from './RankTestLab.module.css';
import { drawSample, SHAPE_OPTIONS, type Shape } from './shared.ts';

const STEPS_PER_SECOND = 2.5;
const SCALE_MMHG = 5;
const UP = DATA_COLORS.quaternary;
const DOWN = DATA_COLORS.primary;

type PairedTest = 'signos' | 'wilcoxon';

interface PairedViewProps {
  title: string;
  test: PairedTest;
  n: number;
  effect: number;
  shape: Shape;
  seed: SeedState;
}

/**
 * Change in systolic pressure (after minus before) of n patients. The sign
 * test keeps only the direction of each change; the signed-rank test also
 * ranks the size of the change, revealed from the smallest |d| upward.
 */
export function PairedView({
  title,
  test: t0,
  n: n0,
  effect: e0,
  shape: s0,
  seed,
}: PairedViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'test',
        label: 'Prueba',
        options: [
          { value: 'signos', label: 'Prueba de los signos' },
          { value: 'wilcoxon', label: 'Rangos con signo de Wilcoxon' },
        ],
        default: t0,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Pacientes',
        symbol: 'n',
        min: 4,
        max: 20,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Cambio mediano real',
        symbol: 'θ',
        unit: 'mmHg',
        min: -15,
        max: 15,
        step: 0.5,
        default: e0 * SCALE_MMHG,
        digits: 1,
      },
      {
        type: 'select',
        key: 'shape',
        label: 'Forma de los cambios',
        options: SHAPE_OPTIONS,
        default: s0,
      },
    ],
    [t0, n0, e0, s0],
  );
  const parameters = useParameters(definitions);
  const test = String(parameters.values.test) as PairedTest;
  const n = Number(parameters.values.n);
  const effect = Number(parameters.values.effect);
  const shape = String(parameters.values.shape) as Shape;

  const differences = useMemo(
    () =>
      // Unrounded draws keep |d| free of ties, so the signed-rank p-value is exact.
      drawSample(new Random(seed.seed), n, shape, effect, SCALE_MMHG),
    [seed.seed, n, shape, effect],
  );
  const sign = signTest(differences);
  const wilcoxon = wilcoxonSignedRank(differences);
  const tTest = tTestOne(differences, 0);
  const nonZero = differences.filter((d) => d !== 0);
  const m = nonZero.length;
  // Wilcoxon reveals the changes from the smallest |d| upward so each one gets its rank in turn.
  const order = useMemo(() => {
    const idx = differences.map((_, i) => i);
    return test === 'wilcoxon'
      ? idx.sort((a, b) => Math.abs(differences[a] as number) - Math.abs(differences[b] as number))
      : idx;
  }, [differences, test]);
  const signedRankOf = useMemo(() => {
    const out = new Array<number>(n).fill(0);
    let k = 0;
    differences.forEach((d, i) => {
      if (d !== 0) {
        out[i] = wilcoxon.signedRanks[k] as number;
        k += 1;
      }
    });
    return out;
  }, [differences, n, wilcoxon.signedRanks]);

  const law = useMemo(
    () =>
      test === 'signos'
        ? Array.from({ length: m + 1 }, (_, s) => binomial(m, 0.5).pmf(s))
        : signedRankDistribution(m),
    [test, m],
  );

  const { index: shown, playback } = useStepTimeline({
    count: n + 1,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${test}|${n}|${effect}|${shape}`,
  });
  const revealed = new Set(order.slice(0, Math.min(shown, n)));
  const finished = shown > n;
  const current = shown >= 1 && shown <= n ? (order[shown - 1] as number) : -1;
  const statistic = test === 'signos' ? sign.statistic : wilcoxon.statistic;
  const pValue = test === 'signos' ? sign.pValue : wilcoxon.pValue;
  const plusSoFar = [...revealed].filter((i) => (differences[i] as number) > 0);
  const partial =
    test === 'signos'
      ? plusSoFar.length
      : plusSoFar.reduce((s, i) => s + (signedRankOf[i] as number), 0);

  let header: string;
  if (shown === 0) {
    header =
      test === 'signos'
        ? `S = \\#\\{i : d_i > 0\\},\\quad S \\sim \\text{Bin}(n, 1/2) \\text{ bajo } H_0`
        : `W^+ = \\sum_{d_i > 0} R_i,\\quad R_i = \\text{rango de } |d_i|`;
  } else if (!finished) {
    const d = differences[current] as number;
    header =
      test === 'signos'
        ? `d_{${current + 1}} = ${formatNumber(d, 1)}\\ \\Rightarrow\\ ${d > 0 ? '+' : d < 0 ? '-' : '0'},\\quad S = ${partial}`
        : `|d_{${current + 1}}| = ${formatNumber(Math.abs(d), 1)}\\ \\Rightarrow\\ R = ${formatNumber(Math.abs(signedRankOf[current] as number), 1)}\\ (${d > 0 ? '+' : d < 0 ? '-' : '0'}),\\quad W^+ = ${formatNumber(partial, 1)}`;
  } else {
    header =
      test === 'signos'
        ? `S = ${sign.statistic} \\text{ de } n = ${m},\\quad p = 2\\min\\{P(S \\le ${sign.statistic}), P(S \\ge ${sign.statistic})\\} = ${formatNumber(sign.pValue, 4)}`
        : `W^+ = ${formatNumber(wilcoxon.statistic, 1)},\\quad \\mathbb{E}[W^+] = \\frac{n(n+1)}{4} = ${formatNumber(wilcoxon.nullMean, 1)},\\quad p = ${formatNumber(wilcoxon.pValue, 4)}`;
  }

  const name = test === 'signos' ? 'prueba de los signos' : 'prueba de rangos con signo';
  const description =
    `${n} pacientes; se muestran ${Math.min(shown, n)} cambios de presión. ` +
    (finished
      ? `${test === 'signos' ? `S = ${sign.statistic} cambios positivos de ${m}` : `W+ = ${formatNumber(wilcoxon.statistic, 1)}`}; valor p de la ${name}: ${formatNumber(pValue, 4)}; valor p de la t pareada: ${formatNumber(tTest.pValue, 4)}.`
      : 'El valor p se calcula al revisar todos los cambios.');
  const extent = Math.max(...differences.map(Math.abs), 1) * 1.08;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Cambios positivos (suben)',
          value: `${plusSoFar.length} de ${revealed.size}`,
          color: UP,
        },
        {
          label: test === 'signos' ? 'Estadístico S' : 'Estadístico W⁺',
          value: finished ? formatNumber(statistic, test === 'signos' ? 0 : 1) : 'pendiente',
          color: DATA_COLORS.highlight,
        },
        {
          label: `Valor p de la ${name}${test === 'signos' || wilcoxon.exact ? ' (exacto)' : ' (normal)'}`,
          value: finished ? formatNumber(pValue, 4) : 'pendiente',
          color: DATA_COLORS.negative,
        },
        {
          label: 'Valor p de la t pareada',
          value: finished ? formatNumber(tTest.pValue, 4) : 'pendiente',
        },
      ]}
      legend={[
        { label: 'La presión subió (d > 0)', color: UP, shape: 'circle' },
        { label: 'La presión bajó (d < 0)', color: DOWN, shape: 'circle' },
        { label: 'Cambio que se revisa ahora', color: DATA_COLORS.highlight, shape: 'ring' },
      ]}
      description={description}
      dataTable={{
        caption: 'Cambios de presión, signos y rangos con signo',
        columns: ['Paciente', 'Cambio (mmHg)', 'Signo', 'Rango con signo'],
        rows: differences.map((d, i) => [
          i + 1,
          formatNumber(d, 1),
          d > 0 ? '+' : d < 0 ? '-' : '0',
          d === 0 ? 'se descarta' : formatNumber(signedRankOf[i] as number, 1),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={test === 'wilcoxon' ? 0.6 : 0.3}
        minHeight={test === 'wilcoxon' ? 280 : 150}
        maxHeight={test === 'wilcoxon' ? 440 : 220}
        margins={{ top: 14, right: 18, bottom: 46, left: 60 }}
      >
        {(box) => {
          const right = box.inner.left + box.inner.width;
          const bottom = box.inner.top + box.inner.height;
          const dotsY = test === 'wilcoxon' ? box.inner.top + 16 : (box.inner.top + bottom) / 2;
          const axisY = test === 'wilcoxon' ? box.inner.top + 40 : bottom;
          const x = scaleLinear().domain([-extent, extent]).range([box.inner.left, right]);
          // Stack equal differences so that no dot hides another one.
          const seen = new Map<number, number>();
          const dotLevel = differences.map((d) => {
            const k = seen.get(d) ?? 0;
            seen.set(d, k + 1);
            return k;
          });
          const barsTop = axisY + 58;
          const yr = scaleLinear().domain([-m, m]).range([bottom, barsTop]);
          const slot = (box.inner.width - 10) / Math.max(1, n);
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={axisY}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label="Cambio de presión d = después - antes (mmHg)"
              />
              {test === 'wilcoxon' && (
                <Axis
                  scale={yr}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="Rango con signo"
                />
              )}
              <g aria-hidden="true">
                <line
                  x1={x(0)}
                  x2={x(0)}
                  y1={dotsY - 14}
                  y2={axisY}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 3"
                />
                {differences.map((d, i) => {
                  const on = revealed.has(i);
                  const color = d > 0 ? UP : d < 0 ? DOWN : DATA_COLORS.neutral;
                  return (
                    <circle
                      key={i}
                      cx={x(d)}
                      cy={dotsY - (dotLevel[i] as number) * 9}
                      r={5}
                      fill={on ? color : 'none'}
                      stroke={
                        i === current ? DATA_COLORS.highlight : on ? 'none' : DATA_COLORS.neutral
                      }
                      strokeWidth={i === current ? 3 : 1}
                    />
                  );
                })}
                {test === 'wilcoxon' &&
                  order.map((i, position) => {
                    if (!revealed.has(i)) return null;
                    const r = signedRankOf[i] as number;
                    const left = box.inner.left + 5 + position * slot;
                    return (
                      <g key={i}>
                        <rect
                          x={left + slot * 0.12}
                          width={slot * 0.76}
                          y={Math.min(yr(r), yr(0))}
                          height={Math.abs(yr(r) - yr(0))}
                          fill={r > 0 ? UP : DOWN}
                          stroke={i === current ? DATA_COLORS.highlight : 'none'}
                          strokeWidth={3}
                        />
                        {i === current && (
                          <line
                            x1={x(differences[i] as number)}
                            y1={dotsY + 6}
                            x2={left + slot / 2}
                            y2={Math.min(yr(r), yr(0))}
                            stroke={DATA_COLORS.highlight}
                            strokeWidth={2}
                          />
                        )}
                      </g>
                    );
                  })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        {test === 'wilcoxon'
          ? 'Arriba, el cambio de cada paciente en mmHg. Abajo, los mismos cambios ordenados por tamaño absoluto: la altura de cada barra es su rango, hacia arriba si la presión subió y hacia abajo si bajó. W⁺ suma las barras que apuntan hacia arriba.'
          : 'Cada punto es el cambio de presión de un paciente en mmHg. La prueba de los signos solo mira de qué lado del 0 cae cada punto: el tamaño del cambio no cuenta.'}
      </p>
      <NullChart
        law={{
          kind: 'discrete',
          probabilities: law,
          mean: test === 'signos' ? m / 2 : (m * (m + 1)) / 4,
        }}
        observed={finished ? statistic : null}
        xLabel={
          test === 'signos'
            ? `S: cambios positivos entre ${m}`
            : `W⁺: suma de rangos positivos (de 0 a ${(m * (m + 1)) / 2})`
        }
        name={test === 'signos' ? 'S' : 'W⁺'}
        label={`Distribución exacta del estadístico bajo la hipótesis nula de cambio mediano 0, con ${m} cambios distintos de 0`}
        note={
          test === 'signos'
            ? 'Barras: probabilidades de la binomial con n cambios y probabilidad 1/2, la ley de S si el tratamiento no mueve la mediana. En rojo, los valores al menos tan extremos como el observado.'
            : 'Barras: ley exacta de W⁺ si cada rango tiene signo positivo o negativo con probabilidad 1/2. En rojo, los valores al menos tan extremos como el observado.'
        }
      />
    </VizFrame>
  );
}
