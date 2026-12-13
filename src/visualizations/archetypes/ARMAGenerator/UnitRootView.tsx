import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber, formatPercent } from '../../../lib/format/number.ts';
import {
  adfTest,
  dickeyFullerCriticalValues,
  phillipsPerronTest,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import styles from './ARMAGenerator.module.css';

const SIMULATIONS = 400;
const PER_STEP = 20;
const LOW = -6;
const HIGH = 3;
const BIN = 0.25;
const NORMAL_CRITICAL = -1.645;

/** AR(1) with MA(1) errors: y_t = phi y_{t-1} + e_t + theta e_{t-1}, starting at zero. */
function simulate(phi: number, theta: number, n: number, random: Random): number[] {
  let y = 0;
  let previous = 0;
  return Array.from({ length: n }, () => {
    const e = random.normal(0, 1);
    y = phi * y + e + theta * previous;
    previous = e;
    return y;
  });
}

function histogram(values: readonly number[]): number[] {
  const bins = Math.round((HIGH - LOW) / BIN);
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of values) {
    const b = Math.floor((v - LOW) / BIN);
    if (b >= 0 && b < bins) counts[b] = (counts[b] ?? 0) + 1;
  }
  return counts.map((c) => (values.length ? c / (values.length * BIN) : 0));
}

/**
 * Sampling distribution of a unit-root statistic, built twenty simulated
 * series at a time. Under a unit root it sits to the left of the normal
 * curve, so the normal critical value rejects too often and the Dickey-Fuller
 * one keeps the size near 5 %.
 */
export function UnitRootView({
  title,
  test: test0,
  phi: phi0,
  theta: theta0,
  length,
  seed: seed0,
}: {
  title: string;
  test: 'adf' | 'phillips-perron';
  phi: number;
  theta: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'prueba',
      label: 'Prueba',
      options: [
        { value: 'adf', label: 'Dickey-Fuller (sin rezagos)' },
        { value: 'phillips-perron', label: 'Phillips-Perron' },
      ],
      default: test0,
    },
    {
      type: 'number',
      key: 'phi',
      label: 'Coeficiente del AR(1)',
      min: 0.5,
      max: 1,
      step: 0.01,
      default: phi0,
      symbol: 'φ',
      digits: 2,
    },
    {
      type: 'number',
      key: 'theta',
      label: 'Coeficiente MA de los errores',
      min: -0.9,
      max: 0.9,
      step: 0.1,
      default: theta0,
      symbol: 'θ',
      digits: 1,
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de cada serie',
      min: 50,
      max: 500,
      step: 10,
      default: length,
      symbol: 'T',
    },
  ];
  const parameters = useParameters(definitions);
  const test = parameters.values.prueba as 'adf' | 'phillips-perron';
  const phi = Number(parameters.values.phi);
  const theta = Number(parameters.values.theta);
  const n = Number(parameters.values.n);
  const seed = useSeed(seed0);
  const results = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: SIMULATIONS }, () => {
      const y = simulate(phi, theta, n, random);
      const df = adfTest(y, 0, 'c').statistic;
      const pp = test === 'phillips-perron' ? phillipsPerronTest(y, 'c').statistic : Number.NaN;
      return { df, pp };
    });
  }, [phi, theta, n, test, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: SIMULATIONS / PER_STEP,
    rate: 2,
    resetKey: `${seed.seed}|${test}|${phi}|${theta}|${n}`,
  });
  const done = results.slice(0, index * PER_STEP);
  const main = done.map((r) => (test === 'adf' ? r.df : r.pp));
  const raw = done.map((r) => r.df);
  const critical = dickeyFullerCriticalValues('c', n - 1)['5%'];
  const rejectDf = main.filter((v) => v < critical).length;
  const rejectNormal = main.filter((v) => v < NORMAL_CRITICAL).length;
  const rejectRaw = raw.filter((v) => v < critical).length;
  const share = (k: number) => (done.length ? formatPercent(k / done.length) : 'sin datos');
  const g = (v: number) => formatNumber(v, 3);
  const name = test === 'adf' ? '\\tau' : 'Z_\\tau';
  const last = main[main.length - 1];
  const tex =
    last === undefined
      ? test === 'adf'
        ? '\\Delta y_t = \\alpha + \\gamma\\, y_{t-1} + e_t,\\quad \\tau = \\hat{\\gamma}/\\operatorname{ee}(\\hat{\\gamma})'
        : 'Z_\\tau = \\sqrt{\\hat{\\gamma}_0/\\hat{\\lambda}^2}\\,\\tau - \\frac{\\hat{\\lambda}^2 - \\hat{\\gamma}_0}{2\\hat{\\lambda}}\\,\\frac{T\\,\\operatorname{ee}(\\hat{\\gamma})}{s}'
      : `${name}_{${done.length}} = ${g(last)},\\quad c_{0.05} = ${g(critical)}`;
  const description =
    `${done.length} de ${SIMULATIONS} series simuladas con φ = ${formatNumber(phi, 2)}, θ = ${formatNumber(theta, 1)} y T = ${n}. ` +
    `Rechazos al 5 % con el valor de Dickey-Fuller: ${share(rejectDf)}; con el normal: ${share(rejectNormal)}.`;
  const reference = normal(0, 1);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Series simuladas', value: `${done.length} de ${SIMULATIONS}` },
        {
          label: 'Valor crítico de Dickey-Fuller al 5 %',
          value: g(critical),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Rechazos con Dickey-Fuller',
          value: share(rejectDf),
          color: DATA_COLORS.highlight,
        },
        { label: 'Rechazos con el valor normal -1.645', value: share(rejectNormal) },
        ...(test === 'phillips-perron'
          ? [
              {
                label: 'Rechazos de τ sin corregir',
                value: share(rejectRaw),
                color: DATA_COLORS.tertiary,
              },
            ]
          : []),
      ]}
      legend={[
        {
          label: test === 'adf' ? 'Estadístico τ simulado' : 'Estadístico Z_τ simulado',
          color: DATA_COLORS.secondary,
          shape: 'square',
        },
        { label: 'Normal estándar', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Valor crítico de Dickey-Fuller', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Valor crítico normal', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Proporción de rechazos al 5 %',
        columns: ['criterio', 'rechazos'],
        rows: [
          ['valor crítico de Dickey-Fuller', share(rejectDf)],
          ['valor crítico normal', share(rejectNormal)],
          ...(test === 'phillips-perron'
            ? [['τ sin corregir con Dickey-Fuller', share(rejectRaw)]]
            : []),
        ],
      }}
    >
      <FormulaLine tex={tex} />
      <div className={test === 'phillips-perron' ? styles.pair : undefined}>
        <div>
          <p className={styles.panelTitle}>
            {test === 'adf' ? 'Distribución de τ' : 'Distribución de Z_τ (corregido)'}
          </p>
          <DensityHistogram
            start={LOW}
            width={BIN}
            densities={histogram(main)}
            curves={[{ f: (x) => reference.pdf(x), color: DATA_COLORS.primary }]}
            domain={[LOW, HIGH]}
            label={description}
            axisLabel="valor del estadístico"
            minTop={0.45}
          >
            {({ x, box }) => (
              <g>
                <line
                  x1={x(critical)}
                  x2={x(critical)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.negative}
                  strokeWidth={2.5}
                />
                <line
                  x1={x(NORMAL_CRITICAL)}
                  x2={x(NORMAL_CRITICAL)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.muted}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                />
              </g>
            )}
          </DensityHistogram>
        </div>
        {test === 'phillips-perron' && (
          <div>
            <p className={styles.panelTitle}>Distribución de τ sin corregir</p>
            <DensityHistogram
              start={LOW}
              width={BIN}
              densities={histogram(raw)}
              curves={[{ f: (x) => reference.pdf(x), color: DATA_COLORS.primary }]}
              domain={[LOW, HIGH]}
              label="Histograma de tau sin corregir"
              axisLabel="valor del estadístico"
              minTop={0.45}
              color={DATA_COLORS.tertiary}
            >
              {({ x, box }) => (
                <line
                  x1={x(critical)}
                  x2={x(critical)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.negative}
                  strokeWidth={2.5}
                />
              )}
            </DensityHistogram>
          </div>
        )}
      </div>
      <p className={styles.caption}>
        Densidad: proporción de series por unidad del estadístico. A la izquierda de la línea
        continua se rechaza la raíz unitaria con el valor de Dickey-Fuller; a la izquierda de la
        punteada, con el valor de la normal.
      </p>
    </VizFrame>
  );
}
