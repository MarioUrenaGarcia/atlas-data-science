import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { excessKurtosis } from '../../../lib/stats/index.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  filterStochasticVolatility,
  simulateStochasticVolatility,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './TimeSeriesDecomposer.module.css';

const DAYS = 400;
const CHUNKS = 10;
const PARTICLES = 300;

/**
 * Stochastic volatility: a hidden AR(1) log-variance h_t and the returns it
 * generates. A particle filter estimates the volatility exp(h_t / 2) from
 * the returns alone, with its 90 % band, next to the true volatility.
 */
export function StochasticVolatilityView({
  title,
  phi: phi0,
  sigmaEta: sigmaEta0,
  seed: seed0,
}: {
  title: string;
  phi: number;
  sigmaEta: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi',
      label: 'Persistencia de la log-varianza',
      min: 0,
      max: 0.99,
      step: 0.01,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'eta',
      label: 'Desviación del choque de volatilidad',
      min: 0,
      max: 0.6,
      step: 0.02,
      default: sigmaEta0,
      symbol: 'σ_η',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const phi = Number(parameters.values.phi);
  const eta = Number(parameters.values.eta);
  const seed = useSeed(seed0);
  const { path, filtered } = useMemo(() => {
    const spec = { mu: 0, phi, sigmaEta: eta };
    const p = simulateStochasticVolatility(spec, DAYS, new Random(seed.seed));
    return {
      path: p,
      filtered: filterStochasticVolatility(p.returns, spec, PARTICLES, new Random(seed.seed + 1)),
    };
  }, [phi, eta, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from({ length: CHUNKS + 1 }, (_, k) => `Días hasta ${(k * DAYS) / CHUNKS}`),
    rate: 2,
    resetKey: `${seed.seed}|${phi}|${eta}`,
  });
  const upTo = (index * DAYS) / CHUNKS;
  const g = (v: number, d = 3) => formatNumber(v, d);
  const varH = phi < 1 ? (eta * eta) / (1 - phi * phi) : Number.NaN;
  const truth = path.variance.map((v) => Math.sqrt(v));
  const kurtTheory = 3 * Math.exp(varH);
  const kurtSample = excessKurtosis(path.returns) + 3;
  const inside =
    truth.filter((v, t) => v >= (filtered.lower[t] ?? 0) && v <= (filtered.upper[t] ?? 0)).length /
    DAYS;
  const tex = `\\operatorname{Var}(h_t) = \\frac{${g(eta, 2)}^2}{1 - ${g(phi, 2)}^2} = ${g(varH)},\\quad \\mathbb{E}[r_t^2] = e^{${g(varH / 2)}} = ${g(Math.exp(varH / 2))},\\quad \\kappa = 3e^{${g(varH)}} = ${g(kurtTheory, 2)}`;
  const description =
    `Volatilidad estocástica con φ = ${g(phi, 2)} y σ_η = ${g(eta, 2)}: varianza de h igual a ${g(varH)}, varianza de los rendimientos ${g(Math.exp(varH / 2))} y curtosis teórica ${g(kurtTheory, 2)} (muestral ${g(kurtSample, 2)}). ` +
    `La volatilidad verdadera cae dentro de la banda del filtro en ${formatNumber(inside * 100, 0)} % de los días.`;
  const lim = Math.max(1, ...path.returns.map((v) => Math.abs(v))) * 1.05;
  const vmax = Math.max(1, ...truth, ...filtered.upper) * 1.05;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Varianza de hₜ', value: g(varH) },
        { label: 'Varianza de los rendimientos', value: g(Math.exp(varH / 2)) },
        { label: 'Curtosis teórica', value: g(kurtTheory, 2), color: DATA_COLORS.secondary },
        { label: `Curtosis muestral (${DAYS} días)`, value: g(kurtSample, 2) },
        {
          label: 'Días con la verdad dentro de la banda',
          value: `${formatNumber(inside * 100, 0)} %`,
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Rendimientos', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Volatilidad verdadera', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Estimación filtrada', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Banda del 90 %', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Volatilidad verdadera y filtrada',
        columns: ['día', 'verdadera', 'filtrada', 'banda inferior', 'banda superior'],
        rows: truth
          .slice(0, 20)
          .map((v, t) => [
            t + 1,
            g(v),
            g(filtered.mean[t] ?? 0),
            g(filtered.lower[t] ?? 0),
            g(filtered.upper[t] ?? 0),
          ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Rendimientos"
        series={[
          {
            points: path.returns.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 0.9,
          },
        ]}
        xDomain={[1, DAYS]}
        yDomain={[-lim, lim]}
        xLabel="día t"
        yLabel="rendimiento"
        aspect={0.26}
        minHeight={150}
      />
      <p className={styles.panelTitle}>
        Volatilidad oculta y su estimación a partir de los rendimientos
      </p>
      <SeriesChart
        label="Volatilidad verdadera y filtrada"
        series={[
          {
            points: filtered.lower.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1,
            dashed: true,
          },
          {
            points: filtered.upper.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1,
            dashed: true,
          },
          {
            points: truth.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.text,
            width: 1.6,
          },
          {
            points: filtered.mean.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.highlight,
            width: 1.8,
          },
        ]}
        xDomain={[1, DAYS]}
        yDomain={[0, vmax]}
        xLabel="día t"
        yLabel="volatilidad σₜ"
        aspect={0.3}
      />
    </VizFrame>
  );
}
