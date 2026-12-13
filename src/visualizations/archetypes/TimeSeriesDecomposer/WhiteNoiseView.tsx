import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { acf, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { mean, sd, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const MAX_LAG = 20;
const MIN_FOR_ACF = 25;
const POINTS_PER_SECOND = 20;
const DICE_VARIANCE = 35 / 6;

function normalPdf(x: number, s: number): number {
  return Math.exp(-(x * x) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
}

/** Probability that the sum of two dice minus seven equals k. */
function dicePmf(k: number): number {
  return Math.abs(k) <= 5 ? (6 - Math.abs(k)) / 36 : 0;
}

/**
 * White noise generated value by value, with its histogram and its
 * correlogram growing at the same time: no pattern in time, a stable spread
 * and sample autocorrelations inside the band.
 */
export function WhiteNoiseView({
  title,
  spread,
  length,
  dice,
  seed: seed0,
}: {
  title: string;
  spread: number;
  length: number;
  dice: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'distribucion',
      label: 'Origen del ruido',
      options: [
        { value: 'normal', label: 'Normal' },
        { value: 'dados', label: 'Suma de dos dados menos 7' },
      ],
      default: dice ? 'dados' : 'normal',
    },
    {
      type: 'number',
      key: 'sigma',
      label: 'Desviación estándar',
      min: 0.2,
      max: 5,
      step: 0.1,
      default: spread,
      symbol: 'σ',
      digits: 1,
      shownWhen: { key: 'distribucion', values: ['normal'] },
    },
    {
      type: 'number',
      key: 'n',
      label: 'Número de valores',
      min: 20,
      max: 500,
      step: 10,
      default: length,
      symbol: 'n',
    },
  ];
  const parameters = useParameters(definitions);
  const isDice = parameters.values.distribucion === 'dados';
  const sigma = isDice ? Math.sqrt(DICE_VARIANCE) : Number(parameters.values.sigma);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const values = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () =>
      isDice ? random.int(1, 6) + random.int(1, 6) - 7 : random.normal(0, sigma),
    );
  }, [n, sigma, isDice, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: n,
    rate: POINTS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${sigma}|${isDice}`,
  });
  const shown = values.slice(0, index);
  const lags = Math.min(MAX_LAG, Math.max(1, Math.floor(n / 4)));
  const rho = shown.length >= MIN_FOR_ACF ? acf(shown, lags).slice(1) : [];
  const band = shown.length >= MIN_FOR_ACF ? whiteNoiseBand(shown.length) : undefined;
  const outside = band === undefined ? 0 : rho.filter((r) => Math.abs(r) > band).length;
  const limit = isDice ? 5.5 : 4 * sigma;
  const width = isDice ? 1 : sigma / 2;
  const start = isDice ? -5.5 : -4 * sigma;
  const bins = Math.round((2 * limit) / width);
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of shown) {
    const b = Math.floor((v - start) / width);
    if (b >= 0 && b < bins) counts[b] = (counts[b] ?? 0) + 1;
  }
  const densities = counts.map((c) => (shown.length ? c / (shown.length * width) : 0));
  const outline = isDice ? Array.from({ length: bins }, (_, b) => dicePmf(b - 5)) : null;
  const g = (v: number) => formatNumber(v, 3);
  const current = shown[shown.length - 1];
  const tex =
    current === undefined
      ? '\\varepsilon_t \\sim \\mathrm{RB}(0, \\sigma^2)'
      : `\\varepsilon_{${index}} = ${g(current)},\\quad \\bar{\\varepsilon} = ${g(mean(shown))},\\quad s = ${shown.length > 1 ? g(sd(shown)) : '\\cdot'}`;
  const description =
    `${index} de ${n} valores de ruido blanco ${isDice ? 'de dados' : 'normal'}. Media ${shown.length ? g(mean(shown)) : 'sin datos'}; ` +
    (band === undefined
      ? 'el correlograma aparece a partir de 25 valores.'
      : `${outside} de ${rho.length} autocorrelaciones fuera de la banda de ${g(band)}.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Valores generados', value: `${index} de ${n}` },
        { label: 'Media', value: shown.length ? g(mean(shown)) : 'sin datos' },
        {
          label: `Desviación estándar (teórica ${g(sigma)})`,
          value: shown.length > 1 ? g(sd(shown)) : 'sin datos',
        },
        {
          label: 'Autocorrelación en el rezago 1',
          value: rho.length ? g(rho[0] ?? 0) : 'sin datos',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Barras fuera de la banda',
          value: band === undefined ? 'sin datos' : `${outside} de ${rho.length}`,
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Ruido generado', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
        {
          label: isDice ? 'Probabilidad exacta' : 'Densidad normal',
          color: DATA_COLORS.tertiary,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones muestrales por rezago',
        columns: ['rezago', 'autocorrelación'],
        rows: rho.map((r, k) => [k + 1, g(r)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[{ points: toPoints(shown), color: DATA_COLORS.primary, width: 1.2 }]}
        xDomain={[1, n]}
        yDomain={[-limit, limit]}
        xLabel="tiempo t"
        yLabel="valor del ruido"
        aspect={0.32}
      >
        {({ x, y }) => (
          <>
            <line x1={x(1)} x2={x(n)} y1={y(0)} y2={y(0)} stroke={DATA_COLORS.muted} />
            {current !== undefined && (
              <circle cx={x(index)} cy={y(current)} r={4} fill={DATA_COLORS.highlight} />
            )}
          </>
        )}
      </SeriesChart>
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Histograma de los valores</p>
          <DensityHistogram
            start={start}
            width={width}
            densities={densities}
            outline={outline}
            curves={isDice ? [] : [{ f: (x) => normalPdf(x, sigma), color: DATA_COLORS.tertiary }]}
            domain={[-limit, limit]}
            label="Histograma del ruido generado"
            axisLabel="valor del ruido"
            minTop={isDice ? 0.2 : 0.45 / sigma}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Correlograma</p>
          <Correlogram
            values={rho.length ? rho : Array.from({ length: lags }, () => Number.NaN)}
            band={band}
            label="Correlograma del ruido generado"
            aspect={0.6}
          />
        </div>
      </div>
      <p className={styles.caption}>
        Densidad: proporción de valores por unidad del eje; la franja del correlograma es la banda
        dentro de la que cae cerca del 95 % de las autocorrelaciones de un ruido blanco.
      </p>
    </VizFrame>
  );
}
