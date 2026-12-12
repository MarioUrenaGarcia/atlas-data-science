import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { familywiseErrorIndependent, harmonic } from '../../../lib/inference/multiple.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './MultipleTestingGrid.module.css';
import {
  adjust,
  controlsFdr,
  outcome,
  PROCEDURE_NAMES,
  PROCEDURE_OPTIONS,
  simulateFamily,
  type Family,
  type Procedure,
} from './shared.ts';

const FAMILIES = 300;
const STEPS_PER_SECOND = 6;
const COLUMNS = 10;

interface Sim {
  last: { family: Family; decisions: boolean[] } | null;
  families: number;
  withFalsePositive: number;
  fdpTotal: number;
  powerTotal: number;
  powerFamilies: number;
  /** Running FWER and FDR estimates after each family, for the trace. */
  trace: { fwer: number; fdr: number }[];
}

interface GridViewProps {
  title: string;
  m: number;
  pi0: number;
  effect: number;
  alpha: number;
  procedure: Procedure;
  seed: SeedState;
}

/** Rule of the chosen procedure, written for the header. */
function ruleTex(procedure: Procedure, m: number, alpha: number): string {
  const a = formatNumber(alpha, 2);
  switch (procedure) {
    case 'ninguno':
      return `p_i \\le \\alpha = ${a}`;
    case 'bonferroni':
      return `p_i \\le \\alpha/m = ${formatNumber(alpha / m, 4)}`;
    case 'sidak':
      return `p_i \\le 1 - (1 - \\alpha)^{1/m} = ${formatNumber(1 - (1 - alpha) ** (1 / m), 4)}`;
    case 'holm':
      return `p_{(i)} \\le \\alpha/(m - i + 1)\\ \\text{hasta el primer fallo}`;
    case 'hochberg':
      return `\\text{mayor } i \\text{ con } p_{(i)} \\le \\alpha/(m - i + 1)`;
    case 'benjamini-hochberg':
      return `\\text{mayor } i \\text{ con } p_{(i)} \\le i\\alpha/m`;
    case 'benjamini-yekutieli':
      return `\\text{mayor } i \\text{ con } p_{(i)} \\le i\\alpha/(m\\,c(m)),\\ c(${m}) = ${formatNumber(harmonic(m), 3)}`;
  }
}

/**
 * Families of m simultaneous tests, some with a real effect and the rest true
 * nulls. The grid shows the decisions of the last family; the trace follows the
 * share of families with at least one false positive (FWER) and the average
 * share of false discoveries among the rejections (FDR).
 */
export function GridView({
  title,
  m: m0,
  pi0: p0,
  effect: e0,
  alpha: a0,
  procedure: r0,
  seed,
}: GridViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'm',
        label: 'Número de pruebas',
        symbol: 'm',
        min: 2,
        max: 100,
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
        options: PROCEDURE_OPTIONS,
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
  const [run, setRun] = useState(0);
  const runKey = `${m}|${pi0}|${effect}|${alpha}|${procedure}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    last: null,
    families: 0,
    withFalsePositive: 0,
    fdpTotal: 0,
    powerTotal: 0,
    powerFamilies: 0,
    trace: [],
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let k = 0; k < count && next.families < FAMILIES; k += 1) {
        const family = simulateFamily(g, m, pi0, effect);
        const decisions = adjust(family.p, procedure).map((v) => v <= alpha);
        const o = outcome(family, decisions);
        const families = next.families + 1;
        const withFalsePositive = next.withFalsePositive + (o.falsePositives > 0 ? 1 : 0);
        const fdpTotal = next.fdpTotal + (o.rejections > 0 ? o.falsePositives / o.rejections : 0);
        next = {
          last: { family, decisions },
          families,
          withFalsePositive,
          fdpTotal,
          powerTotal: next.powerTotal + (o.realCount > 0 ? o.truePositives / o.realCount : 0),
          powerFamilies: next.powerFamilies + (o.realCount > 0 ? 1 : 0),
          trace: [...next.trace, { fwer: withFalsePositive / families, fdr: fdpTotal / families }],
        };
      }
      return next;
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.families >= FAMILIES,
    steps: FAMILIES,
  });
  const families = sim.families;
  const fwer = families ? sim.withFalsePositive / families : Number.NaN;
  const fdr = families ? sim.fdpTotal / families : Number.NaN;
  const power = sim.powerFamilies ? sim.powerTotal / sim.powerFamilies : Number.NaN;
  const trueNulls = m - Math.round(m * (1 - pi0));
  const lastOutcome = sim.last ? outcome(sim.last.family, sim.last.decisions) : null;
  const header =
    `\\text{${PROCEDURE_NAMES[procedure]}: } ${ruleTex(procedure, m, alpha)}` +
    (lastOutcome
      ? `,\\quad \\text{última familia: } R = ${lastOutcome.rejections},\\ V = ${lastOutcome.falsePositives}`
      : '');
  const description =
    `${families} familias simuladas de ${m} pruebas, ${trueNulls} con hipótesis nula verdadera, analizadas con ${PROCEDURE_NAMES[procedure]} al nivel ${formatNumber(alpha, 2)}. ` +
    (families
      ? `En ${formatNumber(fwer * 100, 1)} % de las familias hubo al menos un falso positivo; la proporción media de falsos descubrimientos es ${formatNumber(fdr, 3)}.`
      : '');
  const rows = Math.ceil(m / COLUMNS);
  const target = controlsFdr(procedure) ? 'FDR' : 'FWER';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Familias simuladas', value: String(families) },
        {
          label: 'FWER estimada (al menos un falso positivo)',
          value: families ? formatNumber(fwer, 3) : 'no definido',
          color: DATA_COLORS.negative,
        },
        {
          label: 'FDR estimada (falsos entre los rechazos)',
          value: families ? formatNumber(fdr, 3) : 'no definido',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Potencia media por prueba con efecto',
          value: Number.isFinite(power) ? formatNumber(power, 3) : 'no definido',
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'FWER sin corrección con nulas independientes',
          value: formatNumber(familywiseErrorIndependent(trueNulls, alpha), 3),
        },
      ]}
      legend={[
        { label: 'Falso positivo (nula verdadera rechazada)', color: DATA_COLORS.negative },
        { label: 'Verdadero positivo (efecto detectado)', color: DATA_COLORS.tertiary },
        { label: 'Efecto real no detectado', color: DATA_COLORS.light },
        { label: 'Nula verdadera no rechazada', color: DATA_COLORS.grid },
        { label: 'FWER acumulada', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'FDR acumulada', color: DATA_COLORS.highlight, shape: 'line' },
        { label: `Nivel α buscado para la ${target}`, color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Decisiones de la última familia de ${m} pruebas. ${description}`}
          aspect={rows / COLUMNS + 0.1}
          minHeight={rows * 22 + 20}
          maxHeight={rows * 40 + 30}
          margins={{ top: 8, right: 8, bottom: 8, left: 8 }}
        >
          {(box) => {
            const cell = Math.min(box.inner.width / COLUMNS, box.inner.height / rows);
            return (
              <g aria-hidden="true">
                {Array.from({ length: m }, (_, i) => {
                  const real = sim.last?.family.real[i] ?? false;
                  const rejectedHere = sim.last?.decisions[i] ?? false;
                  const fill = !sim.last
                    ? DATA_COLORS.grid
                    : rejectedHere
                      ? real
                        ? DATA_COLORS.tertiary
                        : DATA_COLORS.negative
                      : real
                        ? DATA_COLORS.light
                        : DATA_COLORS.grid;
                  const x = box.inner.left + (i % COLUMNS) * cell;
                  const y = box.inner.top + Math.floor(i / COLUMNS) * cell;
                  return (
                    <g key={i}>
                      <rect
                        x={x + 2}
                        y={y + 2}
                        width={cell - 4}
                        height={cell - 4}
                        rx={3}
                        fill={fill}
                      />
                      {real && (
                        <circle
                          cx={x + cell / 2}
                          cy={y + cell / 2}
                          r={Math.max(2, cell * 0.12)}
                          fill={DATA_COLORS.text}
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`FWER y FDR acumuladas a lo largo de ${families} familias.`}
          aspect={0.7}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([0, FAMILIES])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const line = (key: 'fwer' | 'fdr') =>
              sim.trace.map((t, i) => `${x(i + 1)},${y(t[key])}`).join(' ');
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Tasa"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={Math.max(3, Math.round(box.inner.width / 80))}
                  label="Familias"
                />
                <g aria-hidden="true">
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(alpha)}
                    y2={y(alpha)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="5 4"
                  />
                  <polyline
                    points={line('fwer')}
                    fill="none"
                    stroke={DATA_COLORS.negative}
                    strokeWidth={2.5}
                  />
                  <polyline
                    points={line('fdr')}
                    fill="none"
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2.5}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
