import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  adfTest,
  defaultBandwidth,
  kpssTest,
  longRunVariance,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const ADF_LAGS = 1;
const CHUNKS = 20;

type Process = 'ruido' | 'ar1' | 'caminata';

const NAMES: Record<Process, string> = {
  ruido: 'Ruido blanco',
  ar1: 'AR(1)',
  caminata: 'Caminata aleatoria',
};

function simulate(kind: Process, phi: number, n: number, random: Random): number[] {
  let y = 0;
  return Array.from({ length: n }, () => {
    const e = random.normal(0, 1);
    if (kind === 'ruido') return e;
    y = (kind === 'caminata' ? 1 : phi) * y + e;
    return y;
  });
}

/**
 * KPSS test step by step: residuals around the mean, their partial sums S_t
 * accumulating in chunks and the statistic, next to the ADF result for the
 * same series and the table of the four possible combinations.
 */
export function KpssView({
  title,
  process: process0,
  phi: phi0,
  length,
  seed: seed0,
}: {
  title: string;
  process: Process;
  phi: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'proceso',
      label: 'Proceso',
      options: (Object.keys(NAMES) as Process[]).map((v) => ({ value: v, label: NAMES[v] })),
      default: process0,
    },
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente del AR(1)',
      min: -0.95,
      max: 0.99,
      step: 0.01,
      default: phi0,
      symbol: 'φ',
      digits: 2,
      shownWhen: { key: 'proceso', values: ['ar1'] },
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de la serie',
      min: 50,
      max: 500,
      step: 10,
      default: length,
      symbol: 'T',
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.proceso as Process;
  const phi = Number(parameters.values.phi);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => simulate(kind, phi, n, new Random(seed.seed)),
    [kind, phi, n, seed.seed],
  );
  const mean = series.reduce((a, b) => a + b, 0) / n;
  const residuals = series.map((v) => v - mean);
  const partial: number[] = [];
  residuals.reduce((acc, e) => {
    const next = acc + e;
    partial.push(next);
    return next;
  }, 0);
  const kpss = useMemo(() => kpssTest(series, 'c'), [series]);
  const adf = useMemo(() => adfTest(series, ADF_LAGS, 'c'), [series]);
  const lrv = longRunVariance(residuals, defaultBandwidth(n));
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 1,
    labels: [
      'Serie',
      'Residuos alrededor de la media',
      ...Array.from(
        { length: CHUNKS },
        (_, k) => `Sumas parciales hasta t = ${Math.round(((k + 1) * n) / CHUNKS)}`,
      ),
    ],
    rate: 2,
    resetKey: `${seed.seed}|${kind}|${phi}|${n}`,
  });
  const upTo = index >= 2 ? Math.round(((index - 1) * n) / CHUNKS) : 0;
  const sumSquares = partial.slice(0, upTo).reduce((a, s) => a + s * s, 0);
  const done = index >= CHUNKS + 1;
  const rejectKpss = kpss.statistic > kpss.criticalValues['5%'];
  const rejectAdf = adf.statistic < adf.criticalValues['5%'];
  const g = (v: number) => formatNumber(v, 3);
  const tex =
    index < 2
      ? '\\eta = \\frac{\\sum_{t=1}^{T} S_t^2}{T^2\\,\\hat{\\sigma}^2_{LR}},\\quad S_t = \\sum_{s=1}^{t} \\hat{e}_s'
      : `\\eta = \\frac{${g(sumSquares)}}{${n}^2 \\times ${g(lrv)}} = ${g(sumSquares / (n * n * lrv))}${done ? `\\ ${rejectKpss ? '>' : '<'}\\ ${kpss.criticalValues['5%']}` : ''}`;
  const description =
    `${NAMES[kind]} de ${n} datos. KPSS η = ${g(kpss.statistic)} (crítico al 5 %: ${kpss.criticalValues['5%']}); ` +
    `ADF τ = ${g(adf.statistic)} (crítico al 5 %: ${g(adf.criticalValues['5%'])}).`;
  const verdict = rejectKpss
    ? rejectAdf
      ? 'Resultados contradictorios: revisar cambios estructurales o el número de rezagos'
      : 'Ambas apuntan a raíz unitaria: diferenciar'
    : rejectAdf
      ? 'Ambas apuntan a estacionariedad'
      : 'Los datos no permiten decidir';
  const cells: [boolean, boolean, string][] = [
    [false, true, 'Ambas apuntan a estacionariedad'],
    [false, false, 'Los datos no permiten decidir'],
    [true, false, 'Ambas apuntan a raíz unitaria: diferenciar'],
    [true, true, 'Contradictorias'],
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Estadístico KPSS η',
          value: done ? g(kpss.statistic) : 'al terminar',
          color: DATA_COLORS.secondary,
        },
        { label: 'Crítico KPSS al 5 %', value: String(kpss.criticalValues['5%']) },
        { label: 'Estadístico ADF τ', value: g(adf.statistic), color: DATA_COLORS.tertiary },
        { label: 'Crítico ADF al 5 %', value: g(adf.criticalValues['5%']) },
        {
          label: 'Conclusión conjunta',
          value: done ? verdict : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Media', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Sumas parciales S_t', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie y su media"
        series={[
          {
            points: series.map((y, t) => ({ x: t + 1, y })),
            color: DATA_COLORS.primary,
            width: 1.1,
          },
        ]}
        xDomain={[1, n]}
        yDomain={[Math.min(...series) - 0.5, Math.max(...series) + 0.5]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.28}
      >
        {({ x, y }) => (
          <line
            x1={x(1)}
            x2={x(n)}
            y1={y(mean)}
            y2={y(mean)}
            stroke={DATA_COLORS.muted}
            strokeDasharray="5 4"
            strokeWidth={index >= 1 ? 2 : 1}
          />
        )}
      </SeriesChart>
      <p className={styles.panelTitle}>Sumas parciales de los residuos</p>
      <SeriesChart
        label={description}
        series={[
          {
            points: partial.slice(0, upTo).map((s, t) => ({ x: t + 1, y: s })),
            color: DATA_COLORS.secondary,
            width: 1.8,
          },
        ]}
        xDomain={[1, n]}
        yDomain={[Math.min(0, ...partial) - 1, Math.max(0, ...partial) + 1]}
        xLabel="tiempo t"
        yLabel="S_t"
        aspect={0.28}
      >
        {({ x, y }) => <line x1={x(1)} x2={x(n)} y1={y(0)} y2={y(0)} stroke={DATA_COLORS.muted} />}
      </SeriesChart>
      <table className={styles.matrix}>
        <caption className={styles.caption}>Decisiones posibles con ADF y KPSS al 5 %</caption>
        <thead>
          <tr>
            <th scope="col">KPSS</th>
            <th scope="col">ADF rechaza raíz unitaria</th>
            <th scope="col">ADF no rechaza</th>
          </tr>
        </thead>
        <tbody>
          {[false, true].map((k) => (
            <tr key={String(k)}>
              <th scope="row">{k ? 'rechaza estacionariedad' : 'no rechaza'}</th>
              {[true, false].map((a) => {
                const cell = cells.find((c) => c[0] === k && c[1] === a);
                const active = done && rejectKpss === k && rejectAdf === a;
                return (
                  <td key={String(a)} className={active ? styles.matrixActive : undefined}>
                    {cell?.[2]}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </VizFrame>
  );
}
