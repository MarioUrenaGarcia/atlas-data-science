import { scaleBand, scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { chiSquare, hypergeometric } from '../../../lib/distributions/index.ts';
import { formatNumber, texExponents } from '../../../lib/format/number.ts';
import {
  chiSquareGoodnessOfFit,
  chiSquareIndependence,
  expectedCounts,
  fisherExact,
  mcnemar,
  twoProportionTest,
  type TestResult,
} from '../../../lib/inference/tests.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './HypothesisTestViz.module.css';

export type ContingencyTest = 'bondad' | 'independencia' | 'proporciones' | 'fisher' | 'mcnemar';

const MAX_STUDIES = 400;
const STEPS_PER_SECOND = 4;
const ALPHA = 0.05;
const FACES = 6;
const CURVE_POINTS = 160;
const RESIDUAL_SCALE = 3;

interface Study {
  table: number[][];
  expected: number[][];
  result: TestResult;
}

interface Sim {
  last?: Study;
  studies: number;
  rejections: number;
}

function categorical(g: Random, probabilities: readonly number[]): number {
  const u = g.uniform(0, 1);
  let acc = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    acc += probabilities[i] ?? 0;
    if (u < acc) return i;
  }
  return probabilities.length - 1;
}

/** Simulates one table for the chosen test; effect 0 means the null hypothesis is true. */
function simulate(test: ContingencyTest, n: number, effect: number, g: Random): Study {
  switch (test) {
    case 'bondad': {
      // A die whose last face gains probability effect at the expense of the others.
      const probs = Array.from({ length: FACES }, (_, i) =>
        i === FACES - 1 ? 1 / FACES + effect : 1 / FACES - effect / (FACES - 1),
      );
      const counts = Array.from({ length: FACES }, () => 0);
      for (let k = 0; k < n; k += 1) {
        const c = categorical(g, probs);
        counts[c] = (counts[c] ?? 0) + 1;
      }
      const uniform = Array.from({ length: FACES }, () => 1 / FACES);
      return {
        table: [counts],
        expected: [uniform.map((p) => p * n)],
        result: chiSquareGoodnessOfFit(counts, uniform),
      };
    }
    case 'independencia': {
      const base = [0.3, 0.4, 0.3];
      const shifted = [0.3 - effect, 0.4, 0.3 + effect];
      const table = [base, shifted].map((probs) => {
        const row = [0, 0, 0];
        for (let k = 0; k < n; k += 1) {
          const c = categorical(g, probs);
          row[c] = (row[c] ?? 0) + 1;
        }
        return row;
      });
      return { table, expected: expectedCounts(table), result: chiSquareIndependence(table) };
    }
    case 'proporciones': {
      const p1 = 0.3;
      const p2 = Math.min(0.95, 0.3 + effect);
      const a = g.binomial(n, p1);
      const c = g.binomial(n, p2);
      const table = [
        [a, n - a],
        [c, n - c],
      ];
      const z = twoProportionTest(c, n, a, n);
      // The squared z statistic is the chi-square statistic of the 2 x 2 table, drawn on its reference.
      return {
        table,
        expected: expectedCounts(table),
        result: { statistic: z.statistic ** 2, pValue: z.pValue, degrees: 1 },
      };
    }
    case 'fisher': {
      const p1 = 0.3;
      const p2 = Math.min(0.95, 0.3 + effect);
      const a = g.binomial(n, p1);
      const c = g.binomial(n, p2);
      const table = [
        [a, n - a],
        [c, n - c],
      ];
      return {
        table,
        expected: expectedCounts(table),
        result: fisherExact([
          [a, n - a],
          [c, n - c],
        ]),
      };
    }
    case 'mcnemar': {
      // Each pair is (before, after); discordant pairs move in each direction with probabilities 0.1 and 0.1 + effect.
      const probs = [0.4, 0.1, 0.1 + effect, 0.4 - effect];
      const cells = [0, 0, 0, 0];
      for (let k = 0; k < n; k += 1) {
        const c = categorical(g, probs);
        cells[c] = (cells[c] ?? 0) + 1;
      }
      const table = [
        [cells[0] ?? 0, cells[1] ?? 0],
        [cells[2] ?? 0, cells[3] ?? 0],
      ];
      return {
        table,
        expected: expectedCounts(table),
        result: mcnemar(cells[1] ?? 0, cells[2] ?? 0),
      };
    }
  }
}

const TEST_NAMES: Record<ContingencyTest, string> = {
  bondad: 'ji cuadrada de bondad de ajuste',
  independencia: 'ji cuadrada de independencia',
  proporciones: 'z de dos proporciones',
  fisher: 'exacta de Fisher',
  mcnemar: 'de McNemar',
};

const ROW_LABELS: Record<ContingencyTest, string[]> = {
  bondad: ['Conteo'],
  independencia: ['Grupo A', 'Grupo B'],
  proporciones: ['Control', 'Tratamiento'],
  fisher: ['Tratamiento', 'Control'],
  mcnemar: ['Antes: sí', 'Antes: no'],
};

const COLUMN_LABELS: Record<ContingencyTest, string[]> = {
  bondad: ['1', '2', '3', '4', '5', '6'],
  independencia: ['Bajo', 'Medio', 'Alto'],
  proporciones: ['Éxito', 'Fracaso'],
  fisher: ['Éxito', 'Fracaso'],
  mcnemar: ['Después: sí', 'Después: no'],
};

interface ContingencyViewProps {
  title: string;
  test: ContingencyTest;
  n: number;
  effect: number;
  seed: SeedState;
}

/**
 * Tests for counts. Each simulated study produces a table; the cells are
 * shaded by their Pearson residual (observed minus expected over the square
 * root of expected) and the statistic is placed on its reference
 * distribution. The running share of rejections estimates the type I error
 * when the effect is zero and the power otherwise.
 */
export function ContingencyView({ title, test, n: n0, effect: e0, seed }: ContingencyViewProps) {
  const maxEffect =
    test === 'bondad'
      ? 0.15
      : test === 'mcnemar'
        ? 0.3
        : test === 'fisher' || test === 'proporciones'
          ? 0.6
          : 0.2;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label:
          test === 'bondad'
            ? 'Lanzamientos'
            : test === 'mcnemar'
              ? 'Pares'
              : 'Tamaño de cada grupo',
        symbol: 'n',
        min: test === 'fisher' ? 4 : 10,
        max: test === 'fisher' ? 40 : 600,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Tamaño del efecto',
        symbol: 'e',
        min: 0,
        max: maxEffect,
        step: 0.01,
        default: e0,
        digits: 2,
      },
    ],
    [test, n0, e0, maxEffect],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const effect = Number(parameters.values.effect);
  const [run, setRun] = useState(0);
  const runKey = `${test}|${n}|${effect}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    studies: 0,
    rejections: 0,
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let c = 0; c < count && next.studies < MAX_STUDIES; c += 1) {
        const study = simulate(test, n, effect, g);
        next = {
          last: study,
          studies: next.studies + 1,
          rejections: next.rejections + (study.result.pValue < ALPHA ? 1 : 0),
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
    done: sim.studies >= MAX_STUDIES,
  });
  const last = sim.last;
  const rate = sim.studies ? sim.rejections / sim.studies : Number.NaN;
  const stat = last?.result.statistic ?? 0;
  const p = last?.result.pValue ?? Number.NaN;
  const df = last?.result.degrees ?? 1;
  const formula: Record<ContingencyTest, string> = {
    bondad: '\\chi^2 = \\sum_i \\frac{(O_i - E_i)^2}{E_i}',
    independencia:
      '\\chi^2 = \\sum_{i,j} \\frac{(O_{ij} - E_{ij})^2}{E_{ij}},\\ E_{ij} = \\frac{R_i C_j}{N}',
    proporciones:
      'z^2 = \\Big(\\frac{\\hat{p}_2 - \\hat{p}_1}{\\sqrt{\\hat{p}(1 - \\hat{p})(1/n_1 + 1/n_2)}}\\Big)^2',
    fisher: 'p = \\sum_{P(a) \\le P(a_{\\text{obs}})} P(a \\mid \\text{márgenes})',
    mcnemar: '\\chi^2 = \\frac{(b - c)^2}{b + c}',
  };
  const observed = !last
    ? ''
    : test === 'fisher'
      ? `\\quad p = ${formatNumber(p, 4)}`
      : `\\quad \\text{observado: } ${formatNumber(stat, 3)},\\ p = ${formatNumber(p, 4)}`;
  const header = `${formula[test]}${observed},\\quad \\text{rechazos: } ${sim.rejections}/${sim.studies}`;
  const description =
    `Prueba ${TEST_NAMES[test]} con n = ${n} y efecto ${formatNumber(effect, 2)}. ` +
    (last
      ? `Última tabla: ${last.table.map((r) => r.join(', ')).join('; ')}; valor p ${formatNumber(p, 4)}. `
      : '') +
    `Se rechazó al 5 % en ${sim.rejections} de ${sim.studies} estudios.`;
  const rows = ROW_LABELS[test];
  const cols = COLUMN_LABELS[test];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Estudios', value: String(sim.studies) },
        {
          label: test === 'fisher' ? 'Celda a' : 'Estadístico',
          value: last ? formatNumber(stat, 3) : 'no definido',
        },
        {
          label: 'Último valor p',
          value: last ? formatNumber(p, 4) : 'no definido',
          color: DATA_COLORS.negative,
        },
        {
          label:
            Math.abs(effect) < 1e-9
              ? 'Proporción de rechazos (error tipo I)'
              : 'Proporción de rechazos (potencia)',
          value: sim.studies ? formatNumber(rate, 3) : 'no definido',
        },
      ]}
      legend={[
        { label: 'Más observado que lo esperado', color: DATA_COLORS.primary },
        { label: 'Menos observado que lo esperado', color: DATA_COLORS.secondary },
        {
          label:
            test === 'fisher' ? 'Tablas que cuentan para el valor p' : 'Distribución de referencia',
          color: DATA_COLORS.negative,
          shape: test === 'fisher' ? 'square' : 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={texExponents(header)} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Tabla observada con esperados. ${description}`}
          aspect={0.75}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 24, right: 12, bottom: 12, left: 90 }}
        >
          {(box) => {
            const x = scaleBand()
              .domain(cols)
              .range([box.inner.left, box.inner.left + box.inner.width])
              .padding(0.08);
            const y = scaleBand()
              .domain(rows)
              .range([box.inner.top, box.inner.top + box.inner.height])
              .padding(0.08);
            return (
              <g aria-hidden="true">
                {cols.map((c) => (
                  <text
                    key={c}
                    x={(x(c) ?? 0) + x.bandwidth() / 2}
                    y={box.inner.top - 8}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    {c}
                  </text>
                ))}
                {rows.map((r, i) => (
                  <g key={r}>
                    <text
                      x={box.inner.left - 8}
                      y={(y(r) ?? 0) + y.bandwidth() / 2}
                      textAnchor="end"
                      dominantBaseline="middle"
                      className={styles.chartLabel}
                    >
                      {r}
                    </text>
                    {cols.map((c, j) => {
                      const o = last?.table[i]?.[j] ?? 0;
                      const e = last?.expected[i]?.[j] ?? 0;
                      const residual = e > 0 ? (o - e) / Math.sqrt(e) : 0;
                      const strength = Math.min(1, Math.abs(residual) / RESIDUAL_SCALE);
                      return (
                        <g key={c}>
                          <rect
                            x={x(c)}
                            y={y(r)}
                            width={x.bandwidth()}
                            height={y.bandwidth()}
                            fill={residual >= 0 ? DATA_COLORS.primary : DATA_COLORS.secondary}
                            fillOpacity={last ? 0.1 + 0.6 * strength : 0.05}
                            stroke={DATA_COLORS.grid}
                          />
                          {last && (
                            <>
                              <text
                                x={(x(c) ?? 0) + x.bandwidth() / 2}
                                y={(y(r) ?? 0) + y.bandwidth() / 2}
                                textAnchor="middle"
                                fontSize={16}
                                fill="currentColor"
                              >
                                {o}
                              </text>
                              <text
                                x={(x(c) ?? 0) + x.bandwidth() / 2}
                                y={(y(r) ?? 0) + y.bandwidth() / 2 + 16}
                                textAnchor="middle"
                                className={styles.chartLabel}
                              >
                                {`E = ${formatNumber(e, 1)}`}
                              </text>
                            </>
                          )}
                        </g>
                      );
                    })}
                  </g>
                ))}
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label="Distribución de referencia del estadístico con el valor observado."
          aspect={0.75}
          minHeight={200}
          maxHeight={320}
          margins={{ top: 12, right: 16, bottom: 46, left: 44 }}
        >
          {(box) => {
            if (test === 'fisher' && last) {
              const [[a, b], [c]] = last.table as [[number, number], [number, number]];
              const row1 = a + b;
              const col1 = a + c;
              const total = 2 * n;
              const dist = hypergeometric(total, col1, row1);
              const lo = Math.max(0, row1 + col1 - total);
              const hi = Math.min(row1, col1);
              const ks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
              const probs = ks.map((k) => dist.pmf(k));
              const observed = dist.pmf(a);
              const x = scaleBand<number>()
                .domain(ks)
                .range([box.inner.left, box.inner.left + box.inner.width])
                .padding(0.15);
              const y = scaleLinear()
                .domain([0, Math.max(...probs) * 1.1])
                .range([box.inner.top + box.inner.height, box.inner.top]);
              return (
                <g>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={box.inner.left}
                    gridLength={box.inner.width}
                    ticks={4}
                    label="Probabilidad"
                  />
                  <g aria-hidden="true">
                    {ks.map((k, i) => (
                      <rect
                        key={k}
                        x={x(k)}
                        width={x.bandwidth()}
                        y={y(probs[i] ?? 0)}
                        height={y(0) - y(probs[i] ?? 0)}
                        fill={
                          (probs[i] ?? 0) <= observed * (1 + 1e-7)
                            ? DATA_COLORS.negative
                            : DATA_COLORS.neutral
                        }
                        stroke={k === a ? DATA_COLORS.text : 'none'}
                        strokeWidth={2}
                      />
                    ))}
                  </g>
                  <text
                    x={box.inner.left + box.inner.width / 2}
                    y={box.inner.top + box.inner.height + 30}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    Éxitos del tratamiento con márgenes fijos
                  </text>
                </g>
              );
            }
            const ref = chiSquare(Math.max(1, df));
            const hi = Math.max(ref.quantile(0.995), Math.min(stat * 1.2, 60));
            const x = scaleLinear()
              .domain([0, hi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const xs = Array.from(
              { length: CURVE_POINTS + 1 },
              (_, i) => (hi * (i + 0.5)) / (CURVE_POINTS + 1),
            );
            const ys = xs.map((v) => ref.pdf(v));
            const y = scaleLinear()
              .domain([0, Math.min(1, Math.max(...ys)) * 1.1])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            const base = y(0);
            const tail = xs.filter((v) => v >= stat);
            return (
              <g>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label={`χ² con ${df} grados de libertad`}
                />
                <g aria-hidden="true">
                  {last && tail.length > 1 && (
                    <polygon
                      points={[
                        `${x(tail[0] ?? 0)},${base}`,
                        ...tail.map((v) => `${x(v)},${y(ref.pdf(v))}`),
                        `${x(tail[tail.length - 1] ?? 0)},${base}`,
                      ].join(' ')}
                      fill={DATA_COLORS.negative}
                      opacity={0.55}
                    />
                  )}
                  <polyline
                    points={xs.map((v, i) => `${x(v)},${y(ys[i] ?? 0)}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.text}
                    strokeWidth={2.5}
                  />
                  {last && (
                    <line
                      x1={x(Math.min(hi, stat))}
                      x2={x(Math.min(hi, stat))}
                      y1={box.inner.top}
                      y2={base}
                      stroke={DATA_COLORS.primary}
                      strokeWidth={2.5}
                    />
                  )}
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
