import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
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
import type { HIGHLIGHTS } from './schema.ts';
import { estimators, LOSS_NAMES, LOSS_OPTIONS, THETA_STEPS, type Loss } from './shared.ts';

type Highlight = (typeof HIGHLIGHTS)[number];

const GRID = 201;
const SHOWN: Record<Highlight, string[]> = {
  ninguno: ['emv', 'laplace', 'minimax', 'constante'],
  minimax: ['emv', 'laplace', 'minimax', 'constante'],
  admisibilidad: ['emv', 'mitad', 'minimax'],
};

interface RiskViewProps {
  title: string;
  n: number;
  loss: Loss;
  a: number;
  b: number;
  highlight: Highlight;
  seed: SeedState;
}

/**
 * Risk functions R(theta, delta) of several estimators of the share of
 * customers who renew. A vertical line sweeps the true share and the curves
 * are traced as it moves. "minimax" adds each estimator's maximum risk;
 * "admisibilidad" shades where one estimator dominates another.
 */
export function RiskView({
  title,
  n: n0,
  loss: l0,
  a: a0,
  b: b0,
  highlight: h0,
  seed,
}: RiskViewProps) {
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
      { type: 'select', key: 'loss', label: 'Pérdida', options: LOSS_OPTIONS, default: l0 },
      {
        type: 'select',
        key: 'highlight',
        label: 'Resaltar',
        options: [
          { value: 'ninguno', label: 'Solo las curvas de riesgo' },
          { value: 'minimax', label: 'Riesgo máximo de cada estimador' },
          { value: 'admisibilidad', label: 'Dominancia entre estimadores' },
        ],
        default: h0,
      },
    ],
    [n0, l0, h0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const loss = String(parameters.values.loss) as Loss;
  const highlight = String(parameters.values.highlight) as Highlight;
  const all = useMemo(() => estimators(n, a0, b0, loss), [n, a0, b0, loss]);
  const list = all.filter((e) => SHOWN[highlight].includes(e.id));
  const thetas = useMemo(() => Array.from({ length: GRID }, (_, i) => i / (GRID - 1)), []);
  const curves = useMemo(() => list.map((e) => thetas.map((t) => e.risk(t))), [list, thetas]);
  const maxima = curves.map((c) => Math.max(...c));
  const bayesUniform = curves.map((c) => c.reduce((s, v) => s + v, 0) / c.length);
  const { index: shown, playback } = useStepTimeline({
    count: THETA_STEPS,
    rate: 5,
    resetKey: `${n}|${loss}|${highlight}`,
  });
  const theta = shown / THETA_STEPS;
  const limit = Math.round((shown / THETA_STEPS) * (GRID - 1));
  const current = list.map((e) => e.risk(theta));
  const finished = shown >= THETA_STEPS;
  const best = maxima.indexOf(Math.min(...maxima));

  const header =
    finished && highlight === 'minimax'
      ? `\\max_\\theta R(\\theta, \\delta):\\ ${list.map((e, k) => `${e.tex.split(' = ')[0]}: ${formatNumber(maxima[k] as number, 4)}`).join(',\\ ')}`
      : `R(\\theta, \\delta) = \\mathbb{E}_\\theta\\big[L(\\theta, \\delta(X))\\big],\\quad \\theta = ${formatNumber(theta, 2)}:\\ ` +
        list
          .map((e, k) => `${e.tex.split(' = ')[0]} = ${formatNumber(current[k] as number, 4)}`)
          .join(',\\ ');
  const description =
    `Riesgo con pérdida ${LOSS_NAMES[loss]} y n = ${n}. En θ = ${formatNumber(theta, 2)}: ` +
    list.map((e, k) => `${e.label} ${formatNumber(current[k] as number, 4)}`).join('; ') +
    `. Riesgo máximo: ` +
    list.map((e, k) => `${e.label} ${formatNumber(maxima[k] as number, 4)}`).join('; ') +
    '.';
  const yMax = Math.max(...curves.flat()) * 1.1 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Proporción verdadera θ',
          value: formatNumber(theta, 2),
          color: DATA_COLORS.highlight,
        },
        ...list.map((e, k) => ({
          label: `Riesgo de ${e.label}`,
          value: formatNumber(current[k] as number, 4),
          color: e.color,
        })),
        ...list.map((e, k) => ({
          label: `Riesgo máximo de ${e.label}`,
          value: formatNumber(maxima[k] as number, 4) + (k === best ? ' (el menor)' : ''),
        })),
        ...list.map((e, k) => ({
          label: `Riesgo de Bayes con previa uniforme, ${e.label}`,
          value: formatNumber(bayesUniform[k] as number, 4),
        })),
      ]}
      legend={[
        ...list.map((e) => ({ label: e.label, color: e.color, shape: 'line' as const })),
        ...(highlight === 'minimax'
          ? [
              {
                label: 'Riesgo máximo de cada estimador',
                color: DATA_COLORS.muted,
                shape: 'dashed' as const,
              },
            ]
          : []),
        ...(highlight === 'admisibilidad'
          ? [
              {
                label: 'Zona donde X/n domina a la estimación con la mitad',
                color: DATA_COLORS.negative,
                shape: 'square' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: `Funciones de riesgo con pérdida ${LOSS_NAMES[loss]}`,
        columns: ['θ', ...list.map((e) => e.label)],
        rows: thetas
          .filter((_, i) => i % 20 === 0)
          .map((t) => [
            formatNumber(t, 2),
            ...curves.map((c) => formatNumber(c[thetas.indexOf(t)] as number, 4)),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.6}
        minHeight={280}
        maxHeight={440}
        margins={{ top: 14, right: 16, bottom: 46, left: 64 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([0, 1])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear().domain([0, yMax]).range([bottom, box.inner.top]);
          const emv = curves[list.findIndex((e) => e.id === 'emv')] ?? [];
          const halfIdx = list.findIndex((e) => e.id === 'mitad');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={`Riesgo (pérdida ${LOSS_NAMES[loss]} esperada)`}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Proporción verdadera de clientes que renuevan θ"
              />
              <g aria-hidden="true">
                {highlight === 'admisibilidad' && halfIdx >= 0 && (
                  <polygon
                    points={[
                      ...thetas
                        .slice(0, limit + 1)
                        .map((t, i) => `${x(t)},${y(curves[halfIdx]?.[i] as number)}`),
                      ...thetas
                        .slice(0, limit + 1)
                        .map((t, i) => `${x(t)},${y(emv[i] as number)}`)
                        .reverse(),
                    ].join(' ')}
                    fill={DATA_COLORS.negative}
                    opacity={0.15}
                  />
                )}
                {curves.map((c, k) => (
                  <polyline
                    key={k}
                    points={c
                      .slice(0, limit + 1)
                      .map((v, i) => `${x(thetas[i] as number)},${y(v)}`)
                      .join(' ')}
                    fill="none"
                    stroke={list[k]?.color}
                    strokeWidth={highlight === 'minimax' && k === best ? 3.5 : 2.5}
                  />
                ))}
                {highlight === 'minimax' &&
                  maxima.map((m, k) => (
                    <line
                      key={`m${k}`}
                      x1={box.inner.left}
                      x2={box.inner.left + box.inner.width}
                      y1={y(m)}
                      y2={y(m)}
                      stroke={list[k]?.color}
                      strokeDasharray="5 4"
                      opacity={0.8}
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
                {current.map((v, k) => (
                  <circle key={`c${k}`} cx={x(theta)} cy={y(v)} r={4.5} fill={list[k]?.color} />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Eje vertical: riesgo, la pérdida promedio del estimador cuando la proporción verdadera es θ,
        promediando sobre todas las encuestas posibles de {n} clientes. Ninguna curva queda por
        debajo de todas las demás en todo θ: elegir un estimador requiere un criterio, como el peor
        caso (minimax) o un promedio ponderado por una previa (Bayes).
      </p>
    </VizFrame>
  );
}
