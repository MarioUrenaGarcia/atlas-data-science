import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  TERMINAL_IDS,
  feynmanKacSolution,
  terminalValue,
  type TerminalId,
} from '../../../lib/stochastic/pricing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './PricingLab.module.css';
import type { ModeConfig } from './schema.ts';

const BATCHES = 50;
const BATCHES_PER_SECOND = 6;
const CURVE_POINTS = 120;
const X_SPAN = 3;
const Z = 1.96;

const TERMINAL_LABELS: Record<TerminalId, string> = {
  indicadora: 'Indicadora 1{x > a}',
  cuadratica: 'Cuadrática x²',
  rampa: 'Rampa máx(x - a, 0)',
};

const TERMINAL_TEX: Record<TerminalId, string> = {
  indicadora: '\\mathbf{1}\\{x > a\\}',
  cuadratica: 'x^2',
  rampa: '\\max(x - a, 0)',
};

interface FeynmanKacViewProps {
  config: ModeConfig<'feynman-kac'>;
  title: string;
  seed: number;
}

/**
 * The Feynman-Kac formula: the solution of a backward parabolic equation with
 * terminal value g equals a discounted expectation over Brownian paths. The
 * solution curve u(x, 0), computed in closed form, is compared at one point
 * with a Monte Carlo average of e^{-r T} g(x + mu T + sigma W_T) that grows
 * sample by sample, with its confidence interval.
 */
export function FeynmanKacView({ config, title, seed: initialSeed }: FeynmanKacViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'terminal',
        label: 'Condición final g',
        options: TERMINAL_IDS.map((value) => ({ value, label: TERMINAL_LABELS[value] })),
        default: config.terminal ?? 'rampa',
      },
      {
        type: 'number',
        key: 'x',
        label: 'Punto inicial',
        symbol: 'x',
        min: -2,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.x ?? 0,
      },
      {
        type: 'number',
        key: 'plazo',
        label: 'Plazo',
        symbol: 'T',
        min: 0.1,
        max: 4,
        step: 0.1,
        digits: 1,
        default: config.plazo ?? 1,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Volatilidad',
        symbol: 'σ',
        min: 0.2,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.sigma ?? 1,
      },
      {
        type: 'number',
        key: 'tasa',
        label: 'Tasa de descuento',
        symbol: 'r',
        min: 0,
        max: 0.5,
        step: 0.01,
        digits: 2,
        default: config.tasa ?? 0.05,
      },
    ],
    [config.terminal, config.x, config.plazo, config.sigma, config.tasa],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const kind = values.terminal as TerminalId;
  const x0 = Number(values.x);
  const horizon = Number(values.plazo);
  const sigma = Number(values.sigma);
  const rate = Number(values.tasa);
  const mu = config.mu ?? 0;
  const level = config.nivel ?? 0;
  const samples = config.muestras ?? 4000;
  const seed = useSeed(initialSeed);

  const draws = useMemo(() => {
    const random = new Random(seed.seed);
    const discount = Math.exp(-rate * horizon);
    return Array.from({ length: samples }, () => {
      const end = x0 + mu * horizon + sigma * Math.sqrt(horizon) * random.normal();
      return discount * terminalValue(kind, end, level);
    });
  }, [seed.seed, samples, rate, horizon, x0, mu, sigma, kind, level]);

  const { index, playback } = useStepTimeline({
    count: BATCHES,
    rate: BATCHES_PER_SECOND,
    resetKey: `${seed.seed}|${kind}|${x0}|${horizon}|${sigma}|${rate}|${samples}`,
  });
  const used = Math.max(1, Math.round((samples * index) / BATCHES));
  const exact = feynmanKacSolution(kind, x0, horizon, mu, sigma, rate, level);
  const running = useMemo(() => {
    const points: { x: number; y: number }[] = [];
    let sum = 0;
    draws.forEach((v, i) => {
      sum += v;
      if ((i + 1) % Math.max(1, Math.floor(samples / 200)) === 0)
        points.push({ x: i + 1, y: sum / (i + 1) });
    });
    return points;
  }, [draws, samples]);
  const usedDraws = draws.slice(0, used);
  const estimate = usedDraws.reduce((s, v) => s + v, 0) / used;
  const sd = Math.sqrt(
    usedDraws.reduce((s, v) => s + (v - estimate) ** 2, 0) / Math.max(1, used - 1),
  );
  const half = (Z * sd) / Math.sqrt(used);
  const f = (v: number, d = 4) => formatNumber(v, d);

  const xs = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, k) => x0 - X_SPAN + (2 * X_SPAN * k) / CURVE_POINTS,
  );
  const solution = xs.map((x) => ({
    x,
    y: feynmanKacSolution(kind, x, horizon, mu, sigma, rate, level),
  }));
  const terminal = xs.map((x) => ({ x, y: terminalValue(kind, x, level) }));
  const top =
    Math.max(...solution.map((p) => p.y), ...terminal.map((p) => p.y), estimate + half) * 1.08 +
    0.01;
  const runningShown = running.filter((p) => p.x <= used);
  const runLow = Math.min(exact, ...runningShown.map((p) => p.y)) - 0.1 * (Math.abs(exact) + 0.1);
  const runHigh = Math.max(exact, ...runningShown.map((p) => p.y)) + 0.1 * (Math.abs(exact) + 0.1);

  const header = `u(x, 0) = e^{-rT}\\, \\mathbb{E}\\big[g(x + \\mu T + \\sigma W_T)\\big], \\quad g(x) = ${TERMINAL_TEX[kind]}: \\quad u(${f(x0, 1)}, 0) = ${f(exact)}, \\quad \\text{Monte Carlo: } ${f(estimate)} \\pm ${f(half)}`;
  const description =
    `Condición final ${TERMINAL_LABELS[kind]} con plazo ${f(horizon, 1)}, volatilidad ${f(sigma, 1)} y tasa ${f(rate, 2)}. ` +
    `La solución exacta en x = ${f(x0, 1)} es ${f(exact)}; el promedio de ${used} trayectorias simuladas es ${f(estimate)} con intervalo del 95 % de ±${f(half)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Muestras usadas', value: String(used) },
        { label: 'Solución exacta u(x, 0)', value: f(exact), color: DATA_COLORS.primary },
        { label: 'Promedio de Monte Carlo', value: f(estimate), color: DATA_COLORS.highlight },
        { label: 'Semiancho del intervalo del 95 %', value: f(half) },
        { label: 'Error absoluto', value: f(Math.abs(estimate - exact)) },
      ]}
      legend={[
        { label: 'Condición final g(x)', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Solución u(x, 0)', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Estimación de Monte Carlo con intervalo',
          color: DATA_COLORS.highlight,
          shape: 'circle',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Solución de la ecuación y condición final</p>
          <SeriesChart
            series={[
              { points: terminal, color: DATA_COLORS.secondary, width: 1.4, dashed: true },
              { points: solution, color: DATA_COLORS.primary, width: 2 },
              {
                points: [
                  { x: x0, y: estimate - half },
                  { x: x0, y: estimate + half },
                ],
                color: DATA_COLORS.highlight,
                width: 3,
              },
              { points: [{ x: x0, y: estimate }], color: DATA_COLORS.highlight, dots: true },
            ]}
            xDomain={[x0 - X_SPAN, x0 + X_SPAN]}
            yDomain={[Math.min(0, ...solution.map((p) => p.y)), top]}
            xLabel="punto inicial x"
            label={description}
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Promedio de Monte Carlo contra el número de muestras</p>
          <SeriesChart
            series={[
              { points: runningShown, color: DATA_COLORS.highlight, width: 1.8 },
              {
                points: [
                  { x: 1, y: exact },
                  { x: samples, y: exact },
                ],
                color: DATA_COLORS.primary,
                dashed: true,
              },
            ]}
            xDomain={[1, samples]}
            yDomain={[runLow, runHigh]}
            logX
            xLabel="muestras"
            label={`Promedio acumulado de Monte Carlo hasta ${used} muestras contra la solución exacta ${f(exact)}.`}
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
