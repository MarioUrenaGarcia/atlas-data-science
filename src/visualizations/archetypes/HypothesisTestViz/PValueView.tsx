import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { pValueFromCdf, type Alternative } from '../../../lib/inference/tests.ts';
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
import { ALTERNATIVE_OPTIONS } from './shared.ts';

const MAX_STUDIES = 1000;
const STEPS_PER_SECOND = 6;
const BINS = 20;
const Z_LIMIT = 4.5;
const CURVE_POINTS = 200;

const standard = normal(0, 1);

interface Sim {
  zs: number[];
  ps: number[];
}

interface PValueViewProps {
  title: string;
  effect: number;
  n: number;
  alternative: Alternative;
  seed: SeedState;
}

/**
 * Each simulated study produces a z statistic; its p-value is the area under
 * the null density at least as extreme. Under the null the p-values are
 * uniform on (0, 1); under an alternative they pile up near zero, the more
 * so the larger the power.
 */
export function PValueView({ title, effect: e0, n: n0, alternative: t0, seed }: PValueViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'effect',
        label: 'Efecto verdadero',
        symbol: 'δ',
        min: -1,
        max: 1,
        step: 0.05,
        default: e0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 1,
        max: 200,
        step: 1,
        default: n0,
      },
      {
        type: 'select',
        key: 'tails',
        label: 'Hipótesis alternativa',
        options: ALTERNATIVE_OPTIONS,
        default: t0,
      },
    ],
    [e0, n0, t0],
  );
  const parameters = useParameters(definitions);
  const effect = Number(parameters.values.effect);
  const n = Number(parameters.values.n);
  const tails = String(parameters.values.tails) as Alternative;
  const shift = effect * Math.sqrt(n);
  const [run, setRun] = useState(0);
  const runKey = `${effect}|${n}|${tails}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    zs: [],
    ps: [],
  }));
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const zs: number[] = [];
      const ps: number[] = [];
      for (let k = 0; k < count && prev.zs.length + zs.length < MAX_STUDIES; k += 1) {
        const z = g.normal(shift, 1);
        zs.push(z);
        ps.push(pValueFromCdf((v) => standard.cdf(v), z, tails));
      }
      return { zs: [...prev.zs, ...zs], ps: [...prev.ps, ...ps] };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.zs.length >= MAX_STUDIES,
  });
  const total = sim.ps.length;
  const lastZ = sim.zs[total - 1];
  const lastP = sim.ps[total - 1];
  const below05 = sim.ps.filter((p) => p < 0.05).length;
  const below01 = sim.ps.filter((p) => p < 0.01).length;
  const counts = Array.from({ length: BINS }, () => 0);
  for (const p of sim.ps)
    counts[Math.min(BINS - 1, Math.floor(p * BINS))] =
      (counts[Math.min(BINS - 1, Math.floor(p * BINS))] ?? 0) + 1;
  const maxCount = Math.max(1, ...counts, total / BINS);
  const pTex =
    lastZ === undefined
      ? ''
      : tails === 'dos-colas'
        ? `p = 2\\,P(Z \\ge |${formatNumber(lastZ, 2)}|) = ${formatNumber(lastP ?? 0, 4)}`
        : tails === 'mayor'
          ? `p = P(Z \\ge ${formatNumber(lastZ, 2)}) = ${formatNumber(lastP ?? 0, 4)}`
          : `p = P(Z \\le ${formatNumber(lastZ, 2)}) = ${formatNumber(lastP ?? 0, 4)}`;
  const header = `${pTex ? `${pTex},\\quad ` : ''}\\text{estudios con } p < 0.05: ${below05}/${total}`;
  const description =
    `Valores p de ${total} estudios simulados con efecto ${formatNumber(effect, 2)} y n = ${n}. ` +
    (lastZ === undefined
      ? ''
      : `El último tuvo Z = ${formatNumber(lastZ, 2)} y p = ${formatNumber(lastP ?? 0, 4)}. `) +
    `${below05} de ${total} tienen p menor que 0.05 y ${below01} menor que 0.01.`;
  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => -Z_LIMIT + (2 * Z_LIMIT * i) / CURVE_POINTS,
  );
  const extreme = (v: number) =>
    lastZ !== undefined &&
    (tails === 'mayor'
      ? v >= lastZ
      : tails === 'menor'
        ? v <= lastZ
        : Math.abs(v) >= Math.abs(lastZ));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Estudios', value: String(total) },
        { label: 'Último Z', value: lastZ === undefined ? 'no definido' : formatNumber(lastZ, 3) },
        {
          label: 'Último valor p',
          value: lastP === undefined ? 'no definido' : formatNumber(lastP, 4),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Proporción con p < 0.05',
          value: total ? formatNumber(below05 / total, 3) : 'no definido',
        },
        {
          label: 'Proporción con p < 0.01',
          value: total ? formatNumber(below01 / total, 3) : 'no definido',
        },
      ]}
      legend={[
        { label: 'Densidad del estadístico bajo H₀', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Área del valor p del último estudio', color: DATA_COLORS.negative },
        { label: 'Histograma de valores p', color: DATA_COLORS.secondary },
        { label: 'Altura esperada si H₀ es cierta', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Densidad nula y área del valor p. ${description}`}
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 48 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([-Z_LIMIT, Z_LIMIT])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, 0.45])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const base = y(0);
            const shaded = (keep: (v: number) => boolean) => {
              const pts = xs.filter(keep);
              if (pts.length < 2) return '';
              return [
                `${x(pts[0] ?? 0)},${base}`,
                ...pts.map((v) => `${x(v)},${y(standard.pdf(v))}`),
                `${x(pts[pts.length - 1] ?? 0)},${base}`,
              ].join(' ');
            };
            return (
              <g>
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={6}
                  label="Z bajo H₀"
                />
                <g aria-hidden="true">
                  {tails === 'dos-colas' && lastZ !== undefined ? (
                    <>
                      <polygon
                        points={shaded((v) => v <= -Math.abs(lastZ))}
                        fill={DATA_COLORS.negative}
                        opacity={0.6}
                      />
                      <polygon
                        points={shaded((v) => v >= Math.abs(lastZ))}
                        fill={DATA_COLORS.negative}
                        opacity={0.6}
                      />
                    </>
                  ) : (
                    <polygon points={shaded(extreme)} fill={DATA_COLORS.negative} opacity={0.6} />
                  )}
                  <polyline
                    points={xs.map((v) => `${x(v)},${y(standard.pdf(v))}`).join(' ')}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={2.5}
                  />
                  {lastZ !== undefined && (
                    <line
                      x1={x(Math.max(-Z_LIMIT, Math.min(Z_LIMIT, lastZ)))}
                      x2={x(Math.max(-Z_LIMIT, Math.min(Z_LIMIT, lastZ)))}
                      y1={box.inner.top}
                      y2={base}
                      stroke={DATA_COLORS.text}
                      strokeWidth={2}
                    />
                  )}
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Histograma de los valores p simulados; ${below05} de ${total} son menores que 0.05.`}
          aspect={0.75}
          minHeight={220}
          maxHeight={340}
          margins={{ top: 12, right: 16, bottom: 46, left: 48 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([0, 1])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([0, maxCount * 1.1])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="Estudios"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="Valor p"
                />
                <g aria-hidden="true">
                  {counts.map((c, i) => (
                    <rect
                      key={i}
                      x={x(i / BINS) + 0.5}
                      width={x(1 / BINS) - x(0) - 1}
                      y={y(c)}
                      height={y(0) - y(c)}
                      fill={i === 0 ? DATA_COLORS.negative : DATA_COLORS.secondary}
                      opacity={0.8}
                    />
                  ))}
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(total / BINS)}
                    y2={y(total / BINS)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="5 4"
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
