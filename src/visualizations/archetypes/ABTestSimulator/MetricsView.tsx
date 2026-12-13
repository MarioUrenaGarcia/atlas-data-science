import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { relativeLift } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { axisTicks } from '../../shared/axisTicks.ts';
import { AxisTitles } from '../../shared/AxisTitles.tsx';
import { FitText } from '../../shared/FitText.tsx';
import styles from './ABTestSimulator.module.css';
import { pct } from './format.ts';
import type { MetricsConfig } from './schema.ts';

const STEPS = 20;
const STEPS_PER_SECOND = 3;

type Verdict =
  | 'mejora'
  | 'empeora'
  | 'sin evidencia'
  | 'dentro de la tolerancia'
  | 'no descarta superar la tolerancia';

/**
 * A primary metric decides the experiment; guardrail metrics must not
 * deteriorate beyond a tolerance. Relative differences with 95 % intervals
 * narrow as users accumulate.
 */
export function MetricsView({
  config,
  title,
  conceptId,
}: {
  config: MetricsConfig;
  title: string;
  conceptId: string;
}) {
  const metrics = config.metricas;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const per = Math.max(1, Math.round(config.usuariosPorVariante / STEPS));
  const batches = useMemo(() => {
    const random = new Random(seed.seed + 23 * run);
    return Array.from({ length: STEPS }, () =>
      metrics.map((m) => {
        const pB = Math.min(0.999, m.tasaBase * (1 + m.efectoRelativo));
        return [random.binomial(per, m.tasaBase), random.binomial(per, pB)] as const;
      }),
    );
  }, [seed.seed, run, metrics, per]);
  const reducedMotion = useReducedMotion();
  const [step, update] = useResettableState<number>(`${seed.seed}|${run}`, () =>
    reducedMotion ? STEPS : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
  });
  const n = per * step;
  const results = metrics.map((m, k) => {
    const sA = batches.slice(0, step).reduce((a, b) => a + (b[k]?.[0] ?? 0), 0);
    const sB = batches.slice(0, step).reduce((a, b) => a + (b[k]?.[1] ?? 0), 0);
    const rel = relativeLift(sA, n, sB, n);
    const sign = m.menorEsMejor ? -1 : 1;
    let verdict: Verdict;
    if (m.tipo === 'principal') {
      // Interval of the change in the direction that is good for the business.
      const good = sign > 0 ? [rel.lower, rel.upper] : [-rel.upper, -rel.lower];
      verdict = (good[0] ?? 0) > 0 ? 'mejora' : (good[1] ?? 0) < 0 ? 'empeora' : 'sin evidencia';
    } else {
      const worst = m.menorEsMejor ? rel.upper : -rel.lower;
      verdict =
        worst > (m.tolerancia ?? 0.02)
          ? 'no descarta superar la tolerancia'
          : 'dentro de la tolerancia';
    }
    return { m, rel, verdict };
  });
  const primary = results.find((r) => r.m.tipo === 'principal');
  const guardFail = results.filter(
    (r) => r.m.tipo === 'resguardo' && r.verdict === 'no descarta superar la tolerancia',
  );
  const decision =
    primary?.verdict === 'mejora' && guardFail.length === 0
      ? 'lanzar la variante'
      : primary?.verdict === 'mejora'
        ? 'no lanzar todavía: un resguardo no está asegurado'
        : 'no hay evidencia suficiente';
  const header = primary
    ? `\\hat{r} = \\frac{\\hat{p}_B}{\\hat{p}_A} - 1\\ \\text{(${primary.m.nombre})} = ${formatNumber(primary.rel.value * 100, 2)}\\,\\%,\\quad \\operatorname{EE}_\\delta = ${formatNumber(primary.rel.se * 100, 2)}\\,\\%,\\quad \\hat{r} \\pm 1.96\\,\\operatorname{EE}_\\delta = [${formatNumber(primary.rel.lower * 100, 2)},\\ ${formatNumber(primary.rel.upper * 100, 2)}]\\,\\%`
    : '';
  const description =
    `${n} usuarios por variante. ` +
    results.map((r) => `${r.m.nombre}: ${pct(r.rel.value, 1)} relativo, ${r.verdict}`).join('; ') +
    `. Decisión: ${decision}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Usuarios por variante', value: String(n) },
        ...results.map((r) => ({
          label: `${r.m.nombre} (${r.m.tipo === 'principal' ? 'principal' : 'resguardo'})`,
          value: r.verdict,
          color:
            r.verdict === 'mejora' || r.verdict === 'dentro de la tolerancia'
              ? DATA_COLORS.positive
              : r.verdict === 'sin evidencia'
                ? DATA_COLORS.neutral
                : DATA_COLORS.negative,
        })),
        { label: 'Decisión', value: decision, color: DATA_COLORS.highlight },
      ]}
      legend={[
        { label: 'Métrica principal', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Métrica de resguardo', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Tolerancia de deterioro', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        Cambio relativo de B frente a A en cada métrica, con su intervalo de confianza de 95 %
      </p>
      <ChartSvg
        label={description}
        aspect={0.12 * metrics.length + 0.1}
        minHeight={180}
        maxHeight={360}
        margins={{ left: 120, right: 20, top: 12, bottom: 54 }}
      >
        {(box) => {
          const extent =
            Math.max(
              0.05,
              ...results.flatMap((r) => [Math.abs(r.rel.lower), Math.abs(r.rel.upper)]),
              ...metrics.map((m) => m.tolerancia ?? 0),
            ) * 1.15;
          const x = scaleLinear()
            .domain([-extent, extent])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const row = box.inner.height / metrics.length;
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={axisTicks(box.inner.width, 6)}
                format={(v) => `${Math.round(v * 1000) / 10} %`}
              />
              <AxisTitles box={box} x="Cambio relativo de B frente a A" />
              <line
                x1={x(0)}
                x2={x(0)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.text}
              />
              {results.map((r, k) => {
                const yy = box.inner.top + (k + 0.5) * row;
                const color =
                  r.m.tipo === 'principal' ? DATA_COLORS.primary : DATA_COLORS.secondary;
                const tol = r.m.tolerancia;
                return (
                  <g key={r.m.nombre}>
                    <FitText
                      x={box.inner.left - 8}
                      y={yy}
                      text={r.m.nombre}
                      maxWidth={box.inner.left - 14}
                      fontSize={12}
                      minFontSize={9}
                      textAnchor="end"
                      className={styles.label}
                    />
                    {r.m.tipo === 'resguardo' && tol !== undefined && (
                      <line
                        x1={x(r.m.menorEsMejor ? tol : -tol)}
                        x2={x(r.m.menorEsMejor ? tol : -tol)}
                        y1={yy - row * 0.35}
                        y2={yy + row * 0.35}
                        stroke={DATA_COLORS.negative}
                        strokeWidth={2}
                        strokeDasharray="4 3"
                      />
                    )}
                    <line
                      x1={x(r.rel.lower)}
                      x2={x(r.rel.upper)}
                      y1={yy}
                      y2={yy}
                      stroke={color}
                      strokeWidth={3}
                    />
                    <circle
                      cx={x(r.rel.value)}
                      cy={yy}
                      r={6}
                      fill={color}
                      stroke={DATA_COLORS.text}
                    />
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
