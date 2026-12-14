import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { exactPValue, mannWhitneyDistribution } from '../../../lib/inference/nonparametric.ts';
import { tTestWelch } from '../../../lib/inference/tests.ts';
import { Random } from '../../../lib/random/index.ts';
import { ranks } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './RankTestLab.module.css';
import { drawSample, SHAPE_NAMES, SHAPE_OPTIONS, type Shape } from './shared.ts';

const EXPERIMENTS = 300;
const ALPHA = 0.05;
const T_COLOR = DATA_COLORS.quaternary;
const RANK_COLOR = DATA_COLORS.tertiary;

interface PowerCompareViewProps {
  title: string;
  n: number;
  effect: number;
  shape: Shape;
  seed: SeedState;
}

interface Experiment {
  x: number[];
  y: number[];
  tReject: boolean;
  rankReject: boolean;
}

function rankSumP(x: readonly number[], y: readonly number[], law: readonly number[]): number {
  const m = x.length;
  const r = ranks([...x, ...y]);
  const u = r.slice(0, m).reduce((a, b) => a + b, 0) - (m * (m + 1)) / 2;
  return exactPValue(law, u, 'dos-colas');
}

function simulate(
  g: Random,
  n: number,
  shape: Shape,
  shift: number,
  law: readonly number[],
): Experiment[] {
  return Array.from({ length: EXPERIMENTS }, () => {
    const x = drawSample(g, n, shape, 0, 1);
    const y = drawSample(g, n, shape, shift, 1);
    return {
      x,
      y,
      tReject: tTestWelch(x, y).pValue <= ALPHA,
      rankReject: rankSumP(x, y, law) <= ALPHA,
    };
  });
}

/**
 * Repeated two-group experiments: under a real shift the bars show how often
 * the t test and the Mann-Whitney test detect it (power); with no shift, how
 * often they reject anyway (level). Heavy tails hurt the t test, not the ranks.
 */
export function PowerCompareView({
  title,
  n: n0,
  effect: e0,
  shape: s0,
  seed,
}: PowerCompareViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de cada grupo',
        symbol: 'n',
        min: 5,
        max: 20,
        step: 1,
        default: Math.min(20, n0),
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Desplazamiento real, en unidades de escala',
        symbol: 'δ',
        min: 0,
        max: 2,
        step: 0.1,
        default: e0,
        digits: 1,
      },
      {
        type: 'select',
        key: 'shape',
        label: 'Forma de los datos',
        options: SHAPE_OPTIONS,
        default: s0,
      },
    ],
    [n0, e0, s0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const effect = Number(parameters.values.effect);
  const shape = String(parameters.values.shape) as Shape;
  const law = useMemo(() => mannWhitneyDistribution(n, n), [n]);
  const { alternative, nullRuns } = useMemo(() => {
    const g = new Random(seed.seed);
    return {
      alternative: simulate(g, n, shape, effect, law),
      nullRuns: simulate(g, n, shape, 0, law),
    };
  }, [seed.seed, n, shape, effect, law]);

  const { index: shown, playback } = useStepTimeline({
    count: EXPERIMENTS,
    rate: 15,
    resetKey: `${seed.seed}|${n}|${shape}|${effect}`,
  });
  const rate = (runs: Experiment[], key: 'tReject' | 'rankReject') =>
    shown ? runs.slice(0, shown).filter((r) => r[key]).length / shown : 0;
  const power = { t: rate(alternative, 'tReject'), rank: rate(alternative, 'rankReject') };
  const level = { t: rate(nullRuns, 'tReject'), rank: rate(nullRuns, 'rankReject') };
  const current = shown ? (alternative[shown - 1] as Experiment) : null;

  const header = `\\text{${shown} experimentos: potencia}_{t} = ${formatNumber(power.t, 3)},\\quad \\text{potencia}_{\\text{rangos}} = ${formatNumber(power.rank, 3)}`;
  const description =
    `${shown} de ${EXPERIMENTS} experimentos con dos grupos de ${n} datos de forma ${SHAPE_NAMES[shape]} y desplazamiento ${formatNumber(effect, 1)}. ` +
    `Con el desplazamiento, la t de Welch rechaza en ${formatNumber(100 * power.t, 1)} % y Mann-Whitney en ${formatNumber(100 * power.rank, 1)} %. ` +
    `Sin desplazamiento rechazan en ${formatNumber(100 * level.t, 1)} % y ${formatNumber(100 * level.rank, 1)} %.`;

  const bars = [
    { group: 'Con desplazamiento (potencia)', t: power.t, rank: power.rank },
    { group: 'Sin desplazamiento (nivel real)', t: level.t, rank: level.rank },
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Experimentos', value: `${shown} de ${EXPERIMENTS}` },
        { label: 'Potencia de la t de Welch', value: formatNumber(power.t, 3), color: T_COLOR },
        {
          label: 'Potencia de Mann-Whitney',
          value: formatNumber(power.rank, 3),
          color: RANK_COLOR,
        },
        { label: 'Nivel real de la t', value: formatNumber(level.t, 3), color: T_COLOR },
        {
          label: 'Nivel real de Mann-Whitney',
          value: formatNumber(level.rank, 3),
          color: RANK_COLOR,
        },
        { label: 'Nivel nominal α', value: formatNumber(ALPHA, 2) },
      ]}
      legend={[
        { label: 't de Welch (usa los valores)', color: T_COLOR, shape: 'square' },
        { label: 'Mann-Whitney (usa los rangos)', color: RANK_COLOR, shape: 'square' },
        { label: 'Nivel nominal 0.05', color: DATA_COLORS.negative, shape: 'dashed' },
        {
          label: 'Grupo de control del experimento actual',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
        {
          label: 'Grupo tratado del experimento actual',
          color: DATA_COLORS.secondary,
          shape: 'circle',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Proporción de experimentos en que cada prueba rechaza al 5 %',
        columns: ['Escenario', 't de Welch', 'Mann-Whitney'],
        rows: bars.map((b) => [b.group, formatNumber(b.t, 3), formatNumber(b.rank, 3)]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label="Datos del experimento actual"
          aspect={0.7}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 16, right: 14, bottom: 46, left: 80 }}
        >
          {(box) => {
            const values = current ? [...current.x, ...current.y] : [0, 1];
            // Heavy tails produce enormous values; the axis keeps the central 90 % in view.
            const sortedValues = [...values].sort((a, b) => a - b);
            const lo = sortedValues[Math.floor(0.05 * (sortedValues.length - 1))] as number;
            const hi = sortedValues[Math.ceil(0.95 * (sortedValues.length - 1))] as number;
            const pad = (hi - lo) * 0.25 || 1;
            const x = scaleLinear()
              .domain([lo - pad, hi + pad])
              .range([box.inner.left, box.inner.left + box.inner.width])
              .clamp(true);
            const bottom = box.inner.top + box.inner.height;
            const rowA = box.inner.top + box.inner.height * 0.3;
            const rowB = box.inner.top + box.inner.height * 0.7;
            return (
              <g>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={bottom}
                  ticks={4}
                  label="Valor medido (unidades de escala)"
                />
                <text
                  x={box.inner.left - 8}
                  y={rowA}
                  dy="0.35em"
                  textAnchor="end"
                  className={styles.chartLabel}
                >
                  Control
                </text>
                <text
                  x={box.inner.left - 8}
                  y={rowB}
                  dy="0.35em"
                  textAnchor="end"
                  className={styles.chartLabel}
                >
                  Tratado
                </text>
                <g aria-hidden="true">
                  {current?.x.map((v, i) => (
                    <circle
                      key={`a${i}`}
                      cx={x(v)}
                      cy={rowA}
                      r={5}
                      fill={DATA_COLORS.primary}
                      opacity={0.75}
                    />
                  ))}
                  {current?.y.map((v, i) => (
                    <circle
                      key={`b${i}`}
                      cx={x(v)}
                      cy={rowB}
                      r={5}
                      fill={DATA_COLORS.secondary}
                      opacity={0.75}
                    />
                  ))}
                  {current && (
                    <text
                      x={box.inner.left + box.inner.width}
                      y={box.inner.top + 4}
                      textAnchor="end"
                      className={styles.chartLabel}
                    >
                      {`t: ${current.tReject ? 'rechaza' : 'no rechaza'}; rangos: ${current.rankReject ? 'rechaza' : 'no rechaza'}`}
                    </text>
                  )}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label="Proporción de rechazos de cada prueba"
          aspect={0.7}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 16, right: 14, bottom: 46, left: 56 }}
        >
          {(box) => {
            const bottom = box.inner.top + box.inner.height;
            const outer = scaleBand<number>()
              .domain([0, 1])
              .range([box.inner.left, box.inner.left + box.inner.width])
              .padding(0.2);
            const y = scaleLinear().domain([0, 1]).range([bottom, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Proporción de rechazos"
                />
                {bars.map((_, k) => (
                  <text
                    key={k}
                    x={(outer(k) ?? 0) + outer.bandwidth() / 2}
                    y={bottom + 18}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {k === 0 ? 'Con desplazamiento' : 'Sin desplazamiento'}
                  </text>
                ))}
                <g aria-hidden="true">
                  {bars.map((b, k) => {
                    const left = outer(k) ?? 0;
                    const w = outer.bandwidth() / 2;
                    return (
                      <g key={k}>
                        <rect
                          x={left}
                          width={w * 0.9}
                          y={y(b.t)}
                          height={bottom - y(b.t)}
                          fill={T_COLOR}
                        />
                        <rect
                          x={left + w}
                          width={w * 0.9}
                          y={y(b.rank)}
                          height={bottom - y(b.rank)}
                          fill={RANK_COLOR}
                        />
                        <text
                          x={left + w * 0.45}
                          y={y(b.t) - 4}
                          textAnchor="middle"
                          className={styles.valueLabel}
                        >
                          {formatNumber(b.t, 2)}
                        </text>
                        <text
                          x={left + w * 1.45}
                          y={y(b.rank) - 4}
                          textAnchor="middle"
                          className={styles.valueLabel}
                        >
                          {formatNumber(b.rank, 2)}
                        </text>
                      </g>
                    );
                  })}
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(ALPHA)}
                    y2={y(ALPHA)}
                    stroke={DATA_COLORS.negative}
                    strokeDasharray="5 4"
                    strokeWidth={2}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
      <p className={styles.note}>
        Izquierda: los dos grupos del experimento que se acaba de simular. Derecha: proporción de
        experimentos en que cada prueba rechaza al 5 %. Con desplazamiento, una barra más alta es
        más potencia; sin desplazamiento, la barra debería quedar cerca de la línea roja de 0.05.
      </p>
    </VizFrame>
  );
}
