import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { beta } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  expectedLoss,
  loss as lossValue,
  ZERO_ONE_TOLERANCE,
} from '../../../lib/inference/decision.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './DecisionRiskViz.module.css';
import { LOSS_NAMES, LOSS_OPTIONS, type Loss } from './shared.ts';

const STEPS = 50;
const GRID = 201;
const SUMMARY_COLORS: Record<Loss, string> = {
  cuadratica: DATA_COLORS.primary,
  absoluta: DATA_COLORS.olive,
  'cero-uno': DATA_COLORS.quaternary,
};

interface LossChoiceViewProps {
  title: string;
  loss: Loss;
  a: number;
  b: number;
  seed: SeedState;
}

/**
 * Uncertainty about the share of customers who renew is a Beta(a, b)
 * distribution. A candidate decision d sweeps [0, 1]; the lower chart traces
 * the expected loss of each d. Its minimum is the posterior mean for squared
 * loss, the median for absolute loss and (close to) the mode for 0-1 loss.
 */
export function LossChoiceView({ title, loss: l0, a: a0, b: b0, seed }: LossChoiceViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      { type: 'select', key: 'loss', label: 'Pérdida', options: LOSS_OPTIONS, default: l0 },
      {
        type: 'number',
        key: 'a',
        label: 'Parámetro a de la distribución Beta',
        symbol: 'a',
        min: 0.5,
        max: 20,
        step: 0.5,
        default: a0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'b',
        label: 'Parámetro b de la distribución Beta',
        symbol: 'b',
        min: 0.5,
        max: 20,
        step: 0.5,
        default: b0,
        digits: 1,
      },
    ],
    [l0, a0, b0],
  );
  const parameters = useParameters(definitions);
  const loss = String(parameters.values.loss) as Loss;
  const a = Number(parameters.values.a);
  const b = Number(parameters.values.b);
  const law = useMemo(() => beta(a, b), [a, b]);
  const density = (t: number) => law.pdf(t);
  const ds = useMemo(() => Array.from({ length: GRID }, (_, i) => i / (GRID - 1)), []);
  const curve = useMemo(
    () => ds.map((d) => expectedLoss((t) => law.pdf(t), loss, d, 500)),
    [ds, law, loss],
  );
  const argmin = ds[curve.indexOf(Math.min(...curve))] as number;
  const meanValue = a / (a + b);
  const medianValue = law.quantile(0.5);
  const modeValue = a > 1 && b > 1 ? (a - 1) / (a + b - 2) : a <= 1 && b > 1 ? 0 : 1;
  const { index: shown, playback } = useStepTimeline({
    count: STEPS,
    rate: 5,
    resetKey: `${loss}|${a}|${b}`,
  });
  const d = shown / STEPS;
  const limit = Math.round(d * (GRID - 1));
  const current = curve[limit] as number;
  const finished = shown >= STEPS;
  const summary = loss === 'cuadratica' ? meanValue : loss === 'absoluta' ? medianValue : modeValue;
  const summaryName = loss === 'cuadratica' ? 'media' : loss === 'absoluta' ? 'mediana' : 'moda';

  const header = finished
    ? `\\arg\\min_d \\mathbb{E}[L(\\theta, d)] = ${formatNumber(argmin, 3)}\\ \\approx\\ \\text{${summaryName}} = ${formatNumber(summary, 3)}`
    : `d = ${formatNumber(d, 2)}:\\quad \\mathbb{E}[L(\\theta, d)] = \\int_0^1 L(\\theta, d)\\,\\pi(\\theta)\\,d\\theta = ${formatNumber(current, 4)}`;
  const description =
    `Incertidumbre Beta(${a}, ${b}) sobre la proporción; pérdida ${LOSS_NAMES[loss]}. Decisión d = ${formatNumber(d, 2)}, pérdida esperada ${formatNumber(current, 4)}. ` +
    `Media ${formatNumber(meanValue, 3)}, mediana ${formatNumber(medianValue, 3)}, moda ${formatNumber(modeValue, 3)}; la decisión óptima es ${formatNumber(argmin, 3)}.`;
  const yDensity = Math.max(...ds.map(density).filter(Number.isFinite)) * 1.1;

  const markers: { v: number; label: string; color: string }[] = [
    { v: meanValue, label: 'media', color: SUMMARY_COLORS.cuadratica },
    { v: medianValue, label: 'mediana', color: SUMMARY_COLORS.absoluta },
    { v: modeValue, label: 'moda', color: SUMMARY_COLORS['cero-uno'] },
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Decisión d', value: formatNumber(d, 2), color: DATA_COLORS.highlight },
        { label: `Pérdida esperada (${LOSS_NAMES[loss]})`, value: formatNumber(current, 4) },
        {
          label: 'Media de la distribución',
          value: formatNumber(meanValue, 3),
          color: SUMMARY_COLORS.cuadratica,
        },
        { label: 'Mediana', value: formatNumber(medianValue, 3), color: SUMMARY_COLORS.absoluta },
        { label: 'Moda', value: formatNumber(modeValue, 3), color: SUMMARY_COLORS['cero-uno'] },
        {
          label: 'Decisión con menor pérdida esperada',
          value: finished ? formatNumber(argmin, 3) : 'pendiente',
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Densidad de θ', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: `Pérdida L(θ, d) con el d actual (escala propia)`,
          color: DATA_COLORS.highlight,
          shape: 'dashed',
        },
        { label: 'Pérdida esperada de cada decisión', color: DATA_COLORS.negative, shape: 'line' },
        ...markers.map((m) => ({ label: m.label, color: m.color, shape: 'dashed' as const })),
      ]}
      description={description}
      dataTable={{
        caption: 'Pérdida esperada según la decisión',
        columns: ['d', 'Pérdida esperada'],
        rows: ds
          .filter((_, i) => i % 10 === 0)
          .map((v) => [formatNumber(v, 2), formatNumber(curve[ds.indexOf(v)] as number, 4)]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label="Distribución de la proporción y pérdida de la decisión actual"
        aspect={0.4}
        minHeight={200}
        maxHeight={300}
        margins={{ top: 18, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([0, 1])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear().domain([0, yDensity]).range([bottom, box.inner.top]).clamp(true);
          const lossMax = Math.max(...ds.map((t) => lossValue(loss, t, d)), 1e-9);
          const yl = scaleLinear().domain([0, lossMax]).range([bottom, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Densidad de θ"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Proporción de clientes que renuevan θ"
              />
              <g aria-hidden="true">
                <polygon
                  points={[
                    `${x(0)},${bottom}`,
                    ...ds.map((t) => `${x(t)},${y(density(t))}`),
                    `${x(1)},${bottom}`,
                  ].join(' ')}
                  fill={DATA_COLORS.neutral}
                  opacity={0.25}
                />
                <polyline
                  points={ds.map((t) => `${x(t)},${yl(lossValue(loss, t, d))}`).join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
                {markers.map((m) => (
                  <line
                    key={m.label}
                    x1={x(m.v)}
                    x2={x(m.v)}
                    y1={box.inner.top}
                    y2={bottom}
                    stroke={m.color}
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                ))}
                <line
                  x1={x(d)}
                  x2={x(d)}
                  y1={box.inner.top - 6}
                  y2={bottom}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2.5}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label="Pérdida esperada de cada decisión"
        aspect={0.35}
        minHeight={180}
        maxHeight={260}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([0, 1])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, Math.max(...curve) * 1.05])
            .range([bottom, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Pérdida esperada"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Decisión d (proporción anunciada)"
              />
              <g aria-hidden="true">
                <polyline
                  points={curve
                    .slice(0, limit + 1)
                    .map((v, i) => `${x(ds[i] as number)},${y(v)}`)
                    .join(' ')}
                  fill="none"
                  stroke={DATA_COLORS.negative}
                  strokeWidth={2.5}
                />
                <circle cx={x(d)} cy={y(current)} r={5} fill={DATA_COLORS.highlight} />
                {finished && (
                  <circle
                    cx={x(argmin)}
                    cy={y(Math.min(...curve))}
                    r={7}
                    fill="none"
                    stroke={DATA_COLORS.negative}
                    strokeWidth={3}
                  />
                )}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, la incertidumbre sobre la proporción θ y, punteada, la pérdida que causaría anunciar
        el valor d actual para cada θ posible. Abajo, el promedio de esa pérdida pesado por la
        densidad: la decisión óptima es el punto más bajo. Con pérdida 0-1 se pierde 1 si el error
        supera {ZERO_ONE_TOLERANCE}.
      </p>
    </VizFrame>
  );
}
