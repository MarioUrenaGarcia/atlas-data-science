import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import {
  acf,
  difference,
  integrate,
  ljungBox,
  pacfFromAcf,
  simulateArma,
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
import { bestCell, criteriaGrid } from './fitting.ts';

const LAGS = 20;
const MAX_ORDER = 2;
const STAGES = [
  'Preparación: la serie y su correlograma',
  'Diferenciación: la primera diferencia, su ACF y su PACF',
  'Estimación: candidatos ARMA(p, q) de la diferencia con su AICc',
  'Diagnóstico: residuos del modelo elegido',
];

/**
 * The Box-Jenkins cycle on a series of a known ARIMA(1,1,0): look at the
 * series, difference it, compare candidate models by AICc and check the
 * residuals of the chosen one with the Ljung-Box test.
 */
export function BoxJenkinsView({
  title,
  phi: phi0,
  length,
  seed: seed0,
}: {
  title: string;
  phi: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente AR de las diferencias',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de la serie',
      min: 60,
      max: 600,
      step: 20,
      default: length,
      symbol: 'n',
    },
  ];
  const parameters = useParameters(definitions);
  const phi = Number(parameters.values.phi);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const series = useMemo(() => {
    const w = simulateArma(
      { ar: [phi], ma: [], sigma: 1, constant: 0.2 },
      n - 1,
      new Random(seed.seed),
    );
    return integrate(w, [100]);
  }, [phi, n, seed.seed]);
  const diff = useMemo(() => difference(series), [series]);
  const grid = useMemo(() => criteriaGrid(diff, MAX_ORDER, MAX_ORDER), [diff]);
  const best = bestCell(grid, 'aicc');
  const residuals = best?.fit?.residuals ?? [];
  const lb = ljungBox(residuals, 10, (best?.p ?? 0) + (best?.q ?? 0));
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.5,
    resetKey: `${seed.seed}|${phi}|${n}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const rawAcf = acf(series, LAGS).slice(1);
  const dAcf = acf(diff, LAGS);
  const dPacf = pacfFromAcf(dAcf, LAGS);
  const resAcf = acf(residuals, LAGS).slice(1);
  const tex =
    [
      `r_1 = ${g(rawAcf[0] ?? 0)},\\ r_{10} = ${g(rawAcf[9] ?? 0)}`,
      `\\nabla y_t:\\ r_1 = ${g(dAcf[1] ?? 0)},\\ \\hat{\\phi}_{22} = ${g(dPacf[1] ?? 0)}`,
      best
        ? `\\text{ARIMA}(${best.p}, 1, ${best.q}):\\ \\text{AICc} = ${formatNumber(best.aicc, 1)}`
        : '',
      `Q = ${g(lb.statistic)},\\ \\chi^2_{${lb.df}},\\ \\text{valor p} = ${g(lb.pValue)}`,
    ][index] ?? '';
  const description =
    `Ciclo de Box-Jenkins sobre una serie ARIMA(1,1,0) con φ = ${formatNumber(phi, 2)} y ${n} datos. ` +
    (best ? `El menor AICc entre los candidatos es ARIMA(${best.p}, 1, ${best.q}); ` : '') +
    `la prueba de Ljung-Box de sus residuos da valor p ${formatProbability(lb.pValue)}.`;
  const band = whiteNoiseBand(n);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Etapa', value: STAGES[index] ?? '' },
        {
          label: 'Modelo elegido',
          value: index >= 2 && best ? `ARIMA(${best.p}, 1, ${best.q})` : 'al estimar',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Ljung-Box de los residuos',
          value: index >= 3 ? `valor p ${formatProbability(lb.pValue)}` : 'al diagnosticar',
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Primera diferencia', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'AICc de los candidatos ARIMA(p, 1, q)',
        columns: ['p', 'q', 'AICc'],
        rows: grid.flat().map((c) => [c.p, c.q, formatNumber(c.aicc, 1)]),
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.stage}>{STAGES[index]}</p>
      {index === 0 && (
        <div className={styles.pair}>
          <SeriesChart
            label="Serie"
            series={[
              {
                points: series.map((y, t) => ({ x: t + 1, y })),
                color: DATA_COLORS.primary,
                width: 1.2,
              },
            ]}
            xDomain={[1, n]}
            yDomain={[Math.min(...series) - 1, Math.max(...series) + 1]}
            xLabel="tiempo t"
            yLabel="valor"
            aspect={0.6}
          />
          <Correlogram values={rawAcf} band={band} label="Correlograma de la serie" aspect={0.6} />
        </div>
      )}
      {index === 1 && (
        <>
          <SeriesChart
            label="Primera diferencia"
            series={[
              {
                points: diff.map((y, t) => ({ x: t + 2, y })),
                color: DATA_COLORS.tertiary,
                width: 1.1,
              },
            ]}
            xDomain={[1, n]}
            yDomain={[Math.min(...diff) - 0.3, Math.max(...diff) + 0.3]}
            xLabel="tiempo t"
            yLabel="diferencia"
            aspect={0.24}
          />
          <div className={styles.pair}>
            <Correlogram
              values={dAcf.slice(1)}
              band={band}
              label="ACF de la diferencia"
              aspect={0.6}
            />
            <Correlogram
              values={dPacf}
              band={band}
              label="PACF de la diferencia"
              yLabel="autocorrelación parcial"
              aspect={0.6}
            />
          </div>
        </>
      )}
      {index === 2 && (
        <table className={styles.matrix}>
          <caption className={styles.caption}>AICc de ARIMA(p, 1, q): filas p, columnas q</caption>
          <thead>
            <tr>
              <th scope="col">p \ q</th>
              {Array.from({ length: MAX_ORDER + 1 }, (_, q) => (
                <th key={q} scope="col">
                  {q}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, p) => (
              <tr key={p}>
                <th scope="row">{p}</th>
                {row.map((cell) => (
                  <td
                    key={cell.q}
                    className={
                      best && best.p === cell.p && best.q === cell.q
                        ? styles.matrixActive
                        : undefined
                    }
                  >
                    {formatNumber(cell.aicc, 1)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {index === 3 && (
        <div className={styles.pair}>
          <SeriesChart
            label="Residuos"
            series={[
              {
                points: residuals.map((y, t) => ({ x: t + 1, y })),
                color: DATA_COLORS.neutral,
                width: 1,
              },
            ]}
            xDomain={[1, Math.max(2, residuals.length)]}
            yDomain={[Math.min(...residuals) - 0.3, Math.max(...residuals) + 0.3]}
            xLabel="tiempo t"
            yLabel="residuo"
            aspect={0.6}
          />
          <Correlogram
            values={resAcf}
            band={whiteNoiseBand(residuals.length)}
            label="Correlograma de los residuos"
            aspect={0.6}
            domain={[-0.5, 0.5]}
          />
        </div>
      )}
    </VizFrame>
  );
}
