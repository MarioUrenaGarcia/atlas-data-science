import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { studentT } from '../../../lib/distributions/index.ts';
import { formatNumber, texExponents } from '../../../lib/format/number.ts';
import {
  tTestOne,
  tTestPaired,
  tTestTwo,
  tTestWelch,
  type TestResult,
} from '../../../lib/inference/tests.ts';
import { mean } from '../../../lib/stats/index.ts';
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

export type TTestKind = 'una-muestra' | 'dos-muestras' | 'welch' | 'pareada';

const MAX_STUDIES = 500;
const STEPS_PER_SECOND = 5;
const ALPHA = 0.05;
const T_LIMIT = 6;
const CURVE_POINTS = 200;

const KIND_OPTIONS = [
  { value: 'una-muestra', label: 't de una muestra' },
  { value: 'dos-muestras', label: 't de dos muestras (varianza combinada)' },
  { value: 'welch', label: 't de Welch' },
  { value: 'pareada', label: 't pareada' },
];

interface Study {
  x: number[];
  y: number[];
  result: TestResult;
}

interface Sim {
  last?: Study;
  studies: number;
  rejections: number;
}

interface TTestViewProps {
  title: string;
  kind: TTestKind;
  n1: number;
  n2: number;
  difference: number;
  sigma1: number;
  sigma2: number;
  correlation: number;
  seed: SeedState;
}

/**
 * Repeated studies analysed with a t test. The left panel shows the data of
 * the latest study and the right panel its t statistic on the reference t
 * density with the p-value shaded. The running rejection rate is the type I
 * error when the true difference is zero and the power otherwise; comparing
 * tests on the same settings shows when pooling, Welch or pairing matter.
 */
export function TTestView({
  title,
  kind: k0,
  n1: a0,
  n2: b0,
  difference: d0,
  sigma1: s10,
  sigma2: s20,
  correlation: r0,
  seed,
}: TTestViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      { type: 'select', key: 'kind', label: 'Prueba', options: KIND_OPTIONS, default: k0 },
      {
        type: 'number',
        key: 'difference',
        label: 'Diferencia verdadera',
        symbol: 'Δ',
        min: -3,
        max: 3,
        step: 0.1,
        default: d0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'n1',
        label: 'Tamaño del grupo 1',
        symbol: 'n₁',
        min: 3,
        max: 100,
        step: 1,
        default: a0,
      },
      {
        type: 'number',
        key: 'n2',
        label: 'Tamaño del grupo 2',
        symbol: 'n₂',
        min: 3,
        max: 100,
        step: 1,
        default: b0,
        shownWhen: { key: 'kind', values: ['dos-muestras', 'welch'] },
      },
      {
        type: 'number',
        key: 'sigma1',
        label: 'Desviación del grupo 1',
        symbol: 'σ₁',
        min: 0.5,
        max: 5,
        step: 0.5,
        default: s10,
        digits: 1,
      },
      {
        type: 'number',
        key: 'sigma2',
        label: 'Desviación del grupo 2',
        symbol: 'σ₂',
        min: 0.5,
        max: 5,
        step: 0.5,
        default: s20,
        digits: 1,
        shownWhen: { key: 'kind', values: ['dos-muestras', 'welch', 'pareada'] },
      },
      {
        type: 'number',
        key: 'correlation',
        label: 'Correlación entre pares',
        symbol: 'ρ',
        min: 0,
        max: 0.95,
        step: 0.05,
        default: r0,
        digits: 2,
        shownWhen: { key: 'kind', values: ['pareada'] },
      },
    ],
    [k0, a0, b0, d0, s10, s20, r0],
  );
  const parameters = useParameters(definitions);
  const kind = String(parameters.values.kind) as TTestKind;
  const difference = Number(parameters.values.difference);
  const n1 = Number(parameters.values.n1);
  const n2 = kind === 'pareada' ? n1 : Number(parameters.values.n2);
  const sigma1 = Number(parameters.values.sigma1);
  const sigma2 = Number(parameters.values.sigma2);
  const rho = Number(parameters.values.correlation);
  const [run, setRun] = useState(0);
  const runKey = `${kind}|${difference}|${n1}|${n2}|${sigma1}|${sigma2}|${rho}|${run}`;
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
        let x: number[];
        let y: number[] = [];
        let result: TestResult;
        if (kind === 'una-muestra') {
          x = Array.from({ length: n1 }, () => g.normal(difference, sigma1));
          result = tTestOne(x, 0);
        } else if (kind === 'pareada') {
          // Pairs share a subject effect, which induces correlation rho between the two measurements.
          x = [];
          for (let i = 0; i < n1; i += 1) {
            const u = g.normal(0, 1);
            const v = g.normal(0, 1);
            y.push(sigma2 * u);
            x.push(difference + sigma1 * (rho * u + Math.sqrt(1 - rho * rho) * v));
          }
          result = tTestPaired(x, y);
        } else {
          x = Array.from({ length: n1 }, () => g.normal(difference, sigma1));
          y = Array.from({ length: n2 }, () => g.normal(0, sigma2));
          result = kind === 'welch' ? tTestWelch(x, y) : tTestTwo(x, y);
        }
        next = {
          last: { x, y, result },
          studies: next.studies + 1,
          rejections: next.rejections + (result.pValue < ALPHA ? 1 : 0),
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
  const t = last?.result.statistic ?? 0;
  const df = last?.result.degrees ?? Math.max(1, n1 - 1);
  const p = last?.result.pValue ?? Number.NaN;
  const ref = studentT(df);
  const formula: Record<TTestKind, string> = {
    'una-muestra': 't = \\frac{\\bar{x} - \\mu_0}{s/\\sqrt{n}}',
    'dos-muestras': 't = \\frac{\\bar{x}_1 - \\bar{x}_2}{s_p\\sqrt{1/n_1 + 1/n_2}}',
    welch: 't = \\frac{\\bar{x}_1 - \\bar{x}_2}{\\sqrt{s_1^2/n_1 + s_2^2/n_2}}',
    pareada: 't = \\frac{\\bar{d}}{s_d/\\sqrt{n}}',
  };
  const header = `${formula[kind]}${last ? ` = ${formatNumber(t, 3)},\\quad \\text{g.l.} = ${formatNumber(df, 1)},\\quad p = ${formatNumber(p, 4)}` : ''},\\quad \\text{rechazos: } ${sim.rejections}/${sim.studies}`;
  const truthLabel = Math.abs(difference) < 1e-9 ? 'error tipo I' : 'potencia';
  const description =
    `${KIND_OPTIONS.find((o) => o.value === kind)?.label} con diferencia verdadera ${formatNumber(difference, 1)}. ` +
    (last
      ? `Último estudio: t = ${formatNumber(t, 3)} con ${formatNumber(df, 1)} grados de libertad y p = ${formatNumber(p, 4)}. `
      : '') +
    `Se rechazó la nula al 5 % en ${sim.rejections} de ${sim.studies} estudios; esa proporción estima el ${truthLabel}.`;
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => -T_LIMIT + (2 * T_LIMIT * i) / CURVE_POINTS,
  );
  const groups = last ? (kind === 'una-muestra' ? [last.x] : [last.x, last.y]) : [];
  const values = groups.flat();
  const vLo = values.length ? Math.min(...values, 0) - 0.5 : -3;
  const vHi = values.length ? Math.max(...values, 0) + 0.5 : 3;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Estudios', value: String(sim.studies) },
        { label: 'Último t', value: last ? formatNumber(t, 3) : 'no definido' },
        { label: 'Grados de libertad', value: last ? formatNumber(df, 1) : 'no definido' },
        {
          label: 'Último valor p',
          value: last ? formatNumber(p, 4) : 'no definido',
          color: DATA_COLORS.negative,
        },
        {
          label: `Proporción de rechazos (${truthLabel})`,
          value: sim.studies ? formatNumber(rate, 3) : 'no definido',
        },
      ]}
      legend={[
        { label: 'Grupo 1', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Grupo 2', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Densidad t de referencia', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Área del valor p', color: DATA_COLORS.negative },
      ]}
      description={description}
    >
      <FormulaLine tex={texExponents(header)} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Datos del último estudio. ${description}`}
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
        >
          {(box) => {
            const y = scaleLinear()
              .domain([vLo, vHi])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const columns = Math.max(1, groups.length);
            const colW = box.inner.width / columns;
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Valor"
                />
                <g aria-hidden="true">
                  {kind === 'pareada' &&
                    last &&
                    last.x.map((v, i) => (
                      <line
                        key={`p${i}`}
                        x1={box.inner.left + colW * 0.5}
                        x2={box.inner.left + colW * 1.5}
                        y1={y(v)}
                        y2={y(last.y[i] ?? 0)}
                        stroke={DATA_COLORS.muted}
                        strokeOpacity={0.5}
                      />
                    ))}
                  {groups.map((g, j) => {
                    const cx = box.inner.left + colW * (j + 0.5);
                    const color = j === 0 ? DATA_COLORS.primary : DATA_COLORS.secondary;
                    return (
                      <g key={j}>
                        {g.map((v, i) => (
                          <circle
                            key={i}
                            cx={cx + ((i % 7) - 3) * 3}
                            cy={y(v)}
                            r={3.5}
                            fill={color}
                            fillOpacity={0.7}
                          />
                        ))}
                        <line
                          x1={cx - colW * 0.3}
                          x2={cx + colW * 0.3}
                          y1={y(mean(g))}
                          y2={y(mean(g))}
                          stroke={color}
                          strokeWidth={3}
                        />
                      </g>
                    );
                  })}
                  {kind === 'una-muestra' && (
                    <line
                      x1={box.inner.left}
                      x2={box.inner.left + box.inner.width}
                      y1={y(0)}
                      y2={y(0)}
                      stroke={DATA_COLORS.highlight}
                      strokeDasharray="5 4"
                    />
                  )}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Estadístico t sobre la densidad de referencia con ${formatNumber(df, 1)} grados de libertad.`}
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 16 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([-T_LIMIT, T_LIMIT])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 0.45])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const base = y(0);
            const tail = (keep: (v: number) => boolean) => {
              const pts = xs.filter(keep);
              if (pts.length < 2) return '';
              return [
                `${x(pts[0] ?? 0)},${base}`,
                ...pts.map((v) => `${x(v)},${y(ref.pdf(v))}`),
                `${x(pts[pts.length - 1] ?? 0)},${base}`,
              ].join(' ');
            };
            const tc = Math.max(-T_LIMIT, Math.min(T_LIMIT, t));
            return (
              <g>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={7}
                  label="t"
                />
                <g aria-hidden="true">
                  {last && (
                    <>
                      <polygon
                        points={tail((v) => v <= -Math.abs(t))}
                        fill={DATA_COLORS.negative}
                        opacity={0.55}
                      />
                      <polygon
                        points={tail((v) => v >= Math.abs(t))}
                        fill={DATA_COLORS.negative}
                        opacity={0.55}
                      />
                    </>
                  )}
                  <polyline
                    points={xs.map((v) => `${x(v)},${y(ref.pdf(v))}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.text}
                    strokeWidth={2.5}
                  />
                  {last && (
                    <line
                      x1={x(tc)}
                      x2={x(tc)}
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
