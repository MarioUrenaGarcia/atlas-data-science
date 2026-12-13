import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  acf,
  arRoots,
  isCausal,
  isInvertible,
  maRoots,
  pacfFromAcf,
  psiWeights,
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
import { RootPlane } from './RootPlane.tsx';

const LAGS = 20;
const CHUNKS = 20;

export type ModelKind = 'ar' | 'ma' | 'arma';

/** Coefficients kept as a text key so memoized values depend on their values, not on array identity. */
function parse(key: string): number[] {
  return key ? key.split(',').map(Number) : [];
}

function term(c: number, symbol: string, g: (v: number) => string): string {
  if (c === 0) return '';
  return ` ${c < 0 ? '-' : '+'} ${g(Math.abs(c))}\\,${symbol}`;
}

/**
 * An AR, MA or ARMA model with up to two coefficients of each kind: the series
 * appears in stretches, with the roots of its polynomials on the complex plane
 * and its theoretical and sample ACF and PACF.
 */
export function ModelView({
  title,
  kind,
  ar,
  ma,
  constant,
  length,
  seed: seed0,
}: {
  title: string;
  kind: ModelKind;
  ar: readonly number[];
  ma: readonly number[];
  constant: number;
  length: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    ...(kind !== 'ma'
      ? [
          {
            type: 'number' as const,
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
            type: 'number' as const,
            key: 'phi2',
            label: 'Coeficiente AR de rezago 2',
            min: -0.95,
            max: 0.95,
            step: 0.05,
            default: ar[1] ?? 0,
            symbol: 'φ₂',
            digits: 2,
          },
        ]
      : []),
    ...(kind !== 'ar'
      ? [
          {
            type: 'number' as const,
            key: 'theta1',
            label: 'Coeficiente MA de rezago 1',
            min: -2,
            max: 2,
            step: 0.05,
            default: ma[0] ?? 0,
            symbol: 'θ₁',
            digits: 2,
          },
          {
            type: 'number' as const,
            key: 'theta2',
            label: 'Coeficiente MA de rezago 2',
            min: -0.95,
            max: 0.95,
            step: 0.05,
            default: ma[1] ?? 0,
            symbol: 'θ₂',
            digits: 2,
          },
        ]
      : []),
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de la serie',
      min: 50,
      max: 1000,
      step: 10,
      default: length,
      symbol: 'n',
    },
  ];
  const parameters = useParameters(definitions);
  const v = parameters.values;
  const phiKey = kind === 'ma' ? '' : `${Number(v.phi1)},${Number(v.phi2)}`;
  const thetaKey = kind === 'ar' ? '' : `${Number(v.theta1)},${Number(v.theta2)}`;
  const phi = parse(phiKey);
  const theta = parse(thetaKey);
  const n = Number(v.n);
  const causal = isCausal(parse(phiKey));
  const invertible = isInvertible(theta);
  const seed = useSeed(seed0);
  const series = useMemo(() => {
    if (!causal) return [];
    const p = parse(phiKey);
    const q = parse(thetaKey);
    const mu = constant / (1 - p.reduce((a, b) => a + b, 0));
    return simulateArma({ ar: p, ma: q, sigma: 1 }, n, new Random(seed.seed)).map((y) => y + mu);
  }, [causal, phiKey, thetaKey, constant, n, seed.seed]);
  const theory = useMemo(
    () => (causal ? theoreticalAcf(parse(phiKey), parse(thetaKey), LAGS).slice(1) : []),
    [causal, phiKey, thetaKey],
  );
  const theoryP = useMemo(
    () => (causal ? theoreticalPacf(parse(phiKey), parse(thetaKey), LAGS) : []),
    [causal, phiKey, thetaKey],
  );
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    rate: 4,
    resetKey: `${seed.seed}|${phiKey}|${thetaKey}|${n}`,
  });
  const shown = series.slice(0, Math.round((index * n) / CHUNKS));
  const sample = shown.length > LAGS * 2 ? acf(shown, LAGS) : [];
  const sampleP = sample.length ? pacfFromAcf(sample, LAGS) : [];
  const g = (x: number) => formatNumber(x, 2);
  const mu = constant / (1 - phi.reduce((a, b) => a + b, 0));
  const psi = psiWeights(phi, theta, 400);
  const variance = psi.reduce((a, p) => a + p * p, 0);
  const rhs = [
    constant !== 0 ? g(constant) : '',
    term(phi[0] ?? 0, 'y_{t-1}', g),
    term(phi[1] ?? 0, 'y_{t-2}', g),
    ' + \\varepsilon_t',
    term(theta[0] ?? 0, '\\varepsilon_{t-1}', g),
    term(theta[1] ?? 0, '\\varepsilon_{t-2}', g),
  ]
    .join('')
    .trim()
    .replace(/^\+ /, '');
  const tex = `y_t = ${rhs}`;
  const band = whiteNoiseBand(Math.max(shown.length, 1));
  const description = !causal
    ? 'Con estos coeficientes el AR tiene una raíz dentro del círculo unitario: el proceso no es estacionario y no se simula.'
    : `Modelo con ${phi.length ? `φ = (${phi.map(g).join(', ')})` : 'sin parte AR'} y ${theta.length ? `θ = (${theta.map(g).join(', ')})` : 'sin parte MA'}. ` +
      `Autocorrelación teórica en el rezago 1: ${g(theory[0] ?? 0)}; ${invertible ? 'invertible' : 'no invertible'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Estacionario',
          value: causal ? 'sí' : 'no',
          color: causal ? DATA_COLORS.primary : DATA_COLORS.negative,
        },
        ...(kind !== 'ar' ? [{ label: 'Invertible', value: invertible ? 'sí' : 'no' }] : []),
        ...(causal
          ? [
              { label: 'Media', value: g(mu) },
              { label: 'Varianza (σ² = 1)', value: g(variance) },
              { label: 'ρ(1) teórica', value: g(theory[0] ?? 0), color: DATA_COLORS.tertiary },
              {
                label: 'ρ(1) muestral',
                value: sample.length ? g(sample[1] ?? 0) : 'con más datos',
                color: DATA_COLORS.secondary,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Serie', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Raíz AR', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Raíz MA', color: DATA_COLORS.tertiary, shape: 'ring' },
        { label: 'Muestral', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Teórica', color: DATA_COLORS.tertiary, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocorrelaciones teóricas',
        columns: ['rezago', 'ACF', 'PACF'],
        rows: theory.map((r, k) => [k + 1, g(r), g(theoryP[k] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      {!causal ? (
        <p className={styles.stage}>{description}</p>
      ) : (
        <SeriesChart
          label={description}
          series={[
            {
              points: shown.map((y, t) => ({ x: t + 1, y })),
              color: DATA_COLORS.primary,
              width: 1.1,
            },
          ]}
          xDomain={[1, n]}
          yDomain={[Math.min(...series) - 0.3, Math.max(...series) + 0.3]}
          xLabel="tiempo t"
          yLabel="valor"
          aspect={0.28}
        />
      )}
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Raíces de los polinomios</p>
          <RootPlane
            arRoots={arRoots(phi)}
            maRoots={maRoots(theta)}
            label="Raíces en el plano complejo"
          />
        </div>
        {causal && (
          <div>
            <p className={styles.panelTitle}>ACF</p>
            <Correlogram
              values={sample.slice(1)}
              theory={theory}
              band={band}
              label="ACF muestral y teórica"
              aspect={0.7}
              minHeight={160}
            />
            <p className={styles.panelTitle}>PACF</p>
            <Correlogram
              values={sampleP}
              theory={theoryP}
              band={band}
              label="PACF muestral y teórica"
              yLabel="autocorrelación parcial"
              aspect={0.7}
              minHeight={160}
            />
          </div>
        )}
      </div>
    </VizFrame>
  );
}
