import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { harmonic } from '../../../lib/inference/multiple.ts';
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
import styles from './MultipleTestingGrid.module.css';
import {
  adjust,
  outcome,
  PROCEDURE_NAMES,
  PROCEDURE_OPTIONS,
  simulateFamily,
  type Procedure,
} from './shared.ts';

const STEPS_PER_SECOND = 3;

interface OrderedViewProps {
  title: string;
  m: number;
  pi0: number;
  effect: number;
  alpha: number;
  procedure: Procedure;
  seed: SeedState;
}

/** Threshold that the i-th smallest p-value is compared with (rank from 1). */
function threshold(procedure: Procedure, rank: number, m: number, alpha: number): number {
  switch (procedure) {
    case 'ninguno':
      return alpha;
    case 'bonferroni':
      return alpha / m;
    case 'sidak':
      return 1 - (1 - alpha) ** (1 / m);
    case 'holm':
    case 'hochberg':
      return alpha / (m - rank + 1);
    case 'benjamini-hochberg':
      return (rank * alpha) / m;
    case 'benjamini-yekutieli':
      return (rank * alpha) / (m * harmonic(m));
  }
}

const LINES: { procedure: Procedure; color: string; label: string }[] = [
  { procedure: 'bonferroni', color: DATA_COLORS.quaternary, label: 'Bonferroni: α/m' },
  { procedure: 'holm', color: DATA_COLORS.olive, label: 'Holm y Hochberg: α/(m - i + 1)' },
  {
    procedure: 'benjamini-hochberg',
    color: DATA_COLORS.highlight,
    label: 'Benjamini-Hochberg: iα/m',
  },
  {
    procedure: 'benjamini-yekutieli',
    color: DATA_COLORS.light,
    label: 'Benjamini-Yekutieli: iα/(m c(m))',
  },
];

/**
 * One family of m tests with its p-values sorted from smallest to largest and
 * revealed one rank at a time. Each point is compared with the threshold of
 * its rank: a constant for Bonferroni, a curve for Holm and Hochberg and a
 * straight line through the origin for Benjamini-Hochberg.
 */
export function OrderedView({
  title,
  m: m0,
  pi0: p0,
  effect: e0,
  alpha: a0,
  procedure: r0,
  seed,
}: OrderedViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'm',
        label: 'Número de pruebas',
        symbol: 'm',
        min: 4,
        max: 60,
        step: 1,
        default: m0,
      },
      {
        type: 'number',
        key: 'pi0',
        label: 'Proporción de nulas verdaderas',
        symbol: 'π₀',
        min: 0,
        max: 1,
        step: 0.05,
        default: p0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Efecto real, en errores estándar',
        symbol: 'δ',
        min: 0,
        max: 5,
        step: 0.1,
        default: e0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'alpha',
        label: 'Nivel',
        symbol: 'α',
        min: 0.01,
        max: 0.2,
        step: 0.01,
        default: a0,
        digits: 2,
      },
      {
        type: 'select',
        key: 'procedure',
        label: 'Procedimiento',
        options: PROCEDURE_OPTIONS.filter((o) => o.value !== 'ninguno'),
        default: r0,
      },
    ],
    [m0, p0, e0, a0, r0],
  );
  const parameters = useParameters(definitions);
  const m = Number(parameters.values.m);
  const pi0 = Number(parameters.values.pi0);
  const effect = Number(parameters.values.effect);
  const alpha = Number(parameters.values.alpha);
  const procedure = String(parameters.values.procedure) as Procedure;
  const family = useMemo(
    () => simulateFamily(new Random(seed.seed), m, pi0, effect),
    [seed.seed, m, pi0, effect],
  );
  const order = useMemo(
    () =>
      family.p.map((_, i) => i).sort((a, b) => (family.p[a] as number) - (family.p[b] as number)),
    [family],
  );
  const decisions = useMemo(
    () => adjust(family.p, procedure).map((v) => v <= alpha),
    [family, procedure, alpha],
  );
  const counts = useMemo(
    () =>
      Object.fromEntries(
        (
          [
            'bonferroni',
            'holm',
            'hochberg',
            'benjamini-hochberg',
            'benjamini-yekutieli',
          ] as Procedure[]
        ).map((p) => [p, adjust(family.p, p).filter((v) => v <= alpha).length]),
      ) as Record<Procedure, number>,
    [family, alpha],
  );
  const { index: shown, playback } = useStepTimeline({
    count: m,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${m}|${pi0}|${effect}|${alpha}|${procedure}`,
  });

  const result = outcome(family, decisions);
  const rank = Math.max(1, shown);
  const currentIndex = order[rank - 1] as number;
  const currentP = family.p[currentIndex] as number;
  const currentT = threshold(procedure, rank, m, alpha);
  const finished = shown >= m;
  const header = shown
    ? `i = ${rank}:\\quad p_{(${rank})} = ${formatNumber(currentP, 4)}\\ ${currentP <= currentT ? '\\le' : '>'}\\ ${formatNumber(currentT, 4)}` +
      (finished
        ? `\\quad\\Rightarrow\\quad \\text{${PROCEDURE_NAMES[procedure]} rechaza } ${result.rejections}`
        : '')
    : `\\text{valores p ordenados } p_{(1)} \\le \\dots \\le p_{(${m})}`;
  const description =
    `${m} pruebas, ${result.realCount} con efecto real. Se muestran ${shown} valores p ordenados. ` +
    `${PROCEDURE_NAMES[procedure]} rechaza ${result.rejections} hipótesis al nivel ${formatNumber(alpha, 2)}, de las cuales ${result.falsePositives} son falsos positivos. ` +
    `Bonferroni rechaza ${counts.bonferroni}, Holm ${counts.holm}, Hochberg ${counts.hochberg} y Benjamini-Hochberg ${counts['benjamini-hochberg']}.`;
  // The thresholds all lie below alpha, so the axis stops at twice alpha; larger
  // p-values are drawn as open circles on the top edge.
  const pMax = Math.min(1, 2 * alpha);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Rechazos con Bonferroni',
          value: String(counts.bonferroni),
          color: DATA_COLORS.quaternary,
        },
        { label: 'Rechazos con Holm', value: String(counts.holm), color: DATA_COLORS.olive },
        { label: 'Rechazos con Hochberg', value: String(counts.hochberg) },
        {
          label: 'Rechazos con Benjamini-Hochberg',
          value: String(counts['benjamini-hochberg']),
          color: DATA_COLORS.highlight,
        },
        { label: 'Rechazos con Benjamini-Yekutieli', value: String(counts['benjamini-yekutieli']) },
        {
          label: `Falsos positivos de ${PROCEDURE_NAMES[procedure]}`,
          value: `${result.falsePositives} de ${result.rejections}`,
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Prueba con efecto real', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Nula verdadera', color: DATA_COLORS.primary, shape: 'circle' },
        ...LINES.map((l) => ({ label: l.label, color: l.color, shape: 'line' as const })),
        {
          label: 'Valor p mayor que 2α, fuera de escala',
          color: DATA_COLORS.muted,
          shape: 'circle',
        },
        {
          label: 'Rechazada por el procedimiento elegido',
          color: DATA_COLORS.negative,
          shape: 'circle',
        },
      ]}
      description={description}
      dataTable={{
        caption: `Valores p ordenados y umbral de ${PROCEDURE_NAMES[procedure]}`,
        columns: ['Posición i', 'Valor p', 'Umbral', 'Efecto real', 'Decisión'],
        rows: order
          .slice(0, shown)
          .map((testIndex, k) => [
            k + 1,
            formatNumber(family.p[testIndex] as number, 4),
            formatNumber(threshold(procedure, k + 1, m, alpha), 4),
            family.real[testIndex] ? 'sí' : 'no',
            finished ? (decisions[testIndex] ? 'rechaza' : 'no rechaza') : 'aún sin decidir',
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.6}
        minHeight={260}
        maxHeight={420}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, m + 1])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, pMax])
            .range([box.inner.top + box.inner.height, box.inner.top])
            .clamp(true);
          const ranks = Array.from({ length: m }, (_, i) => i + 1);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Valor p (escala de 0 a 2α)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label="Posición i en la lista ordenada"
              />
              <g aria-hidden="true">
                {LINES.map((l) => (
                  <polyline
                    key={l.procedure}
                    points={ranks
                      .map((r) => `${x(r)},${y(threshold(l.procedure, r, m, alpha))}`)
                      .join(' ')}
                    fill="none"
                    stroke={l.color}
                    strokeWidth={
                      l.procedure === procedure ||
                      (procedure === 'hochberg' && l.procedure === 'holm')
                        ? 3
                        : 1.5
                    }
                    strokeDasharray={
                      l.procedure === procedure ||
                      (procedure === 'hochberg' && l.procedure === 'holm')
                        ? undefined
                        : '5 4'
                    }
                  />
                ))}
                {order.slice(0, shown).map((index, k) => {
                  const r = k + 1;
                  const real = family.real[index];
                  const reject = finished && decisions[index];
                  const value = family.p[index] as number;
                  const color = real ? DATA_COLORS.tertiary : DATA_COLORS.primary;
                  const offScale = value > pMax;
                  return (
                    <circle
                      key={index}
                      cx={x(r)}
                      cy={y(value)}
                      r={reject ? 6 : 4.5}
                      fill={offScale ? 'none' : color}
                      stroke={reject ? DATA_COLORS.negative : offScale ? color : 'none'}
                      strokeWidth={reject ? 2.5 : offScale ? 1.5 : 0}
                    />
                  );
                })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Eje vertical: valor p de cada prueba, de 0 a 2α; los valores mayores se dibujan como
        círculos vacíos en el borde superior. Eje horizontal: posición de la prueba en la lista
        ordenada de menor a mayor valor p.
      </p>
    </VizFrame>
  );
}
