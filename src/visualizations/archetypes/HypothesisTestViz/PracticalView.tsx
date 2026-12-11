import { scaleLinear, scaleLog } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber, texExponents } from '../../../lib/format/number.ts';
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

const SIZES = 40;
const N_MIN = 10;
const N_MAX = 200000;
const STEPS_PER_SECOND = 4;
const ALPHA = 0.05;
const P_FLOOR = 1e-12;

const standard = normal(0, 1);

const SUPERSCRIPTS: Record<string, string> = {
  '-': '\u207b',
  '0': '\u2070',
  '1': '\u00b9',
  '2': '\u00b2',
  '3': '\u00b3',
  '4': '\u2074',
  '5': '\u2075',
  '6': '\u2076',
  '7': '\u2077',
  '8': '\u2078',
  '9': '\u2079',
};

/** Tick label for a power of ten written as 10 with a superscript exponent, which is short enough for narrow screens. */
function powerOfTen(value: number): string {
  const exponent = String(Math.round(Math.log10(value)));
  return `10${[...exponent].map((c) => SUPERSCRIPTS[c] ?? c).join('')}`;
}

interface Study {
  n: number;
  d: number;
  lower: number;
  upper: number;
  p: number;
}

interface PracticalViewProps {
  title: string;
  d: number;
  relevant: number;
  seed: SeedState;
}

/**
 * The same tiny true effect studied with ever larger samples. The p-value
 * falls without limit as n grows, so with enough data any nonzero
 * difference becomes "significant"; the estimated effect and its confidence
 * interval show that it stays far below the smallest effect that would
 * matter in practice.
 */
export function PracticalView({ title, d: d0, relevant: r0, seed }: PracticalViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'd',
        label: 'Efecto verdadero',
        symbol: 'd',
        min: 0,
        max: 0.5,
        step: 0.01,
        default: d0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'relevant',
        label: 'Efecto mínimo relevante',
        symbol: 'd₀',
        min: 0.05,
        max: 1,
        step: 0.05,
        default: r0,
        digits: 2,
      },
    ],
    [d0, r0],
  );
  const parameters = useParameters(definitions);
  const d = Number(parameters.values.d);
  const relevant = Number(parameters.values.relevant);
  const sizes = useMemo(
    () =>
      Array.from({ length: SIZES }, (_, i) =>
        Math.round(N_MIN * (N_MAX / N_MIN) ** (i / (SIZES - 1))),
      ),
    [],
  );
  const [run, setRun] = useState(0);
  const runKey = `${d}|${relevant}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [studies, update] = useResettableState<Study[]>(`${runKey}|${seed.seed}`, () => []);
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const next = [...prev];
      for (let c = 0; c < count && next.length < sizes.length; c += 1) {
        const n = sizes[next.length] ?? N_MAX;
        // The difference of two group means of n unit-variance observations is normal with variance 2 / n.
        const se = Math.sqrt(2 / n);
        const est = d + se * g.normal(0, 1);
        const z = est / se;
        next.push({
          n,
          d: est,
          lower: est - 1.96 * se,
          upper: est + 1.96 * se,
          p: 2 * (1 - standard.cdf(Math.abs(z))),
        });
      }
      return next;
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: studies.length >= sizes.length,
  });
  const last = studies[studies.length - 1];
  const header = last
    ? `n = ${last.n}\\ \\text{por grupo}:\\quad \\hat{d} = ${formatNumber(last.d, 4)},\\ IC_{95\\%} = (${formatNumber(last.lower, 4)},\\ ${formatNumber(last.upper, 4)}),\\quad p = ${formatNumber(Math.max(P_FLOOR, last.p), 3)}${last.p < ALPHA ? '\\ (\\text{significativo})' : ''},\\quad d_0 = ${formatNumber(relevant, 2)}`
    : `\\text{significancia estadística: } p < 0.05;\\quad \\text{significancia práctica: } |d| \\ge d_0 = ${formatNumber(relevant, 2)}`;
  const description = last
    ? `Con ${last.n} observaciones por grupo y efecto verdadero ${formatNumber(d, 2)}, el efecto estimado es ${formatNumber(last.d, 4)} con intervalo de ${formatNumber(last.lower, 4)} a ${formatNumber(last.upper, 4)} y p = ${formatNumber(last.p, 4)}. ` +
      `El efecto mínimo relevante es ${formatNumber(relevant, 2)}; ${last.upper < relevant ? 'el intervalo entero queda por debajo de él' : 'el intervalo todavía lo alcanza'}.`
    : 'Todavía no hay estudios.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'n por grupo', value: last ? String(last.n) : 'no definido' },
        {
          label: 'Efecto estimado',
          value: last ? formatNumber(last.d, 4) : 'no definido',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Valor p',
          value: last ? formatNumber(last.p, 4) : 'no definido',
          color: DATA_COLORS.negative,
        },
        {
          label: '¿Significativo al 5 %?',
          value: last ? (last.p < ALPHA ? 'sí' : 'no') : 'no definido',
        },
        {
          label: '¿Relevante en la práctica?',
          value: last
            ? last.lower >= relevant
              ? 'sí'
              : last.upper < relevant
                ? 'no'
                : 'no se sabe'
            : 'no definido',
        },
      ]}
      legend={[
        { label: 'Valor p (escala logarítmica)', color: DATA_COLORS.negative, shape: 'circle' },
        {
          label: 'Efecto estimado con intervalo al 95 %',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Efecto mínimo relevante', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={texExponents(header)} />
      <div className={styles.pair}>
        <ChartSvg
          label="Valor p frente al tamaño de muestra."
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
        >
          {(box) => {
            const x = scaleLog()
              .domain([N_MIN, N_MAX])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLog()
              .domain([P_FLOOR, 1])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  tickValues={[1e-12, 1e-8, 1e-4, 0.05, 1]}
                  format={(v) => (v === 0.05 ? '0.05' : v === 1 ? '1' : powerOfTen(v))}
                  label="Valor p"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  tickValues={[10, 100, 1000, 10000, 100000]}
                  format={(v) => formatNumber(v, 0)}
                  label="n por grupo"
                />
                <g aria-hidden="true">
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(ALPHA)}
                    y2={y(ALPHA)}
                    stroke={DATA_COLORS.negative}
                    strokeDasharray="5 4"
                  />
                  {studies.map((s) => (
                    <circle
                      key={s.n}
                      cx={x(s.n)}
                      cy={y(Math.max(P_FLOOR, s.p))}
                      r={4}
                      fill={DATA_COLORS.negative}
                    />
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label="Efecto estimado e intervalo frente al tamaño de muestra."
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLog()
              .domain([N_MIN, N_MAX])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const hi = Math.max(relevant * 1.3, 0.3);
            const y = scaleLinear()
              .domain([-hi, hi * 1.5])
              .range([box.inner.top + box.inner.height, box.inner.top])
              .clamp(true);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={5}
                  label="Efecto d"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  tickValues={[10, 100, 1000, 10000, 100000]}
                  format={(v) => formatNumber(v, 0)}
                  label="n por grupo"
                />
                <g aria-hidden="true">
                  <rect
                    x={box.inner.left}
                    width={box.inner.width}
                    y={y(hi * 1.5)}
                    height={Math.max(0, y(relevant) - y(hi * 1.5))}
                    fill={DATA_COLORS.tertiary}
                    opacity={0.08}
                  />
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(relevant)}
                    y2={y(relevant)}
                    stroke={DATA_COLORS.tertiary}
                    strokeDasharray="5 4"
                    strokeWidth={2}
                  />
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(0)}
                    y2={y(0)}
                    stroke={DATA_COLORS.muted}
                  />
                  {studies.map((s) => (
                    <g key={s.n}>
                      <line
                        x1={x(s.n)}
                        x2={x(s.n)}
                        y1={y(s.lower)}
                        y2={y(s.upper)}
                        stroke={DATA_COLORS.primary}
                        strokeWidth={2}
                      />
                      <circle cx={x(s.n)} cy={y(s.d)} r={3} fill={DATA_COLORS.primary} />
                    </g>
                  ))}
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
