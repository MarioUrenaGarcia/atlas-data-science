import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './FactorialLab.module.css';
import type { InteractionConfig } from './schema.ts';

const STAGES = 5;
const STAGES_PER_SECOND = 0.55;

const STAGE_TEXT = [
  'Media de la respuesta en cada combinación de niveles',
  'Una línea por nivel del segundo factor',
  'Efecto principal del primer factor: diferencia entre sus medias marginales',
  'Efecto principal del segundo factor',
  'Interacción: el efecto de un factor cambia según el nivel del otro',
];

/** Interaction plot of a two-factor experiment built from cell means, with main effects and interaction. */
export function InteractionView({ config, title }: { config: InteractionConfig; title: string }) {
  const definitions = useMemo<ParameterDefinition[]>(
    () =>
      config.ajustarInteraccion
        ? [
            {
              type: 'number',
              key: 'lambda',
              label: 'Intensidad de la interacción',
              symbol: 'λ',
              min: 0,
              max: 2,
              step: 0.05,
              default: 1,
              digits: 2,
            },
          ]
        : [],
    [config.ajustarInteraccion],
  );
  const parameters = useParameters(definitions);
  const lambda = Number(parameters.values.lambda ?? 1);
  const raw = config.medias;
  const I = raw.length;
  const J = raw[0]?.length ?? 2;
  const grand = raw.flat().reduce((a, b) => a + b, 0) / (I * J);
  const rowMeansRaw = raw.map((row) => row.reduce((a, b) => a + b, 0) / J);
  const colMeansRaw = Array.from(
    { length: J },
    (_, j) => raw.reduce((a, row) => a + (row[j] ?? 0), 0) / I,
  );
  const means = raw.map((row, i) =>
    row.map((mu, j) => {
      const additive = (rowMeansRaw[i] ?? 0) + (colMeansRaw[j] ?? 0) - grand;
      return additive + lambda * (mu - additive);
    }),
  );
  const rowMeans = means.map((row) => row.reduce((a, b) => a + b, 0) / J);
  const colMeans = Array.from(
    { length: J },
    (_, j) => means.reduce((a, row) => a + (row[j] ?? 0), 0) / I,
  );
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [stage, update] = useResettableState<number>(`${run}`, () =>
    reducedMotion ? STAGES - 1 : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(STAGES - 1, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STAGES_PER_SECOND,
    done: stage >= STAGES - 1,
  });
  const f = (v: number) => formatNumber(v, 2);
  const A = config.factorA;
  const B = config.factorB;
  const m = (i: number, j: number) => means[i]?.[j] ?? 0;
  // Half the difference of simple effects, the same scale as the AB effect of a 2^k design.
  const interaction2x2 = (m(1, 1) - m(1, 0) - (m(0, 1) - m(0, 0))) / 2;
  const maxGamma = Math.max(
    ...means.flatMap((row, i) =>
      row.map((mu, j) => Math.abs(mu - (rowMeans[i] ?? 0) - (colMeans[j] ?? 0) + grand)),
    ),
  );
  const headers = [
    means
      .map((row, i) => row.map((mu, j) => `\\mu_{${i + 1}${j + 1}} = ${f(mu)}`).join(',\\ '))
      .join(';\\quad '),
    means
      .map((row, i) => row.map((mu, j) => `\\mu_{${i + 1}${j + 1}} = ${f(mu)}`).join(',\\ '))
      .join(';\\quad '),
    I === 2
      ? `\\text{Efecto de } A = \\bar{y}_{2\\cdot} - \\bar{y}_{1\\cdot} = ${f(rowMeans[1] ?? 0)} - ${f(rowMeans[0] ?? 0)} = ${f((rowMeans[1] ?? 0) - (rowMeans[0] ?? 0))}`
      : `\\bar{y}_{i\\cdot}:\\ ${rowMeans.map(f).join(',\\ ')}`,
    J === 2
      ? `\\text{Efecto de } B = \\bar{y}_{\\cdot 2} - \\bar{y}_{\\cdot 1} = ${f(colMeans[1] ?? 0)} - ${f(colMeans[0] ?? 0)} = ${f((colMeans[1] ?? 0) - (colMeans[0] ?? 0))}`
      : `\\bar{y}_{\\cdot j}:\\ ${colMeans.map(f).join(',\\ ')}`,
    I === 2 && J === 2
      ? `AB = \\tfrac{1}{2}[(\\mu_{22} - \\mu_{21}) - (\\mu_{12} - \\mu_{11})] = \\tfrac{1}{2}[(${f(m(1, 1))} - ${f(m(1, 0))}) - (${f(m(0, 1))} - ${f(m(0, 0))})] = ${f(interaction2x2)}`
      : `\\max_{ij} |\\gamma_{ij}| = \\max_{ij} |\\mu_{ij} - \\bar{y}_{i\\cdot} - \\bar{y}_{\\cdot j} + \\bar{y}_{\\cdot\\cdot}| = ${f(maxGamma)}`,
  ];
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const description =
    `Medias de ${config.variable} para ${A.nombre} por ${B.nombre}. ` +
    means
      .map(
        (row, i) => `${A.niveles[i]}: ${row.map((mu, j) => `${B.niveles[j]} ${f(mu)}`).join(', ')}`,
      )
      .join('; ') +
    (I === 2 && J === 2 ? `. Interacción ${f(interaction2x2)}.` : '.');
  const all = means.flat();
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const pad = (hi - lo) * 0.2 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Media general', value: `${f(grand)}${unit}` },
        ...(I === 2
          ? [
              {
                label: `Efecto principal de ${A.nombre}`,
                value: f((rowMeans[1] ?? 0) - (rowMeans[0] ?? 0)),
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
        ...(J === 2
          ? [
              {
                label: `Efecto principal de ${B.nombre}`,
                value: f((colMeans[1] ?? 0) - (colMeans[0] ?? 0)),
              },
            ]
          : []),
        ...(I === 2 && J === 2
          ? [
              { label: `Efecto de ${A.nombre} con ${B.niveles[0]}`, value: f(m(1, 0) - m(0, 0)) },
              { label: `Efecto de ${A.nombre} con ${B.niveles[1]}`, value: f(m(1, 1) - m(0, 1)) },
              { label: 'Interacción', value: f(interaction2x2), color: DATA_COLORS.negative },
            ]
          : [
              {
                label: 'Mayor término de interacción',
                value: f(maxGamma),
                color: DATA_COLORS.negative,
              },
            ]),
      ]}
      legend={[
        ...B.niveles.map((name, j) => ({
          label: `${B.nombre}: ${name}`,
          color: seriesColor(j),
          shape: 'line' as const,
        })),
        {
          label: `Media marginal de ${A.nombre}`,
          color: DATA_COLORS.text,
          shape: 'square' as const,
        },
      ]}
      description={description}
      dataTable={{
        caption: `Medias de ${config.variable}`,
        columns: [`${A.nombre} \\ ${B.nombre}`, ...B.niveles, 'Media marginal'],
        rows: [
          ...means.map((row, i) => [A.niveles[i] ?? '', ...row.map(f), f(rowMeans[i] ?? 0)]),
          ['Media marginal', ...colMeans.map(f), f(grand)],
        ],
      }}
    >
      <FormulaLine tex={headers[stage] ?? ''} />
      <p className={styles.caption}>{STAGE_TEXT[stage]}</p>
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={260}
        maxHeight={400}
        margins={{ left: 56, bottom: 48, right: 110, top: 16 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([-0.4, I - 0.6])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([lo - pad, hi + pad])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const bottom = box.inner.top + box.inner.height;
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={`${config.variable}${unit ? ` (${config.unidad})` : ''}`}
              />
              <line
                x1={box.inner.left}
                x2={box.inner.left + box.inner.width}
                y1={bottom}
                y2={bottom}
                stroke={DATA_COLORS.muted}
              />
              {A.niveles.map((name, i) => (
                <text key={i} x={x(i)} y={bottom + 18} textAnchor="middle" className={styles.label}>
                  {name}
                </text>
              ))}
              <text
                x={box.inner.left + box.inner.width / 2}
                y={bottom + 38}
                textAnchor="middle"
                className={styles.labelMuted}
              >
                {A.nombre}
              </text>
              {B.niveles.map((name, j) => (
                <g key={j}>
                  {stage >= 1 && (
                    <polyline
                      points={means.map((row, i) => `${x(i)},${y(row[j] ?? 0)}`).join(' ')}
                      fill="none"
                      stroke={seriesColor(j)}
                      strokeWidth={3}
                    />
                  )}
                  {means.map((row, i) => (
                    <circle
                      key={i}
                      cx={x(i)}
                      cy={y(row[j] ?? 0)}
                      r={6}
                      fill={seriesColor(j)}
                      stroke={DATA_COLORS.text}
                    />
                  ))}
                  {stage >= 1 && (
                    <text
                      x={x(I - 1) + 12}
                      y={y(means[I - 1]?.[j] ?? 0)}
                      dominantBaseline="middle"
                      className={styles.label}
                      fill={seriesColor(j)}
                    >
                      {name}
                    </text>
                  )}
                </g>
              ))}
              {stage >= 2 &&
                rowMeans.map((rm, i) => (
                  <rect
                    key={i}
                    x={x(i) - 6}
                    y={y(rm) - 6}
                    width={12}
                    height={12}
                    transform={`rotate(45 ${x(i)} ${y(rm)})`}
                    fill={DATA_COLORS.text}
                    fillOpacity={stage === 2 ? 1 : 0.4}
                  />
                ))}
              {stage === 2 && I === 2 && (
                <line
                  x1={x(0)}
                  x2={x(1)}
                  y1={y(rowMeans[0] ?? 0)}
                  y2={y(rowMeans[1] ?? 0)}
                  stroke={DATA_COLORS.text}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                />
              )}
              {stage === 3 &&
                colMeans.map((cm, j) => (
                  <g key={j}>
                    <line
                      x1={box.inner.left + box.inner.width - 6}
                      x2={box.inner.left + box.inner.width + 6}
                      y1={y(cm)}
                      y2={y(cm)}
                      stroke={seriesColor(j)}
                      strokeWidth={4}
                    />
                    <text
                      x={box.inner.left + box.inner.width + 10}
                      y={y(cm) + 16}
                      className={styles.labelMuted}
                    >{`media ${B.niveles[j]}`}</text>
                  </g>
                ))}
              {stage >= 4 && I === 2 && J === 2 && (
                <g aria-hidden="true">
                  {[0, 1].map((j) => (
                    <line
                      key={j}
                      x1={x(1) + 6 + j * 8}
                      x2={x(1) + 6 + j * 8}
                      y1={y(m(0, j))}
                      y2={y(m(1, j))}
                      stroke={seriesColor(j)}
                      strokeWidth={2}
                      strokeDasharray="3 2"
                    />
                  ))}
                </g>
              )}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
