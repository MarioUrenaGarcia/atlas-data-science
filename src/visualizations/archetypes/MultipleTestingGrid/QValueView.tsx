import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { benjaminiHochberg, qValues, storeyPi0 } from '../../../lib/inference/multiple.ts';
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
import { simulateFamily } from './shared.ts';

const BINS = 20;
const BATCH = 50;
const STEPS_PER_SECOND = 4;

interface QValueViewProps {
  title: string;
  m: number;
  pi0: number;
  effect: number;
  alpha: number;
  lambda: number;
  seed: SeedState;
}

/**
 * Histogram of many p-values: the true nulls fill a flat floor and the real
 * effects pile up near zero. Storey's estimate of the share of nulls reads the
 * height of the floor to the right of lambda; the q-values scale the
 * Benjamini-Hochberg adjustment by that share and find more discoveries when
 * many hypotheses are false.
 */
export function QValueView({
  title,
  m: m0,
  pi0: p0,
  effect: e0,
  alpha: a0,
  lambda: l0,
  seed,
}: QValueViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'm',
        label: 'Número de pruebas',
        symbol: 'm',
        min: 100,
        max: 2000,
        step: 50,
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
        label: 'Umbral de q',
        symbol: 'α',
        min: 0.01,
        max: 0.2,
        step: 0.01,
        default: a0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'lambda',
        label: 'Corte de Storey',
        symbol: 'λ',
        min: 0.1,
        max: 0.9,
        step: 0.05,
        default: l0,
        digits: 2,
      },
    ],
    [m0, p0, e0, a0, l0],
  );
  const parameters = useParameters(definitions);
  const m = Number(parameters.values.m);
  const pi0 = Number(parameters.values.pi0);
  const effect = Number(parameters.values.effect);
  const alpha = Number(parameters.values.alpha);
  const lambda = Number(parameters.values.lambda);
  const family = useMemo(
    () => simulateFamily(new Random(seed.seed), m, pi0, effect),
    [seed.seed, m, pi0, effect],
  );
  const batches = Math.ceil(m / BATCH);
  const { index: shownBatches, playback } = useStepTimeline({
    count: batches,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${m}|${pi0}|${effect}`,
  });

  const count = Math.min(m, shownBatches * BATCH);
  const p = family.p.slice(0, count);
  const real = family.real.slice(0, count);
  const stats = useMemo(() => {
    if (count === 0) return null;
    const shownP = family.p.slice(0, count);
    const estimate = storeyPi0(shownP, lambda);
    const tally = (adj: number[]) => {
      let found = 0;
      let wrong = 0;
      adj.forEach((v, i) => {
        if (v > alpha) return;
        found += 1;
        if (!family.real[i]) wrong += 1;
      });
      return { found, wrong };
    };
    return {
      estimate,
      storey: tally(qValues(shownP, lambda)),
      bh: tally(benjaminiHochberg(shownP)),
    };
  }, [count, family, lambda, alpha]);
  const binCounts = Array.from({ length: BINS }, () => 0);
  const binReal = Array.from({ length: BINS }, () => 0);
  p.forEach((v, i) => {
    const b = Math.min(BINS - 1, Math.floor(v * BINS));
    binCounts[b] = (binCounts[b] ?? 0) + 1;
    if (real[i]) binReal[b] = (binReal[b] ?? 0) + 1;
  });
  const peak = Math.max(1, ...binCounts);
  const header = stats
    ? `\\hat{\\pi}_0 = \\frac{\\#\\{p_i > ${formatNumber(lambda, 2)}\\}}{m\\,(1 - ${formatNumber(lambda, 2)})} = ${formatNumber(stats.estimate, 3)},\\quad q_i = \\hat{\\pi}_0 \\times p_i^{\\text{BH}}`
    : `\\hat{\\pi}_0 = \\frac{\\#\\{p_i > \\lambda\\}}{m\\,(1 - \\lambda)}`;
  const description = stats
    ? `${count} valores p, ${real.filter(Boolean).length} con efecto real. La estimación de Storey de la proporción de nulas es ${formatNumber(stats.estimate, 3)} (la verdadera es ${formatNumber(pi0, 2)}). ` +
      `Con q a lo más ${formatNumber(alpha, 2)} hay ${stats.storey.found} descubrimientos (${stats.storey.wrong} falsos); con Benjamini-Hochberg, ${stats.bh.found} (${stats.bh.wrong} falsos).`
    : `Histograma de valores p, todavía vacío.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Pruebas mostradas', value: String(count) },
        {
          label: 'π₀ estimada (Storey)',
          value: stats ? formatNumber(stats.estimate, 3) : 'no definido',
          color: DATA_COLORS.highlight,
        },
        { label: 'π₀ verdadera', value: formatNumber(pi0, 2) },
        {
          label: 'Descubrimientos con q ≤ α (falsos)',
          value: stats ? `${stats.storey.found} (${stats.storey.wrong})` : 'no definido',
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Descubrimientos con Benjamini-Hochberg (falsos)',
          value: stats ? `${stats.bh.found} (${stats.bh.wrong})` : 'no definido',
        },
      ]}
      legend={[
        { label: 'Pruebas con nula verdadera', color: DATA_COLORS.primary },
        { label: 'Pruebas con efecto real', color: DATA_COLORS.tertiary },
        {
          label: 'Altura del piso estimado, π₀ m / 20',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
        { label: 'Corte λ', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: `Histograma de ${count} valores p`,
        columns: ['Intervalo de valores p', 'Nulas verdaderas', 'Efectos reales'],
        rows: binCounts.map((c, b) => [
          `${formatNumber(b / BINS, 2)} a ${formatNumber((b + 1) / BINS, 2)}`,
          c - (binReal[b] ?? 0),
          binReal[b] ?? 0,
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={240}
        maxHeight={380}
        margins={{ top: 12, right: 16, bottom: 46, left: 56 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, 1])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, peak * 1.08])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const width = x(1 / BINS) - x(0);
          const floor = stats ? (stats.estimate * count) / BINS : 0;
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Número de pruebas por barra"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={5}
                label="Valor p (barras de ancho 0.05)"
              />
              <g aria-hidden="true">
                {binCounts.map((c, b) => {
                  const r = binReal[b] ?? 0;
                  return (
                    <g key={b}>
                      <rect
                        x={x(b / BINS) + 0.5}
                        width={width - 1}
                        y={y(c)}
                        height={y(c - r) - y(c)}
                        fill={DATA_COLORS.tertiary}
                      />
                      <rect
                        x={x(b / BINS) + 0.5}
                        width={width - 1}
                        y={y(c - r)}
                        height={y(0) - y(c - r)}
                        fill={DATA_COLORS.primary}
                        opacity={0.75}
                      />
                    </g>
                  );
                })}
                {stats && (
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(floor)}
                    y2={y(floor)}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2.5}
                  />
                )}
                <line
                  x1={x(lambda)}
                  x2={x(lambda)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Eje vertical: cuántas pruebas tienen su valor p en cada intervalo de ancho 0.05. Si todas
        las nulas fueran verdaderas, las barras tendrían la misma altura, m / 20.
      </p>
    </VizFrame>
  );
}
