import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DEFAULT_TUNING, psi, rho, robustScale } from '../../../lib/inference/robust.ts';
import { irlsWeight, mLocationTrace } from '../../../lib/inference/robustness.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, median } from '../../../lib/stats/index.ts';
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
import { drawPackages, PACKAGE_MEAN } from './shared.ts';

const ITERATIONS = 12;
const CLEAN = 14;
const U_RANGE = 7;
const CURVE_POINTS = 141;

type Loss = 'huber' | 'tukey';

interface LossViewProps {
  title: string;
  loss: Loss;
  k: number;
  outliers: number;
  seed: SeedState;
}

const TEX: Record<Loss, { rho: string; psi: string; name: string }> = {
  huber: {
    rho: '\\rho_k(u) = \\begin{cases} u^2/2 & |u| \\le k \\\\ k|u| - k^2/2 & |u| > k \\end{cases}',
    psi: '\\psi_k(u) = \\max(-k, \\min(k, u))',
    name: 'Huber',
  },
  tukey: {
    rho: '\\rho_k(u) = \\frac{k^2}{6}\\Big[1 - \\big(1 - (u/k)^2\\big)^3\\Big] \\text{ si } |u| \\le k',
    psi: '\\psi_k(u) = u\\big(1 - (u/k)^2\\big)^2\\,\\mathbf{1}\\{|u| \\le k\\}',
    name: 'bicuadrada de Tukey',
  },
};

/**
 * The loss rho, its derivative psi and the IRLS weight psi(u)/u for Huber or
 * the Tukey bisquare, next to the iterations of the location estimate on
 * package weights with a few mislabeled heavy packages. The weight of each
 * package is drawn as the size of its dot.
 */
export function LossView({ title, loss: l0, k: k0, outliers: o0, seed }: LossViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'loss',
        label: 'Función',
        options: [
          { value: 'huber', label: 'Huber' },
          { value: 'tukey', label: 'Bicuadrada de Tukey' },
        ],
        default: l0,
      },
      {
        type: 'number',
        key: 'k',
        label: 'Constante de ajuste',
        symbol: 'k',
        min: 0.5,
        max: 8,
        step: 0.05,
        default: k0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'outliers',
        label: 'Paquetes mal etiquetados',
        min: 0,
        max: 5,
        step: 1,
        default: o0,
      },
    ],
    [l0, k0, o0],
  );
  const parameters = useParameters(definitions);
  const loss = String(parameters.values.loss) as Loss;
  const k = Number(parameters.values.k);
  const outliers = Number(parameters.values.outliers);

  const data = useMemo(() => {
    const clean = drawPackages(new Random(seed.seed), CLEAN);
    return [...clean, ...Array.from({ length: outliers }, (_, i) => PACKAGE_MEAN + 6 + 1.5 * i)];
  }, [seed.seed, outliers]);
  const scale = robustScale(data);
  // Starting at the mean shows how the iterations take the weight away from the heavy packages.
  const trace = useMemo(
    () => mLocationTrace(data, loss, k, ITERATIONS, mean(data), scale),
    [data, loss, k, scale],
  );
  const { index: shown, playback } = useStepTimeline({
    count: trace.length - 1,
    rate: 1.5,
    resetKey: `${seed.seed}|${loss}|${k}|${outliers}`,
  });
  const step = trace[shown] as (typeof trace)[number];
  const us = Array.from(
    { length: CURVE_POINTS },
    (_, i) => -U_RANGE + (2 * U_RANGE * i) / (CURVE_POINTS - 1),
  );
  const tex = TEX[loss];
  const header =
    shown === 0
      ? `${tex.psi},\\quad \\text{inicio en } \\bar{x} = ${formatNumber(step.estimate, 3)}`
      : `\\hat{\\mu}^{(${shown})} = \\frac{\\sum_i w_i x_i}{\\sum_i w_i} = ${formatNumber(step.estimate, 3)},\\quad w_i = \\frac{\\psi_k(u_i)}{u_i},\\ u_i = \\frac{x_i - \\hat{\\mu}^{(${shown - 1})}}{\\hat{s}}`;
  const outlierWeights = step.weights.slice(CLEAN);
  const description =
    `Función ${tex.name} con k = ${formatNumber(k, 2)}; ${CLEAN} paquetes correctos y ${outliers} mal etiquetados. Iteración ${shown}: estimación ${formatNumber(step.estimate, 3)} kg` +
    (outliers
      ? `; peso de los mal etiquetados: ${outlierWeights.map((w) => formatNumber(w, 2)).join(', ')}.`
      : '.');

  const small = (title2: string, f: (u: number) => number, yLabel: string, mark?: number[]) => (
    <ChartSvg
      label={title2}
      aspect={0.85}
      minHeight={170}
      maxHeight={240}
      margins={{ top: 18, right: 10, bottom: 40, left: 48 }}
    >
      {(box) => {
        const bottom = box.inner.top + box.inner.height;
        const vals = us.map(f);
        const lo = Math.min(0, ...vals);
        const hi = Math.max(...vals) * 1.1 || 1;
        const x = scaleLinear()
          .domain([-U_RANGE, U_RANGE])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear().domain([lo, hi]).range([bottom, box.inner.top]);
        return (
          <g>
            <text x={box.inner.left} y={box.inner.top - 6} className={styles.chartLabel}>
              {title2}
            </text>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={3}
              label={yLabel}
            />
            <Axis
              scale={x}
              orientation="bottom"
              position={bottom}
              ticks={5}
              label="Residuo estandarizado u"
            />
            <g aria-hidden="true">
              <polyline
                points={us.map((u, i) => `${x(u)},${y(vals[i] as number)}`).join(' ')}
                fill="none"
                stroke={DATA_COLORS.primary}
                strokeWidth={2.5}
              />
              {[-k, k].map((v) => (
                <line
                  key={v}
                  x1={x(v)}
                  x2={x(v)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 3"
                />
              ))}
              {mark?.map((u, i) => (
                <circle
                  key={i}
                  cx={x(Math.max(-U_RANGE, Math.min(U_RANGE, u)))}
                  cy={y(f(u))}
                  r={3.5}
                  fill={i >= CLEAN ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                />
              ))}
            </g>
          </g>
        );
      }}
    </ChartSvg>
  );
  const residuals = data.map((x) => (x - step.estimate) / scale);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `Estimación en la iteración ${shown}`,
          value: `${formatNumber(step.estimate, 3)} kg`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Media de todos los paquetes',
          value: `${formatNumber(mean(data), 3)} kg`,
          color: DATA_COLORS.negative,
        },
        { label: 'Mediana', value: `${formatNumber(median(data), 3)} kg` },
        { label: 'Escala fija ŝ = 1.4826 × MAD', value: `${formatNumber(scale, 3)} kg` },
        ...(outliers
          ? [
              {
                label: 'Peso del paquete mal etiquetado más ligero',
                value: formatNumber(outlierWeights[0] as number, 3),
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
        { label: 'Constante de 95 % de eficiencia', value: formatNumber(DEFAULT_TUNING[loss], 3) },
      ]}
      legend={[
        { label: 'Paquete correcto', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Paquete mal etiquetado', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Estimación actual', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Media', color: DATA_COLORS.negative, shape: 'dashed' },
        { label: 'Límites ±k', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: `Pesos IRLS en la iteración ${shown}`,
        columns: ['Paquete', 'Peso (kg)', 'Residuo estandarizado', 'Peso en el promedio'],
        rows: data.map((x, i) => [
          i + 1,
          formatNumber(x, 3),
          formatNumber(residuals[i] as number, 2),
          formatNumber(step.weights[i] as number, 3),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        {small('ρ(u): pérdida', (u) => rho(loss, u, k), 'ρ(u)', residuals)}
        {small('ψ(u): influencia', (u) => psi(loss, u, k), 'ψ(u)', residuals)}
        {small('w(u) = ψ(u)/u: peso', (u) => irlsWeight(loss, u, k), 'w(u)', residuals)}
      </div>
      <ChartSvg
        label="Paquetes con su peso en el promedio"
        aspect={0.18}
        minHeight={100}
        maxHeight={130}
        margins={{ top: 10, right: 16, bottom: 40, left: 48 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([Math.min(...data) - 0.5, Math.max(...data) + 0.5])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Peso del paquete (kg)"
              />
              <g aria-hidden="true">
                <line
                  x1={x(mean(data))}
                  x2={x(mean(data))}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.negative}
                  strokeDasharray="5 4"
                />
                <line
                  x1={x(step.estimate)}
                  x2={x(step.estimate)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.primary}
                  strokeWidth={3}
                />
                {data.map((v, i) => (
                  <circle
                    key={i}
                    cx={x(v)}
                    cy={bottom - 16 - (i % 3) * 5}
                    r={2 + 6 * Math.max(0, step.weights[i] as number)}
                    fill={i >= CLEAN ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                    opacity={0.8}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, la pérdida ρ, su derivada ψ y el peso w = ψ/u en función del residuo estandarizado;
        los puntos son los paquetes en la iteración actual. Abajo, cada paquete con un tamaño
        proporcional a su peso en el promedio; la línea azul es la estimación y la punteada, la
        media.
      </p>
    </VizFrame>
  );
}
