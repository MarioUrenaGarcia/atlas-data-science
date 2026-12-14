import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  ladLine,
  mRegressionTrace,
  weightedLine,
  type Line,
} from '../../../lib/inference/robustness.ts';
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
import styles from './RobustnessLab.module.css';

const N = 30;
const TRUE_LINE: Line = { intercept: 8, slope: 0.15 };
const NOISE = 2;
const ITERATIONS = 15;

type OutlierKind = 'vertical' | 'apalancamiento';
type Loss = 'huber' | 'tukey';
type Start = 'mco' | 'lad';

interface RegressionViewProps {
  title: string;
  outliers: number;
  kind: OutlierKind;
  loss: Loss;
  start: Start;
  seed: SeedState;
}

/**
 * Monthly gas use against floor area of homes, with a few bad records:
 * readings far too high (vertical outliers) or huge areas with low use
 * (leverage points). Least squares is fixed; the M-regression line moves
 * through its IRLS iterations from the chosen starting line.
 */
export function RegressionView({
  title,
  outliers: o0,
  kind: t0,
  loss: l0,
  start: s0,
  seed,
}: RegressionViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'outliers',
        label: 'Registros erróneos',
        min: 0,
        max: 10,
        step: 1,
        default: o0,
      },
      {
        type: 'select',
        key: 'kind',
        label: 'Tipo de error',
        options: [
          { value: 'vertical', label: 'Consumo muy alto (atípico vertical)' },
          { value: 'apalancamiento', label: 'Superficie enorme y consumo bajo (apalancamiento)' },
        ],
        default: t0,
      },
      {
        type: 'select',
        key: 'loss',
        label: 'Función de pérdida',
        options: [
          { value: 'huber', label: 'Huber' },
          { value: 'tukey', label: 'Bicuadrada de Tukey' },
        ],
        default: l0,
      },
      {
        type: 'select',
        key: 'start',
        label: 'Recta inicial',
        options: [
          { value: 'mco', label: 'Mínimos cuadrados' },
          { value: 'lad', label: 'Mínimas desviaciones absolutas' },
        ],
        default: s0,
      },
    ],
    [o0, t0, l0, s0],
  );
  const parameters = useParameters(definitions);
  const outliers = Number(parameters.values.outliers);
  const kind = String(parameters.values.kind) as OutlierKind;
  const loss = String(parameters.values.loss) as Loss;
  const start = String(parameters.values.start) as Start;

  const { x, y } = useMemo(() => {
    const g = new Random(seed.seed);
    const xs = Array.from({ length: N }, () => Math.round(g.uniform(40, 140)));
    const ys = xs.map(
      (v) => Math.round((TRUE_LINE.intercept + TRUE_LINE.slope * v + g.normal(0, NOISE)) * 10) / 10,
    );
    for (let i = 0; i < outliers; i += 1) {
      if (kind === 'vertical') {
        // High readings on the largest homes tilt the least squares slope upward.
        xs[i] = 120 + 4 * i;
        ys[i] =
          Math.round(
            (TRUE_LINE.intercept + TRUE_LINE.slope * (xs[i] as number) + 18 + 2 * g.uniform()) * 10,
          ) / 10;
      } else {
        xs[i] = 230 + 6 * i;
        ys[i] = Math.round((12 + g.normal(0, 1)) * 10) / 10;
      }
    }
    return { x: xs, y: ys };
  }, [seed.seed, outliers, kind]);
  const ols = useMemo(
    () =>
      weightedLine(
        x,
        y,
        x.map(() => 1),
      ),
    [x, y],
  );
  const startLine = useMemo(() => (start === 'mco' ? ols : ladLine(x, y)), [start, ols, x, y]);
  const trace = useMemo(
    () => mRegressionTrace(x, y, loss, startLine, undefined, ITERATIONS),
    [x, y, loss, startLine],
  );
  const { index: shown, playback } = useStepTimeline({
    count: trace.length - 1,
    rate: 1.5,
    resetKey: `${seed.seed}|${outliers}|${kind}|${loss}|${start}`,
  });
  const step = trace[shown] as (typeof trace)[number];
  const header = `\\hat{y} = ${formatNumber(step.line.intercept, 2)} + ${formatNumber(step.line.slope, 4)}\\,x\\quad (\\text{iteración } ${shown}),\\qquad \\text{MCO: } ${formatNumber(ols.intercept, 2)} + ${formatNumber(ols.slope, 4)}\\,x`;
  const badWeights = step.weights.slice(0, outliers);
  const description =
    `${N} viviendas con ${outliers} registros erróneos de tipo ${kind}. Mínimos cuadrados: pendiente ${formatNumber(ols.slope, 4)}; ` +
    `regresión ${loss === 'huber' ? 'de Huber' : 'bicuadrada'} desde ${start === 'mco' ? 'mínimos cuadrados' : 'desviaciones absolutas'}, iteración ${shown}: pendiente ${formatNumber(step.line.slope, 4)}. ` +
    `Pendiente real ${TRUE_LINE.slope}.`;
  const xMax = Math.max(150, ...x) + 5;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Pendiente real (m³ por m²)',
          value: formatNumber(TRUE_LINE.slope, 4),
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Pendiente de mínimos cuadrados',
          value: formatNumber(ols.slope, 4),
          color: DATA_COLORS.negative,
        },
        {
          label: `Pendiente robusta, iteración ${shown}`,
          value: formatNumber(step.line.slope, 4),
          color: DATA_COLORS.primary,
        },
        { label: 'Escala de residuos ŝ', value: formatNumber(step.scale, 3) },
        ...(outliers
          ? [
              {
                label: 'Peso medio de los registros erróneos',
                value: formatNumber(badWeights.reduce((a, b) => a + b, 0) / outliers, 3),
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Vivienda bien registrada', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Registro erróneo', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Mínimos cuadrados', color: DATA_COLORS.negative, shape: 'line' },
        {
          label: 'Regresión robusta (iteración actual)',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Recta verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: `Pesos de cada vivienda en la iteración ${shown}`,
        columns: ['Vivienda', 'Superficie (m²)', 'Consumo (m³)', 'Peso'],
        rows: x.map((v, i) => [
          i + 1,
          v,
          formatNumber(y[i] as number, 1),
          formatNumber(step.weights[i] as number, 3),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.62}
        minHeight={280}
        maxHeight={440}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const sx = scaleLinear()
            .domain([30, xMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const yHi = Math.max(...y) + 3;
          const sy = scaleLinear().domain([0, yHi]).range([bottom, box.inner.top]).clamp(true);
          const seg = (l: Line, color: string, width: number, dash?: string) => (
            <line
              x1={sx(30)}
              y1={sy(l.intercept + l.slope * 30)}
              x2={sx(xMax)}
              y2={sy(l.intercept + l.slope * xMax)}
              stroke={color}
              strokeWidth={width}
              strokeDasharray={dash}
            />
          );
          return (
            <g>
              <Axis
                scale={sy}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Consumo de gas (m³ al mes)"
              />
              <Axis
                scale={sx}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Superficie de la vivienda (m²)"
              />
              <g aria-hidden="true">
                {seg(TRUE_LINE, DATA_COLORS.tertiary, 2, '6 4')}
                {seg(ols, DATA_COLORS.negative, 2.5)}
                {seg(step.line, DATA_COLORS.primary, 3)}
                {x.map((v, i) => (
                  <circle
                    key={i}
                    cx={sx(v)}
                    cy={sy(y[i] as number)}
                    r={2.5 + 5 * Math.max(0, step.weights[i] as number)}
                    fill={i < outliers ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                    opacity={0.85}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada punto es una vivienda; su tamaño es el peso que le da la regresión robusta en la
        iteración actual. La recta roja (mínimos cuadrados) da el mismo peso a todas; la azul reduce
        el peso de los residuos grandes paso a paso. La verde punteada es la relación verdadera.
      </p>
    </VizFrame>
  );
}
