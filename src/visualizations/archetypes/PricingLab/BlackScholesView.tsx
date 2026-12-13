import { useMemo } from 'react';
import { standardNormalCdf } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  blackScholesCall,
  blackScholesCallDelta,
  blackScholesD,
  blackScholesPut,
  riskNeutralTerminal,
  type OptionInputs,
} from '../../../lib/stochastic/pricing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './PricingLab.module.css';
import type { ModeConfig } from './schema.ts';

const BATCHES = 50;
const BATCHES_PER_SECOND = 6;
const CURVE_POINTS = 120;
const Z = 1.96;
/** Fractions of the maturity drawn as price curves, from the full term to expiry. */
const TERM_FRACTIONS = [1, 0.5, 0.1];

interface BlackScholesViewProps {
  config: ModeConfig<'black-scholes'>;
  title: string;
  seed: number;
}

/**
 * The Black-Scholes price of a European call two ways: the closed formula,
 * drawn as a curve against the spot for several times to maturity, and a
 * Monte Carlo average of discounted payoffs of risk-neutral terminal prices,
 * which converges to it sample by sample. The histogram shows the lognormal
 * law of the terminal price with the strike marked.
 */
export function BlackScholesView({ config, title, seed: initialSeed }: BlackScholesViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'precio',
        label: 'Precio actual',
        symbol: 'S₀',
        min: 10,
        max: 500,
        step: 1,
        default: config.precio ?? 100,
      },
      {
        type: 'number',
        key: 'ejercicio',
        label: 'Precio de ejercicio',
        symbol: 'K',
        min: 10,
        max: 500,
        step: 1,
        default: config.ejercicio ?? 100,
      },
      {
        type: 'number',
        key: 'volatilidad',
        label: 'Volatilidad',
        symbol: 'σ',
        min: 0.05,
        max: 1,
        step: 0.01,
        digits: 2,
        default: config.volatilidad ?? 0.2,
      },
      {
        type: 'number',
        key: 'tasa',
        label: 'Tasa libre de riesgo',
        symbol: 'r',
        min: 0,
        max: 0.2,
        step: 0.005,
        digits: 3,
        default: config.tasa ?? 0.05,
      },
      {
        type: 'number',
        key: 'vencimiento',
        label: 'Vencimiento en años',
        symbol: 'T',
        min: 0.05,
        max: 5,
        step: 0.05,
        digits: 2,
        default: config.vencimiento ?? 1,
      },
    ],
    [config.precio, config.ejercicio, config.volatilidad, config.tasa, config.vencimiento],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const inputs: OptionInputs = {
    spot: Number(values.precio),
    strike: Number(values.ejercicio),
    rate: Number(values.tasa),
    volatility: Number(values.volatilidad),
    maturity: Number(values.vencimiento),
  };
  const { spot, strike, rate, volatility, maturity } = inputs;
  const samples = config.muestras ?? 10000;
  const seed = useSeed(initialSeed);

  const terminals = useMemo(() => {
    const random = new Random(seed.seed);
    const base = { spot, strike, rate, volatility, maturity };
    return Array.from({ length: samples }, () => riskNeutralTerminal(base, random.normal()));
  }, [seed.seed, samples, spot, strike, rate, volatility, maturity]);

  const { index, playback } = useStepTimeline({
    count: BATCHES,
    rate: BATCHES_PER_SECOND,
    resetKey: `${seed.seed}|${spot}|${strike}|${rate}|${volatility}|${maturity}|${samples}`,
  });
  const used = Math.max(1, Math.round((samples * index) / BATCHES));
  const discount = Math.exp(-rate * maturity);
  const payoffs = terminals.slice(0, used).map((s) => discount * Math.max(0, s - strike));
  const estimate = payoffs.reduce((a, b) => a + b, 0) / used;
  const sd = Math.sqrt(
    payoffs.reduce((a, b) => a + (b - estimate) ** 2, 0) / Math.max(1, used - 1),
  );
  const half = (Z * sd) / Math.sqrt(used);
  const call = blackScholesCall(inputs);
  const put = blackScholesPut(inputs);
  const delta = blackScholesCallDelta(inputs);
  const { d1, d2 } = blackScholesD(inputs);
  const inMoney = terminals.slice(0, used).filter((s) => s > strike).length / used;
  const f = (v: number, d = 2) => formatNumber(v, d);

  const lo = Math.max(1, strike * 0.4);
  const hi = strike * 1.8;
  const spots = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, k) => lo + ((hi - lo) * k) / CURVE_POINTS,
  );
  const curves = TERM_FRACTIONS.map((fraction) =>
    spots.map((s) => ({
      x: s,
      y: blackScholesCall({ ...inputs, spot: s, maturity: maturity * fraction }),
    })),
  );
  const payoffCurve = spots.map((s) => ({ x: s, y: Math.max(0, s - strike) }));
  const usedTerminals = terminals.slice(0, used);
  const histLo = Math.max(0, Math.min(...terminals) * 0.95);
  const histHi = Math.max(...terminals) * 1.02;
  const bins = makeBins(histLo, histHi, null);

  const header = `C = S_0\\,\\Phi(d_1) - K e^{-rT}\\Phi(d_2) = ${f(spot)}\\,\\Phi(${f(d1, 3)}) - ${f(strike)}\\, e^{-${f(rate * maturity, 4)}}\\,\\Phi(${f(d2, 3)}) = ${f(call, 3)}, \\qquad \\text{Monte Carlo: } ${f(estimate, 3)} \\pm ${f(half, 3)}`;
  const description =
    `Opción de compra con S₀ = ${f(spot)}, K = ${f(strike)}, σ = ${f(volatility)}, r = ${f(rate, 3)} y T = ${f(maturity)} años. ` +
    `El precio de Black-Scholes es ${f(call, 3)}; el promedio de ${used} pagos descontados simulados es ${f(estimate, 3)} ± ${f(half, 3)}. ` +
    `La delta es ${f(delta, 3)} y el ${f(inMoney * 100, 1)} % de los precios finales simulados supera el precio de ejercicio.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Precio de la opción de compra', value: f(call, 3), color: DATA_COLORS.primary },
        {
          label: 'Monte Carlo (± 95 %)',
          value: `${f(estimate, 3)} ± ${f(half, 3)}`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Muestras usadas', value: String(used) },
        { label: 'd₁ y d₂', value: `${f(d1, 3)} y ${f(d2, 3)}` },
        { label: 'Delta Φ(d₁)', value: f(delta, 3) },
        {
          label: 'Probabilidad neutral al riesgo de ejercer Φ(d₂)',
          value: f(standardNormalCdf(d2), 3),
        },
        { label: 'Opción de venta por paridad', value: f(put, 3) },
      ]}
      legend={[
        { label: 'Precio con el vencimiento completo', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Precio con menos plazo', color: DATA_COLORS.tertiary, shape: 'line' },
        {
          label: 'Pago al vencimiento máx(S - K, 0)',
          color: DATA_COLORS.secondary,
          shape: 'dashed',
        },
        { label: 'Precios finales simulados', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Precio contra el precio actual del activo</p>
          <SeriesChart
            series={[
              { points: payoffCurve, color: DATA_COLORS.secondary, width: 1.4, dashed: true },
              ...curves.map((points, k) => ({
                points,
                color: k === 0 ? DATA_COLORS.primary : DATA_COLORS.tertiary,
                width: k === 0 ? 2.2 : 1.2,
              })),
              { points: [{ x: spot, y: call }], color: DATA_COLORS.highlight, dots: true },
            ]}
            xDomain={[lo, hi]}
            yDomain={[0, (hi - strike) * 1.05]}
            xLabel="precio del activo S"
            label={`Precio de la opción de compra contra el precio del activo para plazos de ${TERM_FRACTIONS.map((x) => f(maturity * x)).join(', ')} años.`}
            aspect={0.75}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Precio final bajo la medida neutral al riesgo</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(usedTerminals, bins)}
            domain={[histLo, histHi]}
            label={`Histograma de ${used} precios finales simulados; el ${f(inMoney * 100, 1)} % supera K = ${f(strike)}.`}
            axisLabel="precio final S_T"
            minTop={0}
            aspect={0.75}
          >
            {({ x, box }) => (
              <line
                x1={x(strike)}
                x2={x(strike)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.negative}
                strokeDasharray="4 3"
                strokeWidth={1.5}
              />
            )}
          </DensityHistogram>
        </div>
      </div>
    </VizFrame>
  );
}
