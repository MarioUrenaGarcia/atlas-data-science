import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { beta } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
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
import { estimators, THETA_STEPS } from './shared.ts';

const GRID = 201;
const SHOWN = ['emv', 'minimax', 'previa', 'constante'];

interface BayesRiskViewProps {
  title: string;
  n: number;
  a: number;
  b: number;
  seed: SeedState;
}

/**
 * The Bayes risk averages each risk function with the prior density. The
 * upper chart shows the risks, the lower one the products R(theta) pi(theta)
 * whose areas accumulate as theta sweeps [0, 1]. The posterior mean under the
 * same Beta prior has the smallest area.
 */
export function BayesRiskView({ title, n: n0, a: a0, b: b0, seed }: BayesRiskViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Clientes encuestados',
        symbol: 'n',
        min: 1,
        max: 100,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'a',
        label: 'Parámetro a de la previa Beta',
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
        label: 'Parámetro b de la previa Beta',
        symbol: 'b',
        min: 0.5,
        max: 20,
        step: 0.5,
        default: b0,
        digits: 1,
      },
    ],
    [n0, a0, b0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const a = Number(parameters.values.a);
  const b = Number(parameters.values.b);
  const list = useMemo(
    () => estimators(n, a, b, 'cuadratica').filter((e) => SHOWN.includes(e.id)),
    [n, a, b],
  );
  const prior = useMemo(() => beta(a, b), [a, b]);
  // Midpoints avoid the infinite prior density at 0 or 1 when a or b is below 1.
  const thetas = useMemo(() => Array.from({ length: GRID }, (_, i) => (i + 0.5) / GRID), []);
  const priorValues = thetas.map((t) => prior.pdf(t));
  const risks = useMemo(() => list.map((e) => thetas.map((t) => e.risk(t))), [list, thetas]);
  const products = risks.map((c) => c.map((v, i) => v * (priorValues[i] as number)));
  const { index: shown, playback } = useStepTimeline({
    count: THETA_STEPS,
    rate: 5,
    resetKey: `${n}|${a}|${b}`,
  });
  const limit = Math.round((shown / THETA_STEPS) * (GRID - 1));
  const partial = products.map((p) => p.slice(0, limit + 1).reduce((s, v) => s + v, 0) / GRID);
  const total = products.map((p) => p.reduce((s, v) => s + v, 0) / GRID);
  const finished = shown >= THETA_STEPS;
  const best = total.indexOf(Math.min(...total));
  const theta = thetas[limit] as number;

  const header = finished
    ? `r(\\pi, \\delta) = \\int_0^1 R(\\theta, \\delta)\\,\\pi(\\theta)\\,d\\theta:\\ ` +
      list
        .map((e, k) => `${e.tex.split(' = ')[0]}: ${formatNumber(total[k] as number, 5)}`)
        .join(',\\ ')
    : `\\int_0^{${formatNumber(theta, 2)}} R(\\theta, \\delta)\\,\\pi(\\theta)\\,d\\theta:\\ ` +
      list
        .map((e, k) => `${e.tex.split(' = ')[0]}: ${formatNumber(partial[k] as number, 5)}`)
        .join(',\\ ');
  const description =
    `Previa Beta(${a}, ${b}) y n = ${n}. Riesgo de Bayes acumulado hasta θ = ${formatNumber(theta, 2)}: ` +
    list.map((e, k) => `${e.label} ${formatNumber(partial[k] as number, 5)}`).join('; ') +
    (finished ? `. El menor riesgo de Bayes es el de ${list[best]?.label}.` : '.');
  const yRisk = Math.max(...risks.flat()) * 1.1 || 1;
  const yProd = Math.max(...products.flat().filter(Number.isFinite)) * 1.1 || 1;
  const yPrior = Math.max(...priorValues.filter(Number.isFinite)) * 1.1 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Hasta θ', value: formatNumber(theta, 2), color: DATA_COLORS.highlight },
        ...list.map((e, k) => ({
          label: `Riesgo de Bayes de ${e.label}`,
          value:
            formatNumber(partial[k] as number, 5) + (finished && k === best ? ' (el menor)' : ''),
          color: e.color,
        })),
        { label: 'Media de la previa', value: formatNumber(a / (a + b), 3) },
      ]}
      legend={[
        ...list.map((e) => ({ label: e.label, color: e.color, shape: 'line' as const })),
        { label: 'Densidad de la previa', color: DATA_COLORS.neutral, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Riesgo de Bayes de cada estimador',
        columns: ['Estimador', 'Riesgo de Bayes'],
        rows: list.map((e, k) => [e.label, formatNumber(total[k] as number, 5)]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label="Funciones de riesgo y previa"
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 14, right: 12, bottom: 46, left: 60 }}
        >
          {(box) => {
            const bottom = box.inner.top + box.inner.height;
            const x = scaleLinear()
              .domain([0, 1])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear().domain([0, yRisk]).range([bottom, box.inner.top]);
            const yp = scaleLinear().domain([0, yPrior]).range([bottom, box.inner.top]).clamp(true);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="Riesgo R(θ, δ)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={bottom}
                  ticks={5}
                  label="Proporción θ"
                />
                <g aria-hidden="true">
                  <polygon
                    points={[
                      `${x(0)},${bottom}`,
                      ...thetas.map((t, i) => `${x(t)},${yp(priorValues[i] as number)}`),
                      `${x(1)},${bottom}`,
                    ].join(' ')}
                    fill={DATA_COLORS.neutral}
                    opacity={0.18}
                  />
                  {risks.map((c, k) => (
                    <polyline
                      key={k}
                      points={c.map((v, i) => `${x(thetas[i] as number)},${y(v)}`).join(' ')}
                      fill="none"
                      stroke={list[k]?.color}
                      strokeWidth={2.5}
                    />
                  ))}
                  <line
                    x1={x(theta)}
                    x2={x(theta)}
                    y1={box.inner.top}
                    y2={bottom}
                    stroke={DATA_COLORS.highlight}
                    strokeDasharray="3 3"
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label="Riesgo multiplicado por la previa"
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 14, right: 12, bottom: 46, left: 60 }}
        >
          {(box) => {
            const bottom = box.inner.top + box.inner.height;
            const x = scaleLinear()
              .domain([0, 1])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear().domain([0, yProd]).range([bottom, box.inner.top]).clamp(true);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="R(θ, δ) π(θ)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={bottom}
                  ticks={5}
                  label="Proporción θ"
                />
                <g aria-hidden="true">
                  {products.map((p, k) => (
                    <polyline
                      key={k}
                      points={p
                        .slice(0, limit + 1)
                        .map((v, i) => `${x(thetas[i] as number)},${y(v)}`)
                        .join(' ')}
                      fill="none"
                      stroke={list[k]?.color}
                      strokeWidth={2.5}
                    />
                  ))}
                  <line
                    x1={x(theta)}
                    x2={x(theta)}
                    y1={box.inner.top}
                    y2={bottom}
                    stroke={DATA_COLORS.highlight}
                    strokeDasharray="3 3"
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
      <p className={styles.note}>
        Izquierda: riesgo de cada estimador con pérdida cuadrática y, sombreada, la previa (en su
        propia escala). Derecha: el producto del riesgo por la previa; el área bajo cada curva es su
        riesgo de Bayes, que se acumula conforme avanza θ.
      </p>
    </VizFrame>
  );
}
