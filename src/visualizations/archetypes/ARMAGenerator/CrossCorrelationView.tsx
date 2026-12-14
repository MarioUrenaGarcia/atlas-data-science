import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { acf, crossCorrelation, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';
import { CrossBars, type Lagged } from './CrossBars.tsx';

const MAX_LAG = 10;
const STAGES = [
  'Entrada y salida',
  'Correlación cruzada sin preblanquear',
  'Correlación cruzada con preblanqueo',
];

/**
 * An input series and an output that follows it with a delay (or an
 * independent output). The sample cross-correlation is shown before and
 * after prewhitening both series with the AR(1) filter fitted to the input.
 */
export function CrossCorrelationView({
  title,
  delay: delay0,
  phi: phi0,
  independent: independent0,
  length,
  seed: seed0,
}: {
  title: string;
  delay: number;
  phi: number;
  independent: boolean;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'retraso',
      label: 'Retraso de la salida',
      min: 0,
      max: 6,
      step: 1,
      default: delay0,
      symbol: 'd',
    },
    {
      type: 'number',
      key: 'phi',
      label: 'Autocorrelación de la entrada',
      min: 0,
      max: 0.95,
      step: 0.05,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'toggle',
      key: 'independiente',
      label: 'Salida independiente de la entrada',
      default: independent0,
    },
  ];
  const parameters = useParameters(definitions);
  const d = Number(parameters.values.retraso);
  const phi = Number(parameters.values.phi);
  const independent = Boolean(parameters.values.independiente);
  const seed = useSeed(seed0);
  const { x, y } = useMemo(() => {
    const random = new Random(seed.seed);
    const ar = (coef: number) => {
      let v = 0;
      return Array.from({ length: length + 100 }, () => (v = coef * v + random.normal(0, 1))).slice(
        100,
      );
    };
    const input = ar(phi);
    const output = independent
      ? ar(phi)
      : input.map((_, t) => 2 * (input[t - d] ?? 0) + random.normal(0, 1));
    return { x: input, y: output };
  }, [seed.seed, phi, d, independent, length]);
  const raw = crossCorrelation(x, y, MAX_LAG);
  const phiHat = acf(x, 1)[1] ?? 0;
  const filter = (s: readonly number[]) => s.slice(1).map((v, t) => v - phiHat * (s[t] ?? 0));
  const white = crossCorrelation(filter(x), filter(y), MAX_LAG);
  const band = whiteNoiseBand(length);
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${seed.seed}|${d}|${phi}|${independent}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const peak = (vals: Lagged) =>
    vals.reduce(
      (best, v) => (Math.abs(v.value) > Math.abs(best.value) ? v : best),
      vals[0] ?? { lag: 0, value: 0 },
    );
  const outside = (vals: Lagged) => vals.filter((v) => Math.abs(v.value) > band).length;
  const pr = peak(raw);
  const pw = peak(white);
  const tex =
    index === 0
      ? independent
        ? 'x_t,\\ y_t\\ \\text{independientes}'
        : `y_t = 2\\,x_{t-${d}} + \\varepsilon_t,\\quad x_t = ${formatNumber(phi, 2)}\\,x_{t-1} + u_t`
      : index === 1
        ? `r_{xy}(${pr.lag}) = ${g(pr.value)},\\quad \\pm 1.96/\\sqrt{${length}} = \\pm ${g(band)}`
        : `\\tilde{x}_t = x_t - ${g(phiHat)}\\,x_{t-1}:\\quad r_{\\tilde{x}\\tilde{y}}(${pw.lag}) = ${g(pw.value)}`;
  const description =
    `${independent ? 'Salida independiente' : `Salida que sigue a la entrada con retraso ${d}`}, entrada con autocorrelación ${formatNumber(phi, 2)}. ` +
    `Sin preblanquear: pico ${g(pr.value)} en h = ${pr.lag} y ${outside(raw)} de 21 barras fuera de la banda. ` +
    `Con preblanqueo: pico ${g(pw.value)} en h = ${pw.lag} y ${outside(white)} barras fuera.`;
  const lo = Math.min(...x.slice(0, 120), ...y.slice(0, 120));
  const hi = Math.max(...x.slice(0, 120), ...y.slice(0, 120));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Pico sin preblanquear',
          value: index >= 1 ? `${g(pr.value)} en h = ${pr.lag}` : 'en el paso 2',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Barras fuera de la banda sin preblanquear',
          value: index >= 1 ? `${outside(raw)} de 21` : 'en el paso 2',
        },
        {
          label: 'Pico con preblanqueo',
          value: index >= 2 ? `${g(pw.value)} en h = ${pw.lag}` : 'al terminar',
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Barras fuera de la banda con preblanqueo',
          value: index >= 2 ? `${outside(white)} de 21` : 'al terminar',
        },
      ]}
      legend={[
        { label: 'Entrada x', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Salida y', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Correlaciones cruzadas Corr(x_{t+h}, y_t)',
        columns: ['h', 'sin preblanquear', 'con preblanqueo'],
        rows: raw.map((v, i) => [v.lag, g(v.value), g(white[i]?.value ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Entrada y salida, primeros 120 datos"
        series={[
          {
            points: x.slice(0, 120).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 1.1,
          },
          {
            points: y.slice(0, 120).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.secondary,
            width: 1.1,
          },
        ]}
        xDomain={[1, 120]}
        yDomain={[lo - 0.3, hi + 0.3]}
        xLabel="tiempo t (primeros 120 datos)"
        yLabel="valor"
        aspect={0.26}
        minHeight={150}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Sin preblanquear</p>
          <CrossBars
            values={index >= 1 ? raw : []}
            band={band}
            label="Correlación cruzada sin preblanquear"
            color={DATA_COLORS.primary}
            maxLag={MAX_LAG}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Con preblanqueo</p>
          <CrossBars
            values={index >= 2 ? white : []}
            band={band}
            label="Correlación cruzada con preblanqueo"
            color={DATA_COLORS.tertiary}
            maxLag={MAX_LAG}
          />
        </div>
      </div>
    </VizFrame>
  );
}
