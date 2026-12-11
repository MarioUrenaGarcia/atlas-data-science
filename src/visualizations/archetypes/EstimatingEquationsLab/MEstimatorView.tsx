import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  DEFAULT_TUNING,
  mEstimateLocation,
  mObjective,
  psi,
  robustScale,
  type LossId,
} from '../../../lib/inference/robust.ts';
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
import styles from './EstimatingEquationsLab.module.css';

const STEPS = 40;
const STEPS_PER_SECOND = 6;
const CURVE_POINTS = 240;
const PSI_LIMIT = 8;

const LOSS_NAMES: Record<LossId, string> = {
  cuadratica: 'Cuadrática (media)',
  absoluta: 'Absoluta (mediana)',
  huber: 'Huber',
  tukey: 'Bicuadrada de Tukey',
};

const LOSS_COLORS: Record<LossId, string> = {
  cuadratica: DATA_COLORS.primary,
  absoluta: DATA_COLORS.secondary,
  huber: DATA_COLORS.tertiary,
  tukey: DATA_COLORS.quaternary,
};

const LOSS_TEX: Record<LossId, string> = {
  cuadratica: '\\psi(u) = u',
  absoluta: '\\psi(u) = \\operatorname{sign}(u)',
  huber: '\\psi(u) = \\max(-k, \\min(k, u))',
  tukey: '\\psi(u) = u\\,(1 - u^2/k^2)^2\\,\\mathbf{1}\\{|u| \\le k\\}',
};

const ALL_LOSSES: LossId[] = ['cuadratica', 'absoluta', 'huber', 'tukey'];

interface MEstimatorViewProps {
  title: string;
  data: number[];
  loss: LossId;
  k: number | undefined;
  outlier: number;
}

/**
 * Location M-estimates while one observation is dragged away from the rest.
 * The mean follows it without limit, the median barely moves, Huber's
 * estimate moves a bounded amount and Tukey's ignores it once it is far.
 * The objective sum rho((x - m) / s) and the influence function psi show why.
 */
export function MEstimatorView({ title, data, loss: l0, k: k0, outlier }: MEstimatorViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'loss',
        label: 'Función de pérdida',
        options: ALL_LOSSES.map((value) => ({ value, label: LOSS_NAMES[value] })),
        default: l0,
      },
      {
        type: 'number',
        key: 'k',
        label: 'Constante de ajuste',
        symbol: 'k',
        min: 0.5,
        max: 8,
        step: 0.005,
        default: k0 ?? DEFAULT_TUNING[l0 === 'tukey' ? 'tukey' : 'huber'],
        digits: 3,
        shownWhen: { key: 'loss', values: ['huber', 'tukey'] },
      },
    ],
    [l0, k0],
  );
  const parameters = useParameters(definitions);
  const loss = String(parameters.values.loss) as LossId;
  const k = Number(parameters.values.k);
  const center = data.reduce((a, b) => a + b, 0) / data.length;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(String(run), () =>
    reducedMotion ? STEPS : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
  });
  const position = center + ((outlier - center) * step) / STEPS;
  const sample = [...data, position];
  const scale = robustScale(sample);
  const kFor = (l: LossId) => (l === loss ? k : DEFAULT_TUNING[l]);
  const estimates = ALL_LOSSES.map((l) => mEstimateLocation(sample, l, kFor(l), scale));
  const chosen = estimates[ALL_LOSSES.indexOf(loss)] ?? center;
  const residual = (position - chosen) / scale;
  const lo = Math.min(...data, center, outlier) - 1.5 * scale;
  const hi = Math.max(...data, center, outlier) + 1.5 * scale;
  const ms = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => lo + ((hi - lo) * i) / CURVE_POINTS,
  );
  const objective = ms.map((m) => mObjective(sample, m, loss, k, scale));
  const objMin = Math.min(...objective);
  const objMax = Math.max(...objective);
  const us = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => -PSI_LIMIT + (2 * PSI_LIMIT * i) / CURVE_POINTS,
  );
  const psis = us.map((u) => psi(loss, u, k));
  const psiMax = Math.max(1.2, ...psis.map(Math.abs)) * 1.15;
  const header = `x_{\\text{atípico}} = ${formatNumber(position, 2)}:\\quad \\sum_i \\psi\\Big(\\frac{x_i - \\hat{m}}{s}\\Big) = 0,\\quad ${LOSS_TEX[loss]}${loss === 'huber' || loss === 'tukey' ? `,\\ k = ${formatNumber(k, 3)}` : ''},\\quad s = ${formatNumber(scale, 3)},\\quad \\hat{m} = ${formatNumber(chosen, 3)}`;
  const description =
    `${data.length} datos cerca de ${formatNumber(center, 2)} y un dato atípico en ${formatNumber(position, 2)}. ` +
    ALL_LOSSES.map((l, i) => `${LOSS_NAMES[l]}: ${formatNumber(estimates[i] ?? 0, 3)}`).join('; ') +
    `. El residuo estandarizado del atípico con la pérdida ${LOSS_NAMES[loss].toLowerCase()} es ${formatNumber(residual, 2)} y su influencia psi vale ${formatNumber(psi(loss, residual, k), 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Posición del atípico', value: formatNumber(position, 2) },
        ...ALL_LOSSES.map((l, i) => ({
          label: LOSS_NAMES[l],
          value: formatNumber(estimates[i] ?? 0, 3),
          color: LOSS_COLORS[l],
        })),
        { label: 'Influencia ψ del atípico', value: formatNumber(psi(loss, residual, k), 3) },
      ]}
      legend={[
        { label: 'Datos', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Dato atípico', color: DATA_COLORS.text, shape: 'circle' },
        ...ALL_LOSSES.map((l) => ({
          label: LOSS_NAMES[l],
          color: LOSS_COLORS[l],
          shape: 'line' as const,
        })),
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={`Datos y estimaciones de localización. ${description}`}
        aspect={0.18}
        minHeight={120}
        maxHeight={170}
        margins={{ top: 14, right: 20, bottom: 40, left: 20 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const mid = box.inner.top + box.inner.height / 2;
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="x"
              />
              <g aria-hidden="true">
                {ALL_LOSSES.map((l, i) => (
                  <line
                    key={l}
                    x1={x(estimates[i] ?? center)}
                    x2={x(estimates[i] ?? center)}
                    y1={box.inner.top}
                    y2={box.inner.top + box.inner.height}
                    stroke={LOSS_COLORS[l]}
                    strokeWidth={l === loss ? 4 : 2}
                  />
                ))}
                {data.map((v, i) => (
                  <circle key={i} cx={x(v)} cy={mid} r={5} fill={DATA_COLORS.neutral} />
                ))}
                <circle cx={x(position)} cy={mid} r={7} fill={DATA_COLORS.text} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <div className={styles.pair}>
        <ChartSvg
          label={`Función objetivo de la pérdida ${LOSS_NAMES[loss].toLowerCase()}, con mínimo en ${formatNumber(chosen, 3)}.`}
          aspect={0.7}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([lo, hi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([objMin, objMax + (objMax - objMin) * 0.05 || objMin + 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  format={(v) => formatNumber(v, 1)}
                  label="Σ ρ((xᵢ - m)/s)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="m"
                />
                <g aria-hidden="true">
                  <polyline
                    points={ms.map((m, i) => `${x(m)},${y(objective[i] ?? objMin)}`).join(' ')}
                    fill="none"
                    stroke={LOSS_COLORS[loss]}
                    strokeWidth={2.5}
                  />
                  <circle
                    cx={x(chosen)}
                    cy={y(mObjective(sample, chosen, loss, k, scale))}
                    r={6}
                    fill={LOSS_COLORS[loss]}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Función de influencia psi; el atípico tiene residuo estandarizado ${formatNumber(residual, 2)}.`}
          aspect={0.7}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 12, right: 16, bottom: 46, left: 48 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([-PSI_LIMIT, PSI_LIMIT])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([-psiMax, psiMax])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            const u = Math.max(-PSI_LIMIT, Math.min(PSI_LIMIT, residual));
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="ψ(u)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={8}
                  label="Residuo estandarizado u"
                />
                <g aria-hidden="true">
                  <polyline
                    points={us.map((v, i) => `${x(v)},${y(psis[i] ?? 0)}`).join(' ')}
                    fill="none"
                    stroke={LOSS_COLORS[loss]}
                    strokeWidth={2.5}
                  />
                  <circle cx={x(u)} cy={y(psi(loss, residual, k))} r={6} fill={DATA_COLORS.text} />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
