import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { normalVar, simulateGarch } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './TimeSeriesDecomposer.module.css';
import { standardDeviation } from './volatilityScenarios.ts';

const DAYS = 750;
const WINDOW = 250;
const CHUNKS = 10;
const ALPHA = 0.1;
const BETA = 0.88;

/**
 * Value at risk in two parts. A calculator gives the normal VaR of a
 * position from its volatility, level and horizon (square-root rule). A
 * backtest over 500 days of GARCH returns compares the VaR with a constant
 * volatility (that of the previous 250 days) and the VaR with the GARCH
 * volatility, marking and counting the violations.
 */
export function ValueAtRiskView({
  title,
  position: position0,
  volatility: volatility0,
  level: level0,
  horizon: horizon0,
  seed: seed0,
}: {
  title: string;
  position: number;
  volatility: number;
  level: number;
  horizon: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'posicion',
      label: 'Valor de la posición',
      min: 1,
      max: 100,
      step: 1,
      default: position0,
      symbol: 'V',
      unit: 'millones',
    },
    {
      type: 'number',
      key: 'vol',
      label: 'Volatilidad diaria',
      min: 0.5,
      max: 5,
      step: 0.1,
      default: volatility0,
      symbol: 'σ',
      unit: '%',
      digits: 1,
    },
    {
      type: 'select',
      key: 'nivel',
      label: 'Nivel de confianza',
      options: [
        { value: '0.95', label: '95 %' },
        { value: '0.99', label: '99 %' },
      ],
      default: String(level0),
    },
    {
      type: 'number',
      key: 'horizonte',
      label: 'Horizonte',
      min: 1,
      max: 20,
      step: 1,
      default: horizon0,
      symbol: 'h',
      unit: 'días',
    },
  ];
  const parameters = useParameters(definitions);
  const position = Number(parameters.values.posicion);
  const vol = Number(parameters.values.vol) / 100;
  const level = Number(parameters.values.nivel);
  const horizon = Number(parameters.values.horizonte);
  const seed = useSeed(seed0);
  const backtest = useMemo(() => {
    const path = simulateGarch(
      { omega: 1 - ALPHA - BETA, alpha: [ALPHA], beta: [BETA] },
      DAYS,
      new Random(seed.seed),
    );
    const r = path.returns.map((v) => v * 1.2);
    const sigma = path.variance.map((v) => Math.sqrt(v) * 1.2);
    const days = Array.from({ length: DAYS - WINDOW }, (_, i) => i + WINDOW);
    const constant = days.map((t) =>
      normalVar(0, standardDeviation(r.slice(t - WINDOW, t)), level),
    );
    const garch = days.map((t) => normalVar(0, sigma[t] ?? 0, level));
    return { r: days.map((t) => r[t] ?? 0), constant, garch };
  }, [seed.seed, level]);
  const z = normal().quantile(level);
  const var1 = position * z * vol;
  const varH = var1 * Math.sqrt(horizon);
  const var95 = position * normal().quantile(0.95) * vol;
  const n = backtest.r.length;
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from({ length: CHUNKS + 1 }, (_, k) => `Días evaluados: ${(k * n) / CHUNKS}`),
    rate: 2,
    resetKey: `${seed.seed}|${level}`,
  });
  const upTo = (index * n) / CHUNKS;
  const violations = (limits: readonly number[]) =>
    backtest.r.slice(0, upTo).filter((v, t) => -v > (limits[t] ?? Infinity)).length;
  const vConst = violations(backtest.constant);
  const vGarch = violations(backtest.garch);
  const expected = upTo * (1 - level);
  const g = (v: number, d = 3) => formatNumber(v, d);
  const pct = formatNumber(level * 100, 0);
  const tex = `\\mathrm{VaR}_{${level}} = ${position} \\times ${g(z)} \\times ${g(vol, 3)} = ${g(var1)},\\quad \\times\\sqrt{${horizon}} = ${g(varH)}\\ \\text{millones}`;
  const description =
    `Posición de ${position} millones con volatilidad diaria ${formatNumber(vol * 100, 1)} %: VaR al ${pct} % a un día de ${g(var1)} millones y a ${horizon} días de ${g(varH)}. ` +
    `En ${upTo} días evaluados se esperan ${formatNumber(expected, 1)} violaciones; la volatilidad constante tuvo ${vConst} y la GARCH ${vGarch}.`;
  const lim =
    Math.max(...backtest.r.map((v) => Math.abs(v)), ...backtest.constant, ...backtest.garch) * 1.05;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `VaR al ${pct} % a un día`,
          value: `${g(var1)} millones`,
          color: DATA_COLORS.highlight,
        },
        { label: 'VaR al 95 % a un día', value: `${g(var95)} millones` },
        { label: `VaR a ${horizon} días (regla de la raíz)`, value: `${g(varH)} millones` },
        { label: 'Violaciones esperadas en la prueba', value: formatNumber(expected, 1) },
        {
          label: 'Violaciones con volatilidad constante',
          value: String(vConst),
          color: DATA_COLORS.negative,
        },
        { label: 'Violaciones con GARCH', value: String(vGarch), color: DATA_COLORS.secondary },
      ]}
      legend={[
        { label: 'Rendimiento diario', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'VaR con volatilidad constante', color: DATA_COLORS.negative, shape: 'dashed' },
        { label: 'VaR con GARCH', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Violación', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Prueba retrospectiva',
        columns: ['método', 'violaciones', 'esperadas'],
        rows: [
          ['volatilidad constante', vConst, formatNumber(expected, 1)],
          ['GARCH', vGarch, formatNumber(expected, 1)],
        ],
      }}
    >
      <FormulaLine tex={tex} />
      <p className={styles.panelTitle}>Prueba retrospectiva: pérdidas contra el VaR al {pct} %</p>
      <SeriesChart
        label="Rendimientos con las dos líneas de VaR"
        series={[
          {
            points: backtest.r.slice(0, upTo).map((v, t) => ({ x: t + 1, y: v })),
            color: DATA_COLORS.primary,
            width: 0.9,
          },
          {
            points: backtest.constant.slice(0, upTo).map((v, t) => ({ x: t + 1, y: -v })),
            color: DATA_COLORS.negative,
            width: 1.5,
            dashed: true,
          },
          {
            points: backtest.garch.slice(0, upTo).map((v, t) => ({ x: t + 1, y: -v })),
            color: DATA_COLORS.secondary,
            width: 1.5,
          },
        ]}
        xDomain={[1, n]}
        yDomain={[-lim, lim]}
        xLabel="día de la prueba"
        yLabel="rendimiento (%)"
        aspect={0.35}
      >
        {({ x, y }) => (
          <g>
            {backtest.r
              .slice(0, upTo)
              .map((v, t) =>
                -v > (backtest.garch[t] ?? Infinity) || -v > (backtest.constant[t] ?? Infinity) ? (
                  <circle key={t} cx={x(t + 1)} cy={y(v)} r={3.5} fill={DATA_COLORS.highlight} />
                ) : null,
              )}
          </g>
        )}
      </SeriesChart>
    </VizFrame>
  );
}
