import { useMemo } from 'react';
import { chiSquare } from '../../../lib/distributions/continuous.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const DAYS = 500;
const LEVEL = 0.99;
const Z99 = 2.3263;
const CHUNKS = 10;
const SPLIT = 250;

export type BacktestMode = 'var' | 'estrategia';

/** Kupiec's proportion-of-failures likelihood ratio for x violations in n days at coverage p. */
function kupiec(n: number, x: number, p: number): { lr: number; pValue: number } {
  const phat = x / n;
  const ll = (q: number) => (n - x) * Math.log(1 - q) + (x > 0 ? x * Math.log(q) : 0);
  const lr = x === 0 ? -2 * ll(p) : 2 * (ll(phat) - ll(p));
  return { lr, pValue: 1 - chiSquare(1).cdf(lr) };
}

/**
 * Backtesting. In the VaR mode, 500 days of returns (normal or Student t)
 * are checked against a normal 99 % VaR, the violations are counted and
 * Kupiec's test compares them with the expected 1 %. In the strategy mode,
 * many moving-average rules are tried on a random walk: the best one on the
 * first 250 days is then run on the next 250.
 */
export function BacktestView({
  title,
  mode: mode0,
  tails: tails0,
  variants: variants0,
  violations,
  seed: seed0,
}: {
  title: string;
  mode: BacktestMode;
  tails: 'normal' | 't3';
  variants: number;
  violations?: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'modo',
      label: 'Prueba',
      options: [
        { value: 'var', label: 'VaR al 99 %' },
        { value: 'estrategia', label: 'reglas de inversión' },
      ],
      default: mode0,
    },
    {
      type: 'select',
      key: 'colas',
      label: 'Distribución de los rendimientos',
      options: [
        { value: 'normal', label: 'normal' },
        { value: 't3', label: 't de Student con 3 g. l.' },
      ],
      default: tails0,
    },
    {
      type: 'number',
      key: 'variantes',
      label: 'Reglas probadas',
      min: 1,
      max: 100,
      step: 1,
      default: variants0,
      symbol: 'M',
    },
  ];
  const parameters = useParameters(definitions);
  const mode = parameters.values.modo as BacktestMode;
  const tails = parameters.values.colas as 'normal' | 't3';
  const variants = Number(parameters.values.variantes);
  const seed = useSeed(seed0);
  const returns = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: DAYS }, () => {
      if (tails === 'normal') return random.normal();
      const z = random.normal();
      const c = random.normal() ** 2 + random.normal() ** 2 + random.normal() ** 2;
      return z / Math.sqrt(c / 3) / Math.sqrt(3);
    });
  }, [seed.seed, tails]);
  const varLine = -Z99;
  const hits = returns.map((r) => r < varLine);
  const strategy = useMemo(() => {
    const prices: number[] = [100];
    returns.forEach((r) => prices.push((prices[prices.length - 1] ?? 100) * (1 + 0.01 * r)));
    const run = (w: number, from: number, to: number) => {
      let total = 0;
      for (let t = Math.max(from, w); t < to; t += 1) {
        const ma = prices.slice(t - w, t).reduce((a, b) => a + b, 0) / w;
        if ((prices[t] ?? 0) > ma) total += 0.01 * (returns[t] ?? 0);
      }
      return total * 100;
    };
    const windows = Array.from({ length: variants }, (_, i) => 3 + i);
    const inSample = windows.map((w) => run(w, 0, SPLIT));
    const best = inSample.reduce((b, v, i) => (v > (inSample[b] ?? -Infinity) ? i : b), 0);
    return {
      windows,
      inSample,
      best,
      out: run(windows[best] ?? 3, SPLIT, DAYS),
      bestIn: inSample[best] ?? 0,
    };
  }, [returns, variants]);
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from({ length: CHUNKS + 1 }, (_, k) => `Días hasta ${(k * DAYS) / CHUNKS}`),
    rate: 2,
    resetKey: `${mode}|${tails}|${variants}|${seed.seed}`,
  });
  const upTo = (index * DAYS) / CHUNKS;
  const x = violations ?? hits.slice(0, upTo).filter(Boolean).length;
  const n = violations !== undefined ? DAYS : Math.max(1, upTo);
  const k = kupiec(n, x, 1 - LEVEL);
  const g = (v: number, d = 2) => formatNumber(v, d);
  const tex =
    mode === 'var'
      ? `n = ${n},\\ x = ${x}:\\quad LR = 2\\left[${n - x}\\log(1 - \\hat{p}) + ${x}\\log\\hat{p} - ${n - x}\\log 0.99 - ${x}\\log 0.01\\right] = ${g(k.lr)}`
      : `\\text{mejor regla: media de } ${strategy.windows[strategy.best] ?? 3} \\text{ días},\\ ${g(strategy.bestIn)}\\,\\% \\text{ dentro},\\ ${g(strategy.out)}\\,\\% \\text{ fuera}`;
  const description =
    mode === 'var'
      ? `VaR normal al 99 % sobre ${n} días con rendimientos ${tails === 'normal' ? 'normales' : 't de Student'}: ${x} violaciones frente a ${g(n * 0.01, 1)} esperadas; Kupiec LR = ${g(k.lr)}, valor p ${formatProbability(k.pValue)}.`
      : `Se probaron ${variants} reglas de media móvil sobre una caminata aleatoria: la mejor en los primeros ${SPLIT} días ganó ${g(strategy.bestIn)} % y en los ${DAYS - SPLIT} siguientes ${g(strategy.out)} %.`;
  const cum: number[] = [];
  returns.forEach((r) => cum.push((cum[cum.length - 1] ?? 0) + r));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={
        mode === 'var'
          ? [
              { label: 'Violaciones', value: `${x} de ${n} días`, color: DATA_COLORS.negative },
              { label: 'Esperadas', value: g(n * 0.01, 1) },
              { label: 'Kupiec LR', value: g(k.lr), color: DATA_COLORS.primary },
              { label: 'Valor p', value: formatProbability(k.pValue) },
            ]
          : [
              { label: 'Reglas probadas', value: String(variants) },
              {
                label: 'Ganancia de la mejor dentro de muestra',
                value: `${g(strategy.bestIn)} %`,
                color: DATA_COLORS.primary,
              },
              {
                label: 'Ganancia de esa regla fuera de muestra',
                value: `${g(strategy.out)} %`,
                color: DATA_COLORS.negative,
              },
            ]
      }
      legend={
        mode === 'var'
          ? [
              {
                label: 'Rendimiento diario (desviaciones)',
                color: DATA_COLORS.primary,
                shape: 'line',
              },
              { label: 'VaR al 99 %', color: DATA_COLORS.negative, shape: 'dashed' },
              { label: 'Violación', color: DATA_COLORS.highlight, shape: 'circle' },
            ]
          : [
              {
                label: 'Rendimiento acumulado del activo',
                color: DATA_COLORS.primary,
                shape: 'line',
              },
              {
                label: 'Separación entre dentro y fuera de muestra',
                color: DATA_COLORS.muted,
                shape: 'dashed',
              },
            ]
      }
      description={description}
      dataTable={
        mode === 'var'
          ? {
              caption: 'Violaciones',
              columns: ['día', 'rendimiento'],
              rows: returns.map((r, t) => [t + 1, g(r)]).filter((_, t) => hits[t]),
            }
          : {
              caption: 'Ganancia dentro de muestra por regla',
              columns: ['ventana', 'ganancia (%)'],
              rows: strategy.windows.map((w, i) => [w, g(strategy.inSample[i] ?? 0)]),
            }
      }
    >
      <FormulaLine tex={tex} />
      {mode === 'var' ? (
        <SeriesChart
          label={description}
          series={[
            {
              points: returns.slice(0, upTo).map((r, t) => ({ x: t + 1, y: r })),
              color: DATA_COLORS.primary,
              width: 0.8,
            },
            {
              points: [
                { x: 1, y: varLine },
                { x: DAYS, y: varLine },
              ],
              color: DATA_COLORS.negative,
              width: 1.6,
              dashed: true,
            },
          ]}
          xDomain={[1, DAYS]}
          yDomain={[Math.min(-5, ...returns) - 0.5, Math.max(...returns) + 0.5]}
          xLabel="día"
          yLabel="rendimiento"
          aspect={0.35}
        >
          {({ x: xs, y: ys }) => (
            <g>
              {returns
                .slice(0, upTo)
                .map((r, t) =>
                  hits[t] ? (
                    <circle key={t} cx={xs(t + 1)} cy={ys(r)} r={4} fill={DATA_COLORS.highlight} />
                  ) : null,
                )}
            </g>
          )}
        </SeriesChart>
      ) : (
        <SeriesChart
          label={description}
          series={[
            {
              points: cum.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
              color: DATA_COLORS.primary,
              width: 1.4,
            },
            {
              points: [
                { x: SPLIT, y: Math.min(...cum) },
                { x: SPLIT, y: Math.max(...cum) },
              ],
              color: DATA_COLORS.muted,
              width: 1.2,
              dashed: true,
            },
          ]}
          xDomain={[1, DAYS]}
          yDomain={[Math.min(...cum) - 1, Math.max(...cum) + 1]}
          xLabel="día"
          yLabel="acumulado"
          aspect={0.35}
        />
      )}
      {violations !== undefined && mode === 'var' && (
        <p className={styles.caption}>
          La prueba de Kupiec usa el conteo del ejemplo, {violations} violaciones en {DAYS} días.
        </p>
      )}
    </VizFrame>
  );
}
