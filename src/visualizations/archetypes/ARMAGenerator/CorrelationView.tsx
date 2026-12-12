import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  acf,
  isCausal,
  pacfFromAcf,
  simulateArma,
  theoreticalAcf,
  theoreticalPacf,
  whiteNoiseBand,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const BARS_PER_SECOND = 2.5;

function modelTex(phi1: number, phi2: number, theta: number, g: (v: number) => string): string {
  const terms: string[] = [];
  if (phi1 !== 0) terms.push(`${g(phi1)}\\,y_{t-1}`);
  if (phi2 !== 0) terms.push(`${phi2 < 0 ? '-' : '+'} ${g(Math.abs(phi2))}\\,y_{t-2}`);
  const ar = terms.join(' ').replace(/^\+ /, '');
  const ma =
    theta !== 0 ? ` ${theta < 0 ? '-' : '+'} ${g(Math.abs(theta))}\\,\\varepsilon_{t-1}` : '';
  return `y_t = ${ar ? `${ar} + ` : ''}\\varepsilon_t${ma}`;
}

/**
 * Sample and theoretical autocorrelations of an ARMA series. In the ACF mode
 * the bars appear lag by lag; in the PACF mode the partial autocorrelations
 * are computed with the Durbin-Levinson recursion and the header shows the
 * step with its numbers.
 */
export function CorrelationView({
  title,
  partial,
  ar,
  ma,
  length,
  lags,
  data,
  seed: seed0,
}: {
  title: string;
  partial: boolean;
  ar: readonly number[];
  ma: readonly number[];
  length: number;
  lags: number;
  data?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = data
    ? []
    : [
        {
          type: 'number',
          key: 'phi1',
          label: 'Coeficiente AR de rezago 1',
          min: -1.9,
          max: 1.9,
          step: 0.05,
          default: ar[0] ?? 0,
          symbol: 'φ₁',
          digits: 2,
        },
        {
          type: 'number',
          key: 'phi2',
          label: 'Coeficiente AR de rezago 2',
          min: -0.95,
          max: 0.95,
          step: 0.05,
          default: ar[1] ?? 0,
          symbol: 'φ₂',
          digits: 2,
        },
        {
          type: 'number',
          key: 'theta',
          label: 'Coeficiente MA de rezago 1',
          min: -0.95,
          max: 0.95,
          step: 0.05,
          default: ma[0] ?? 0,
          symbol: 'θ₁',
          digits: 2,
        },
        {
          type: 'number',
          key: 'n',
          label: 'Longitud de la serie',
          min: 30,
          max: 1000,
          step: 10,
          default: length,
          symbol: 'n',
        },
      ];
  const parameters = useParameters(definitions);
  const phi1 = data ? 0 : Number(parameters.values.phi1);
  const phi2 = data ? 0 : Number(parameters.values.phi2);
  const theta = data ? 0 : Number(parameters.values.theta);
  const n = data ? data.length : Number(parameters.values.n);
  const maxLag = data ? Math.min(lags, data.length - 1) : lags;
  const arCoefficients = [phi1, phi2];
  const causal = isCausal(arCoefficients);
  const seed = useSeed(seed0);
  const series = useMemo(() => {
    if (data) return [...data];
    if (!causal) return [];
    return simulateArma({ ar: [phi1, phi2], ma: [theta], sigma: 1 }, n, new Random(seed.seed));
  }, [data, causal, phi1, phi2, theta, n, seed.seed]);
  const sampleAcf = useMemo(
    () => (series.length > maxLag ? acf(series, maxLag) : []),
    [series, maxLag],
  );
  const samplePacf = useMemo(
    () => (sampleAcf.length ? pacfFromAcf(sampleAcf, maxLag) : []),
    [sampleAcf, maxLag],
  );
  const theoryAcf = useMemo(
    () => (data || !causal ? [] : theoreticalAcf([phi1, phi2], [theta], maxLag).slice(1)),
    [data, causal, phi1, phi2, theta, maxLag],
  );
  const theoryPacf = useMemo(
    () => (data || !causal ? [] : theoreticalPacf([phi1, phi2], [theta], maxLag)),
    [data, causal, phi1, phi2, theta, maxLag],
  );
  const { index, playback } = useStepTimeline({
    count: maxLag,
    rate: BARS_PER_SECOND,
    resetKey: `${seed.seed}|${phi1}|${phi2}|${theta}|${n}|${partial}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const band = whiteNoiseBand(n);
  const r = sampleAcf.slice(1);
  const shownAcf = partial ? r : r.map((v, k) => (k < index ? v : Number.NaN));
  const shownPacf = samplePacf.map((v, k) => (k < index ? v : Number.NaN));
  // Durbin-Levinson for the header: phi_kk = (r_k - sum phi_{k-1,j} r_{k-j}) / (1 - sum phi_{k-1,j} r_j).
  let tex = data
    ? `r_k = \\hat{\\gamma}(k) / \\hat{\\gamma}(0)`
    : modelTex(phi1, phi2, theta, (v) => formatNumber(v, 2));
  if (index > 0 && !partial) {
    const k = index;
    tex = `r_{${k}} = ${g(r[k - 1] ?? 0)}${theoryAcf.length ? `,\\quad \\rho(${k}) = ${g(theoryAcf[k - 1] ?? 0)}` : ''}`;
  } else if (index > 0 && partial) {
    const k = index;
    if (k === 1) tex = `\\phi_{11} = r_1 = ${g(r[0] ?? 0)}`;
    else if (k === 2) {
      tex = `\\phi_{22} = \\frac{r_2 - \\phi_{11} r_1}{1 - \\phi_{11} r_1} = \\frac{${g(r[1] ?? 0)} - (${g(samplePacf[0] ?? 0)})(${g(r[0] ?? 0)})}{1 - (${g(samplePacf[0] ?? 0)})(${g(r[0] ?? 0)})} = ${g(samplePacf[1] ?? 0)}`;
    } else
      tex = `\\phi_{${k}${k}} = \\frac{r_${k} - \\sum_{j=1}^{${k - 1}} \\phi_{${k - 1},j}\\, r_{${k}-j}}{1 - \\sum_{j=1}^{${k - 1}} \\phi_{${k - 1},j}\\, r_j} = ${g(samplePacf[k - 1] ?? 0)}`;
  }
  const outsideAcf = r.filter((v) => Math.abs(v) > band).length;
  const outsidePacf = samplePacf.filter((v) => Math.abs(v) > band).length;
  const description = !causal
    ? 'Con estos coeficientes el AR no es estacionario: no tiene función de autocorrelación teórica.'
    : `${partial ? 'ACF y PACF' : 'ACF'} de ${data ? 'la serie dada' : 'una serie simulada'} con n = ${n}. ` +
      `r1 = ${g(r[0] ?? 0)}${partial ? `, PACF de rezago 2 = ${g(samplePacf[1] ?? 0)}` : ''}; ` +
      `${outsideAcf} autocorrelaciones fuera de la banda de ±${g(band)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={definitions.length ? parameters : undefined}
      readouts={[
        {
          label: partial ? 'Autocorrelaciones parciales calculadas' : 'Barras dibujadas',
          value: `${index} de ${maxLag}`,
        },
        {
          label: 'Autocorrelación muestral en el rezago 1',
          value: r.length ? g(r[0] ?? 0) : 'sin datos',
          color: DATA_COLORS.primary,
        },
        ...(theoryAcf.length
          ? [
              {
                label: 'Autocorrelación teórica en el rezago 1',
                value: g(theoryAcf[0] ?? 0),
                color: DATA_COLORS.tertiary,
              },
            ]
          : []),
        ...(partial
          ? [
              {
                label: 'PACF muestral en el rezago 2',
                value: g(samplePacf[1] ?? 0),
                color: DATA_COLORS.secondary,
              },
            ]
          : []),
        { label: 'Banda ±1.96/√n', value: `±${g(band)}` },
        {
          label: partial ? 'Rezagos de la PACF fuera de la banda' : 'Rezagos fuera de la banda',
          value: String(partial ? outsidePacf : outsideAcf),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Muestral', color: DATA_COLORS.primary, shape: 'square' },
        ...(theoryAcf.length
          ? [{ label: 'Teórica', color: DATA_COLORS.tertiary, shape: 'circle' as const }]
          : []),
        { label: 'Banda de ruido blanco', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones por rezago',
        columns: [
          'rezago',
          'ACF muestral',
          ...(theoryAcf.length ? ['ACF teórica'] : []),
          ...(partial ? ['PACF muestral', ...(theoryPacf.length ? ['PACF teórica'] : [])] : []),
        ],
        rows: r.map((v, k) => [
          k + 1,
          g(v),
          ...(theoryAcf.length ? [g(theoryAcf[k] ?? 0)] : []),
          ...(partial
            ? [g(samplePacf[k] ?? 0), ...(theoryPacf.length ? [g(theoryPacf[k] ?? 0)] : [])]
            : []),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      {!causal ? (
        <p className={styles.stage}>{description}</p>
      ) : (
        <>
          <SeriesChart
            label="Serie generada"
            series={[
              {
                points: series.map((y, t) => ({ x: t + 1, y })),
                color: DATA_COLORS.primary,
                width: 1.1,
                dots: Boolean(data),
              },
            ]}
            xDomain={[1, n]}
            yDomain={[Math.min(...series) - 0.5, Math.max(...series) + 0.5]}
            xLabel="tiempo t"
            yLabel="valor"
            aspect={0.28}
          />
          <div className={partial ? styles.pair : undefined}>
            <div>
              <p className={styles.panelTitle}>Función de autocorrelación (ACF)</p>
              <Correlogram
                values={shownAcf}
                theory={theoryAcf}
                band={band}
                label={`ACF: ${description}`}
                highlight={partial ? undefined : index}
                aspect={partial ? 0.6 : 0.42}
              />
            </div>
            {partial && (
              <div>
                <p className={styles.panelTitle}>Función de autocorrelación parcial (PACF)</p>
                <Correlogram
                  values={shownPacf}
                  theory={theoryPacf}
                  band={band}
                  label="PACF muestral y teórica"
                  yLabel="autocorrelación parcial"
                  highlight={index}
                  aspect={0.6}
                />
              </div>
            )}
          </div>
        </>
      )}
    </VizFrame>
  );
}
