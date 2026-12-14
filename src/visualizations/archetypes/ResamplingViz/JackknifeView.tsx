import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { bootstrapReplicates, jackknife } from '../../../lib/inference/resampling.ts';
import { Random } from '../../../lib/random/index.ts';
import { standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChipRows, chipRowsHeight } from './Chips.tsx';
import styles from './ResamplingViz.module.css';
import {
  drawConsumptionSample,
  STATISTIC_FUNCTIONS,
  STATISTIC_NAMES,
  STATISTIC_OPTIONS,
  STATISTIC_TEX,
  type StatisticId,
} from './shared.ts';

const OUTLIER_M3 = 90;
const BOOTSTRAP_B = 2000;
const PER_ROW = 10;
const STEPS_PER_SECOND = 1.5;

interface JackknifeViewProps {
  title: string;
  n: number;
  statistic: StatisticId;
  outlier: boolean;
  seed: SeedState;
}

/**
 * Leave-one-out: each home is removed in turn and the statistic recomputed.
 * The spread of the n values gives the jackknife standard error and their
 * mean, compared with the full-sample estimate, the bias estimate.
 */
export function JackknifeView({
  title,
  n: n0,
  statistic: s0,
  outlier: o0,
  seed,
}: JackknifeViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Hogares en la muestra',
        symbol: 'n',
        min: 4,
        max: 20,
        step: 1,
        default: n0,
      },
      {
        type: 'select',
        key: 'statistic',
        label: 'Estadístico',
        options: STATISTIC_OPTIONS,
        default: s0,
      },
      { type: 'toggle', key: 'outlier', label: 'Un hogar con fuga: 90 m³', default: o0 },
    ],
    [n0, s0, o0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const statistic = String(parameters.values.statistic) as StatisticId;
  const outlier = Boolean(parameters.values.outlier);
  const stat = STATISTIC_FUNCTIONS[statistic];

  const sample = useMemo(() => {
    const s = drawConsumptionSample(new Random(seed.seed), n);
    if (outlier) s[n - 1] = OUTLIER_M3;
    return s;
  }, [seed.seed, n, outlier]);
  const jack = jackknife(sample, stat);
  const seBoot = useMemo(
    () =>
      standardDeviation(bootstrapReplicates(new Random(seed.seed + 1), sample, stat, BOOTSTRAP_B)),
    [seed.seed, sample, stat],
  );
  const { index: shown, playback } = useStepTimeline({
    count: n + 1,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${statistic}|${outlier}`,
  });
  const left = Math.min(shown, n);
  const finished = shown > n;
  const removed = shown >= 1 && shown <= n ? shown - 1 : -1;
  const tex = STATISTIC_TEX[statistic];
  const fmt = (v: number, d = 2) => formatNumber(v, d);
  const distinct = new Set(jack.values.map((v) => v.toFixed(6))).size;

  const header =
    removed >= 0
      ? `${tex}_{(${removed + 1})} = ${fmt(jack.values[removed] as number, 3)}\\quad \\text{(sin el hogar ${removed + 1}, que consume ${fmt(sample[removed] as number, 1)} m}^3)`
      : finished
        ? `\\widehat{\\text{sesgo}} = (n-1)(\\bar{\\theta}_{(\\cdot)} - ${tex}) = ${fmt(jack.bias, 3)},\\quad \\widehat{\\text{ee}}_{\\text{jack}} = ${fmt(jack.se, 3)}`
        : `${tex} = ${fmt(jack.estimate, 3)}\\ \\text{con los } n = ${n} \\text{ hogares}`;
  const description =
    `Muestra de ${n} hogares${outlier ? ' con una fuga de 90 m³' : ''}; ${STATISTIC_NAMES[statistic]} ${fmt(jack.estimate, 3)}. ` +
    `${left} de ${n} valores sin un hogar calculados. ` +
    (finished
      ? `Promedio ${fmt(jack.average, 3)}, sesgo estimado ${fmt(jack.bias, 3)}, error estándar jackknife ${fmt(jack.se, 3)}, error estándar bootstrap ${fmt(seBoot, 3)}; ${distinct} valores distintos.`
      : '');

  const values = jack.values;
  const lo = Math.min(...values, jack.estimate);
  const hi = Math.max(...values, jack.estimate);
  const pad = (hi - lo) * 0.1 || 1;
  const perRow = Math.min(PER_ROW, n);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `${STATISTIC_NAMES[statistic]} con todos`,
          value: fmt(jack.estimate, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Valores sin un hogar calculados', value: `${left} de ${n}` },
        {
          label: 'Promedio de los valores sin un hogar',
          value: finished ? fmt(jack.average, 3) : 'pendiente',
          color: DATA_COLORS.secondary,
        },
        { label: 'Sesgo estimado', value: finished ? fmt(jack.bias, 3) : 'pendiente' },
        {
          label: 'Estimación corregida por sesgo',
          value: finished ? fmt(jack.estimate - jack.bias, 3) : 'pendiente',
        },
        {
          label: 'Error estándar jackknife',
          value: finished ? fmt(jack.se, 3) : 'pendiente',
          color: DATA_COLORS.primary,
        },
        { label: 'Error estándar bootstrap (2000 réplicas)', value: fmt(seBoot, 3) },
      ]}
      legend={[
        { label: 'Hogar incluido', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Hogar que se deja fuera', color: DATA_COLORS.highlight, shape: 'ring' },
        { label: 'Valor sin un hogar', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Estimación con todos', color: DATA_COLORS.highlight, shape: 'line' },
        {
          label: 'Promedio de los valores sin un hogar',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Valores con un hogar fuera',
        columns: ['Hogar fuera', 'Consumo (m³)', `${STATISTIC_NAMES[statistic]} sin él`],
        rows: sample.map((v, i) => [
          i + 1,
          fmt(v, 1),
          i < left ? fmt(values[i] as number, 3) : 'pendiente',
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={150 + chipRowsHeight(n, perRow)}
        maxHeight={220 + chipRowsHeight(n, perRow)}
        margins={{ top: 12, right: 16, bottom: 46, left: 96 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([lo - pad, hi + pad])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const dotsY = bottom - 30;
          const seen = new Map<string, number>();
          return (
            <g>
              <g aria-hidden="true">
                <ChipRows
                  chips={sample.map((v, i) => ({
                    value: v,
                    faded: i === removed,
                    ring: i === removed,
                  }))}
                  left={box.inner.left}
                  top={box.inner.top}
                  width={box.inner.width}
                  perRow={perRow}
                  title="Hogares (m³)"
                />
              </g>
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label={`${STATISTIC_NAMES[statistic]} sin un hogar`}
              />
              <g aria-hidden="true">
                {values.slice(0, left).map((v, i) => {
                  const key = v.toFixed(4);
                  const level = seen.get(key) ?? 0;
                  seen.set(key, level + 1);
                  return (
                    <circle
                      key={i}
                      cx={x(v)}
                      cy={dotsY - level * 11}
                      r={5}
                      fill={DATA_COLORS.secondary}
                      stroke={i === removed ? DATA_COLORS.highlight : 'none'}
                      strokeWidth={3}
                    >
                      <title>{`Sin el hogar ${i + 1}: ${fmt(v, 3)}`}</title>
                    </circle>
                  );
                })}
                <line
                  x1={x(jack.estimate)}
                  x2={x(jack.estimate)}
                  y1={dotsY - 60}
                  y2={bottom}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={3}
                />
                {finished && (
                  <line
                    x1={x(jack.average)}
                    x2={x(jack.average)}
                    y1={dotsY - 60}
                    y2={bottom}
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                )}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, el consumo de cada hogar; el atenuado es el que se deja fuera en este paso. Abajo,
        un punto por cada valor del estadístico calculado sin un hogar; los valores iguales se
        apilan. El error estándar jackknife suma los cuadrados de sus distancias al promedio y los
        multiplica por (n - 1)/n antes de sacar la raíz.
      </p>
    </VizFrame>
  );
}
