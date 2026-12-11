import { scaleLinear } from 'd3-scale';
import { useState } from 'react';
import {
  allEffects,
  effectColumn,
  effectEstimate,
  fullFactorial,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './FactorialLab.module.css';
import type { CubeConfig } from './schema.ts';

const STAGES_PER_SECOND = 0.6;
const EDGES: [number, number][] = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

/** The eight runs of a 2³ factorial on a cube; each effect contrasts the vertices with sign + and -. */
export function CubeView({ config, title }: { config: CubeConfig; title: string }) {
  const design = fullFactorial(3);
  const y = config.respuestas;
  const effects = allEffects(3);
  const estimates = effects.map((w) => effectEstimate(design, y, w));
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const last = effects.length;
  const [stage, update] = useResettableState<number>(`${run}`, () => (reducedMotion ? last : 0));
  const playback = usePlayback({
    step: () => update((v) => Math.min(last, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STAGES_PER_SECOND,
    done: stage >= last,
  });
  const word = stage === 0 ? '' : (effects[stage - 1] ?? '');
  const signs = word ? effectColumn(design, word) : design.map(() => 0);
  const f = (v: number) => formatNumber(v, 2);
  const plus = y.filter((_, i) => signs[i] === 1);
  const minus = y.filter((_, i) => signs[i] === -1);
  const names = config.factores.map((fa) => fa.nombre);
  const wordName = (w: string) => [...w].map((l) => names['ABC'.indexOf(l)] ?? l).join(' × ');
  const header = word
    ? `${word} = \\bar{y}_{+} - \\bar{y}_{-} = \\frac{${plus.map(f).join(' + ')}}{4} - \\frac{${minus.map(f).join(' + ')}}{4} = ${f(estimates[stage - 1] ?? 0)}`
    : `y:\\ ${y.map(f).join(',\\ ')}\\quad \\text{(orden estándar)}`;
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const description =
    `Diseño 2 a la 3 con ${names.join(', ')}. ` +
    effects.map((w, i) => `${w} = ${f(estimates[i] ?? 0)}`).join(', ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={effects.map((w, i) => ({
        label: `Efecto ${w}${w.length === 1 ? ` (${wordName(w)})` : ''}`,
        value: i < stage ? `${f(estimates[i] ?? 0)}${unit}` : 'pendiente',
        ...(i === stage - 1 ? { color: DATA_COLORS.highlight } : {}),
      }))}
      legend={[
        { label: 'Corridas con signo + del efecto', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Corridas con signo -', color: DATA_COLORS.secondary, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Corridas del diseño factorial',
        columns: ['Corrida', ...names, config.variable],
        rows: design.map((row, i) => [
          String(i + 1),
          ...row.map((v, j) => config.factores[j]?.niveles[v > 0 ? 1 : 0] ?? ''),
          f(y[i] ?? 0),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        {word
          ? `Efecto ${word}${word.length > 1 ? ' (interacción)' : ''}: ${wordName(word)}`
          : 'Las ocho corridas en los vértices del cubo'}
      </p>
      <ChartSvg
        label={description}
        aspect={0.62}
        minHeight={260}
        maxHeight={380}
        margins={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        {(box) => {
          const size = Math.min(box.inner.width * 0.55, box.inner.height * 0.62);
          const ox = box.inner.left + (box.inner.width - size * 1.45) / 2;
          const oy = box.inner.top + box.inner.height - 30;
          const depth = size * 0.45;
          const pos = (row: number[]) => ({
            x: ox + (((row[0] ?? 0) + 1) / 2) * size + (((row[2] ?? 0) + 1) / 2) * depth,
            y: oy - (((row[1] ?? 0) + 1) / 2) * size - (((row[2] ?? 0) + 1) / 2) * depth * 0.6,
          });
          const points = design.map(pos);
          return (
            <g>
              {EDGES.map(([a, b], i) => (
                <line
                  key={i}
                  x1={points[a]?.x}
                  y1={points[a]?.y}
                  x2={points[b]?.x}
                  y2={points[b]?.y}
                  stroke={DATA_COLORS.muted}
                  strokeWidth={1.5}
                />
              ))}
              {points.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={17}
                    fill={
                      signs[i] === 1
                        ? DATA_COLORS.primary
                        : signs[i] === -1
                          ? DATA_COLORS.secondary
                          : DATA_COLORS.neutral
                    }
                    fillOpacity={signs[i] === 0 ? 0.25 : 0.85}
                    stroke={DATA_COLORS.text}
                  />
                  <text
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={styles.vertex}
                  >
                    {formatNumber(y[i] ?? 0, 1)}
                  </text>
                </g>
              ))}
              <text
                x={ox + size / 2}
                y={oy + 24}
                textAnchor="middle"
                className={styles.labelMuted}
              >{`${names[0]}: ${config.factores[0]?.niveles[0]} a ${config.factores[0]?.niveles[1]}`}</text>
              <text x={ox - 6} y={oy - size / 2} textAnchor="end" className={styles.labelMuted}>
                {names[1]}
              </text>
              <text x={ox + size + depth * 0.6} y={oy - depth * 0.15} className={styles.labelMuted}>
                {names[2]}
              </text>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label="Magnitud de los efectos estimados"
        aspect={0.3}
        minHeight={150}
        maxHeight={210}
        margins={{ left: 48, bottom: 30, top: 10 }}
      >
        {(box) => {
          const maxAbs = Math.max(1e-9, ...estimates.map(Math.abs));
          const yScale = scaleLinear()
            .domain([-maxAbs * 1.1, maxAbs * 1.1])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const bw = box.inner.width / effects.length;
          return (
            <g>
              <Axis
                scale={yScale}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
              />
              {effects.map((w, i) => {
                const v = i < stage ? (estimates[i] ?? 0) : 0;
                return (
                  <g key={w}>
                    <rect
                      x={box.inner.left + i * bw + bw * 0.2}
                      y={Math.min(yScale(0), yScale(v))}
                      width={bw * 0.6}
                      height={Math.abs(yScale(v) - yScale(0))}
                      fill={i === stage - 1 ? DATA_COLORS.highlight : DATA_COLORS.primary}
                      fillOpacity={0.8}
                    />
                    <text
                      x={box.inner.left + (i + 0.5) * bw}
                      y={box.inner.top + box.inner.height + 16}
                      textAnchor="middle"
                      className={styles.label}
                    >
                      {w}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
