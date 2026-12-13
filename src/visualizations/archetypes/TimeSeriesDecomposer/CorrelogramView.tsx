import { useMemo } from 'react';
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
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { range, simpleProcess, toPoints, type SimpleProcess } from './scenarios.ts';

const BARS_PER_SECOND = 4;

const NAMES: Record<SimpleProcess, string> = {
  ruido: 'Ruido blanco',
  ar1: 'AR(1) con φ = 0.7',
  caminata: 'Caminata aleatoria',
  diferencia: 'Diferencia de la caminata',
  tendencia: 'Tendencia lineal más ruido',
  estacional: 'Estacional mensual',
};

/**
 * A series and its correlogram built bar by bar, with the white noise band.
 * Each kind of series leaves its own shape: slow decay for a trend or a random
 * walk, peaks at multiples of the period for a seasonal series.
 */
export function CorrelogramView({
  title,
  kind: kind0,
  lags: lags0,
  length,
  seed: seed0,
}: {
  title: string;
  kind: SimpleProcess;
  lags: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'serie',
      label: 'Serie',
      options: (Object.keys(NAMES) as SimpleProcess[]).map((v) => ({ value: v, label: NAMES[v] })),
      default: kind0,
    },
    {
      type: 'number',
      key: 'rezagos',
      label: 'Rezago máximo',
      min: 5,
      max: 40,
      step: 1,
      default: lags0,
      symbol: 'H',
    },
  ];
  const parameters = useParameters(definitions);
  const kind = String(parameters.values.serie) as SimpleProcess;
  const lags = Number(parameters.values.rezagos);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => simpleProcess(kind, length, seed.seed, 0.7),
    [kind, length, seed.seed],
  );
  const rho = useMemo(() => acf(series, lags).slice(1), [series, lags]);
  const band = whiteNoiseBand(length);
  const { index, playback } = useStepTimeline({
    count: lags,
    rate: BARS_PER_SECOND,
    resetKey: `${seed.seed}|${kind}|${lags}`,
  });
  const shown = rho.map((r, k) => (k < index ? r : Number.NaN));
  const outside = rho.slice(0, index).filter((r) => Math.abs(r) > band).length;
  const g = (v: number) => formatNumber(v, 3);
  const tex =
    index === 0
      ? `r_k = \\frac{\\hat{\\gamma}(k)}{\\hat{\\gamma}(0)},\\quad \\pm\\frac{1.96}{\\sqrt{${length}}} = \\pm ${g(band)}`
      : `r_{${index}} = ${g(rho[index - 1] ?? 0)}${Math.abs(rho[index - 1] ?? 0) > band ? '\\ \\text{(fuera de la banda)}' : '\\ \\text{(dentro de la banda)}'}`;
  const description =
    `${NAMES[kind]} de ${length} datos. ${index} de ${lags} autocorrelaciones; ${outside} fuera de la banda de ±${g(band)}. ` +
    `r1 = ${g(rho[0] ?? 0)}${lags >= 12 ? `, r12 = ${g(rho[11] ?? 0)}` : ''}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Barras dibujadas', value: `${index} de ${lags}` },
        { label: 'Banda ±1.96/√n', value: `±${g(band)}`, color: DATA_COLORS.secondary },
        {
          label: 'Autocorrelación en el rezago 1',
          value: index >= 1 ? g(rho[0] ?? 0) : 'sin calcular',
        },
        ...(lags >= 12
          ? [
              {
                label: 'Autocorrelación en el rezago 12',
                value: index >= 12 ? g(rho[11] ?? 0) : 'sin calcular',
              },
            ]
          : []),
        { label: 'Barras fuera de la banda', value: String(outside), color: DATA_COLORS.highlight },
      ]}
      legend={[
        { label: 'Autocorrelación muestral', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Banda de ruido blanco', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Última barra', color: DATA_COLORS.highlight, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones muestrales',
        columns: ['rezago', 'r_k', 'fuera de la banda'],
        rows: rho.map((r, k) => [k + 1, g(r), Math.abs(r) > band ? 'sí' : 'no']),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={`${NAMES[kind]} en el tiempo`}
        series={[{ points: toPoints(series), color: DATA_COLORS.primary, width: 1.1 }]}
        xDomain={[1, length]}
        yDomain={range(series)}
        xLabel={kind === 'estacional' ? 'mes t' : 'tiempo t'}
        yLabel="valor"
        aspect={0.3}
      />
      <Correlogram
        values={shown}
        band={band}
        label={description}
        highlight={index}
        marked={kind === 'estacional' ? [12, 24, 36] : []}
      />
    </VizFrame>
  );
}
