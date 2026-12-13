import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { brownianPath } from '../../../lib/stochastic/brownian.ts';
import {
  ITO_FUNCTION_IDS,
  itoComparison,
  itoFunction,
  type ItoFunctionId,
} from '../../../lib/stochastic/ito.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { LineCanvas } from '../../shared/LineCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ItoLemma.module.css';
import type { ModeConfig } from './schema.ts';

const HORIZON = 1;
const MIN_LEVEL = 2;
const LEVELS_PER_SECOND = 1;
const S0 = 1;

const FUNCTION_LABELS: Record<ItoFunctionId, string> = {
  cuadrado: 'f(x) = x²',
  cubo: 'f(x) = x³',
  exponencial: 'f(x) = eˣ',
  seno: 'f(x) = sen x',
  geometrico: 'Browniano geométrico',
};

/** TeX of Itô's formula for each function, with its second-order term. */
const FUNCTION_TEX: Record<ItoFunctionId, string> = {
  cuadrado: 'd(W_t^2) = 2 W_t\\, dW_t + dt',
  cubo: 'd(W_t^3) = 3 W_t^2\\, dW_t + 3 W_t\\, dt',
  exponencial: 'd(e^{W_t}) = e^{W_t}\\, dW_t + \\tfrac{1}{2} e^{W_t}\\, dt',
  seno: 'd(\\sin W_t) = \\cos W_t\\, dW_t - \\tfrac{1}{2} \\sin W_t\\, dt',
  geometrico: 'dS_t = \\mu S_t\\, dt + \\sigma S_t\\, dW_t',
};

interface LemmaViewProps {
  config: ModeConfig<'lema'>;
  title: string;
  seed: number;
}

/**
 * f(W_t) rebuilt step by step along one Brownian path, on grids that double
 * in resolution. Adding up the ordinary chain rule f'(W) dW misses the true
 * value by an amount that does not shrink with the grid; adding the Itô term
 * (1/2) f''(W) dt closes the gap. The missing piece is the quadratic
 * variation (dW)^2 = dt.
 */
export function LemmaView({ config, title, seed: initialSeed }: LemmaViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'funcion',
        label: 'Función',
        options: ITO_FUNCTION_IDS.map((value) => ({ value, label: FUNCTION_LABELS[value] })),
        default: config.funcion ?? 'cuadrado',
      },
      {
        type: 'number',
        key: 'mu',
        label: 'Deriva del browniano geométrico',
        symbol: 'μ',
        min: -1,
        max: 1,
        step: 0.05,
        digits: 2,
        default: config.mu ?? 0.1,
        shownWhen: { key: 'funcion', values: ['geometrico'] },
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Volatilidad del browniano geométrico',
        symbol: 'σ',
        min: 0.1,
        max: 1.5,
        step: 0.05,
        digits: 2,
        default: config.sigma ?? 0.8,
        shownWhen: { key: 'funcion', values: ['geometrico'] },
      },
    ],
    [config.funcion, config.mu, config.sigma],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const fnId = values.funcion as ItoFunctionId;
  const mu = Number(values.mu);
  const sigma = Number(values.sigma);
  const maxLevel = config.nivelMaximo ?? 10;
  const seed = useSeed(initialSeed);
  const finest = 2 ** maxLevel;

  const path = useMemo(
    () => brownianPath(finest, HORIZON, new Random(seed.seed)),
    [finest, seed.seed],
  );
  const fn = useMemo(() => itoFunction(fnId, { s0: S0, mu, sigma }), [fnId, mu, sigma]);
  const levels = useMemo(
    () =>
      Array.from({ length: maxLevel - MIN_LEVEL + 1 }, (_, k) => {
        const level = MIN_LEVEL + k;
        const n = 2 ** level;
        const stride = finest / n;
        const coarse = Float64Array.from({ length: n + 1 }, (_, i) => path[i * stride] ?? 0);
        const comparison = itoComparison(coarse, HORIZON / n, fn);
        const last = n;
        return {
          n,
          comparison,
          ordinaryError: Math.abs((comparison.ordinary[last] ?? 0) - (comparison.exact[last] ?? 0)),
          itoError: Math.abs((comparison.ito[last] ?? 0) - (comparison.exact[last] ?? 0)),
        };
      }),
    [maxLevel, finest, path, fn],
  );

  const { index, playback } = useStepTimeline({
    count: levels.length - 1,
    labels: levels.map((l) => `n = ${l.n}`),
    rate: LEVELS_PER_SECOND,
    resetKey: `${seed.seed}|${fnId}|${mu}|${sigma}|${maxLevel}`,
  });
  const level = levels[index] ?? levels[0];
  const n = level?.n ?? 1;
  const comparison = level?.comparison;
  const exactT = comparison?.exact[n] ?? 0;
  const ordinaryT = comparison?.ordinary[n] ?? 0;
  const itoT = comparison?.ito[n] ?? 0;
  const correctionT = comparison?.correction[n] ?? 0;
  const dt = HORIZON / n;
  const f = (v: number, d = 3) => formatNumber(v, d);

  let low = Infinity;
  let high = -Infinity;
  for (const series of [comparison?.exact, comparison?.ordinary, comparison?.ito]) {
    for (const v of series ?? []) {
      low = Math.min(low, v);
      high = Math.max(high, v);
    }
  }
  const pad = (high - low) * 0.1 + 1e-6;
  const shown = levels.slice(0, index + 1);
  const errors = levels.flatMap((l) => [l.ordinaryError, l.itoError]).filter((v) => v > 0);

  const header = `${FUNCTION_TEX[fnId]}: \\quad f(W_T) = ${f(exactT)}, \\quad \\text{regla ordinaria } ${f(ordinaryT)}, \\quad \\text{Itô } ${f(itoT)} \\;(n = ${n})`;
  const description =
    `${FUNCTION_LABELS[fnId]} sobre una trayectoria con ${n} intervalos. El valor real en T = 1 es ${f(exactT)}; ` +
    `la regla de la cadena ordinaria acumula ${f(ordinaryT)} y la fórmula de Itô ${f(itoT)}. ` +
    `El término de Itô, la mitad de la integral de f'' dt, aporta ${f(correctionT)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Intervalos n', value: String(n) },
        { label: 'Valor real f(W_T)', value: f(exactT, 4), color: DATA_COLORS.text },
        {
          label: 'Regla de la cadena ordinaria',
          value: f(ordinaryT, 4),
          color: DATA_COLORS.secondary,
        },
        { label: 'Fórmula de Itô', value: f(itoT, 4), color: DATA_COLORS.primary },
        { label: 'Término de Itô ½∫f″ dt', value: f(correctionT, 4), color: DATA_COLORS.highlight },
        { label: 'Error de la regla ordinaria', value: f(level?.ordinaryError ?? 0, 4) },
        { label: 'Error de la fórmula de Itô', value: f(level?.itoError ?? 0, 4) },
      ]}
      legend={[
        { label: 'Valor real f(W_t)', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Suma con la regla ordinaria', color: DATA_COLORS.secondary, shape: 'dashed' },
        { label: 'Suma con la fórmula de Itô', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Término de Itô acumulado', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>f(W_t) reconstruida paso a paso</p>
          <LineCanvas
            series={[
              {
                values: comparison?.exact ?? [],
                x0: 0,
                dx: dt,
                color: DATA_COLORS.text,
                width: 1.4,
              },
              {
                values: comparison?.ordinary ?? [],
                x0: 0,
                dx: dt,
                color: DATA_COLORS.secondary,
                width: 1.6,
                dashed: true,
              },
              {
                values: comparison?.ito ?? [],
                x0: 0,
                dx: dt,
                color: DATA_COLORS.primary,
                width: 1.8,
              },
            ]}
            xDomain={[0, HORIZON]}
            yDomain={[low - pad, high + pad]}
            label={description}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Diferencia con la regla ordinaria y término de Itô</p>
          <LineCanvas
            series={[
              {
                values: (comparison?.exact ?? new Float64Array(0)).map(
                  (v, i) => v - (comparison?.ordinary[i] ?? 0),
                ),
                x0: 0,
                dx: dt,
                color: DATA_COLORS.secondary,
                width: 1.6,
              },
              {
                values: comparison?.correction ?? [],
                x0: 0,
                dx: dt,
                color: DATA_COLORS.highlight,
                width: 1.6,
                dashed: true,
              },
            ]}
            xDomain={[0, HORIZON]}
            yDomain={[
              Math.min(0, ...(comparison?.correction ?? [0])) - 0.2,
              Math.max(0, ...(comparison?.correction ?? [0])) + 0.2,
            ]}
            hRules={[{ value: 0, color: DATA_COLORS.muted, dashed: true }]}
            label={`Lo que le falta a la regla ordinaria sigue al término de Itô acumulado, que al final vale ${f(correctionT)}.`}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>Error final contra el número de intervalos</p>
      <SeriesChart
        series={[
          {
            points: shown.map((l) => ({ x: l.n, y: Math.max(l.ordinaryError, 1e-6) })),
            color: DATA_COLORS.secondary,
            width: 1.8,
            dots: true,
          },
          {
            points: shown.map((l) => ({ x: l.n, y: Math.max(l.itoError, 1e-6) })),
            color: DATA_COLORS.primary,
            width: 1.8,
            dots: true,
          },
        ]}
        xDomain={[2 ** MIN_LEVEL, finest]}
        yDomain={[Math.max(1e-5, Math.min(...errors) / 2), Math.max(...errors, 1e-3) * 2]}
        logX
        logY
        xLabel="intervalos n"
        label="Error en T de la regla ordinaria, que no disminuye, y de la fórmula de Itô, que se reduce con n."
        aspect={0.32}
        minHeight={200}
      />
    </VizFrame>
  );
}
