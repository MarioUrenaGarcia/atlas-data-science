import { scaleLinear } from 'd3-scale';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  arRoots,
  isCausal,
  isInvertible,
  maRoots,
  psiWeights,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import styles from './ARMAGenerator.module.css';
import { RootPlane } from './RootPlane.tsx';

const WEIGHTS = 20;
/** Weights are drawn clipped to this magnitude so that explosive ones do not flatten the rest. */
const CLIP = 10;
const clip = (v: number) => Math.max(-CLIP, Math.min(CLIP, v));

/** pi weights of the inverted representation e_t = sum pi_j y_{t-j}: pi(z) = phi(z) / theta(z). */
function piWeights(ar: readonly number[], ma: readonly number[], count: number): number[] {
  const phi = [1, ...ar.map((c) => -c)];
  const pi: number[] = [];
  for (let j = 0; j < count; j += 1) {
    let v = phi[j] ?? 0;
    for (let i = 1; i <= Math.min(j, ma.length); i += 1) v -= (ma[i - 1] ?? 0) * (pi[j - i] ?? 0);
    pi.push(v);
  }
  return pi;
}

function weightLimit(weights: readonly number[]): number {
  return (
    Math.min(
      CLIP,
      Math.max(
        1,
        ...weights
          .slice(1)
          .map((w) => Math.abs(w))
          .filter(Number.isFinite),
      ),
    ) * 1.1
  );
}

/**
 * Roots of the AR and MA polynomials on the complex plane, the AR(2)
 * stationarity triangle and the weights that follow from them: the response
 * to a shock (psi) and, with an MA part, the weights that recover the shock
 * from the data (pi). The step bar reveals the weights one lag at a time.
 */
export function RootsView({
  title,
  ar,
  ma,
}: {
  title: string;
  ar: readonly number[];
  ma: readonly number[];
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'phi1',
      label: 'Coeficiente AR de rezago 1',
      min: -2,
      max: 2,
      step: 0.05,
      default: ar[0] ?? 0,
      symbol: 'φ₁',
      digits: 2,
    },
    {
      type: 'number',
      key: 'phi2',
      label: 'Coeficiente AR de rezago 2',
      min: -1.2,
      max: 1.2,
      step: 0.05,
      default: ar[1] ?? 0,
      symbol: 'φ₂',
      digits: 2,
    },
    {
      type: 'number',
      key: 'theta1',
      label: 'Coeficiente MA de rezago 1',
      min: -2.5,
      max: 2.5,
      step: 0.05,
      default: ma[0] ?? 0,
      symbol: 'θ₁',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const phi = [Number(parameters.values.phi1), Number(parameters.values.phi2)];
  const theta = [Number(parameters.values.theta1)];
  const { index, playback } = useStepTimeline({
    count: WEIGHTS,
    rate: 3,
    resetKey: `${phi.join(',')}|${theta.join(',')}`,
  });
  const roots = arRoots(phi);
  const mroots = maRoots(theta);
  const causal = isCausal(phi);
  const invertible = isInvertible(theta);
  const psi = psiWeights(phi, theta, WEIGHTS + 1);
  const pi = piWeights(phi, theta, WEIGHTS + 1);
  const g = (v: number, d = 3) => formatNumber(v, d);
  const complex = roots.some((z) => Math.abs(z.im) > 1e-9);
  const first = roots[0];
  const modulus = first ? Math.hypot(first.re, first.im) : Number.NaN;
  const angle = first ? Math.abs(Math.atan2(first.im, first.re)) : Number.NaN;
  const period = complex ? (2 * Math.PI) / angle : Number.NaN;
  const polyTex = `\\phi(z) = 1 ${phi[0] === 0 ? '' : `${(phi[0] ?? 0) > 0 ? '-' : '+'} ${g(Math.abs(phi[0] ?? 0), 2)}z`} ${phi[1] === 0 ? '' : `${(phi[1] ?? 0) > 0 ? '-' : '+'} ${g(Math.abs(phi[1] ?? 0), 2)}z^2`}`;
  const tex =
    index === 0
      ? roots.length
        ? `${polyTex},\\quad |z| = ${roots.map((z) => g(Math.hypot(z.re, z.im), 3)).join(',\\ ')}`
        : `\\phi(z) = 1,\\quad \\theta(z) = 1 ${(theta[0] ?? 0) < 0 ? '-' : '+'} ${g(Math.abs(theta[0] ?? 0), 2)}z`
      : `\\psi_{${index}} = ${g(psi[index] ?? 0)}${theta[0] !== 0 ? `,\\quad \\pi_{${index}} = ${g(pi[index] ?? 0)}` : ''}`;
  const description =
    (roots.length === 0
      ? 'Sin parte AR: el proceso es estacionario. '
      : `Raíces AR con módulo ${roots.map((z) => g(Math.hypot(z.re, z.im))).join(' y ')}: ${causal ? 'fuera del círculo, el proceso es estacionario' : 'alguna dentro o sobre el círculo, el proceso no es estacionario'}. `) +
    (complex
      ? `Son complejas: la respuesta oscila con periodo ${g(period, 1)} y se amortigua por un factor ${g(1 / modulus)} en cada periodo. `
      : '') +
    (theta[0] !== 0
      ? `Raíz MA con módulo ${g(Math.hypot(mroots[0]?.re ?? 0, mroots[0]?.im ?? 0))}: ${invertible ? 'invertible' : 'no invertible'}.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        {
          label: 'Módulo de las raíces AR',
          value: roots.length
            ? roots.map((z) => g(Math.hypot(z.re, z.im))).join(' y ')
            : 'sin parte AR',
          color: DATA_COLORS.primary,
        },
        { label: 'Estacionario', value: causal ? 'sí' : 'no' },
        ...(complex ? [{ label: 'Periodo de la oscilación', value: g(period, 1) }] : []),
        ...(theta[0] !== 0
          ? [
              {
                label: 'Módulo de la raíz MA',
                value: g(Math.hypot(mroots[0]?.re ?? 0, mroots[0]?.im ?? 0)),
                color: DATA_COLORS.tertiary,
              },
              { label: 'Invertible', value: invertible ? 'sí' : 'no' },
            ]
          : []),
      ]}
      legend={[
        { label: 'Raíz AR', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Raíz MA', color: DATA_COLORS.tertiary, shape: 'ring' },
        { label: 'Raíz dentro del círculo', color: DATA_COLORS.negative, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pesos psi y pi',
        columns: ['j', 'ψⱼ', 'πⱼ'],
        rows: psi.map((p, j) => [j, g(p), g(pi[j] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Raíces y círculo unitario</p>
          <RootPlane arRoots={roots} maRoots={theta[0] !== 0 ? mroots : []} label={description} />
        </div>
        <div>
          <p className={styles.panelTitle}>Triángulo de estacionariedad del AR(2)</p>
          <ChartSvg
            label="Región de estacionariedad del AR(2)"
            aspect={0.85}
            minHeight={220}
            maxHeight={300}
            margins={{ left: 48, bottom: 42 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = scaleLinear()
                .domain([-2.2, 2.2])
                .range([left, left + width]);
              const y = scaleLinear()
                .domain([-1.2, 1.2])
                .range([top + height, top]);
              const parabola = Array.from({ length: 41 }, (_, i) => {
                const p1 = -2 + (4 * i) / 40;
                return `${x(p1)},${y(-(p1 * p1) / 4)}`;
              }).join(' ');
              return (
                <>
                  <Axis
                    scale={y}
                    orientation="left"
                    position={left}
                    gridLength={width}
                    ticks={5}
                    label="φ₂"
                  />
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={top + height}
                    ticks={5}
                    label="φ₁"
                  />
                  <polygon
                    points={`${x(-2)},${y(-1)} ${x(2)},${y(-1)} ${x(0)},${y(1)}`}
                    fill={DATA_COLORS.secondary}
                    fillOpacity={0.18}
                    stroke={DATA_COLORS.muted}
                  />
                  <polyline
                    points={parabola}
                    fill="none"
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={x(phi[0] ?? 0)}
                    cy={y(phi[1] ?? 0)}
                    r={6}
                    fill={causal ? DATA_COLORS.highlight : DATA_COLORS.negative}
                  />
                </>
              );
            }}
          </ChartSvg>
          <p className={styles.caption}>
            Dentro del triángulo el AR(2) es estacionario; bajo la parábola punteada sus raíces son
            complejas.
          </p>
        </div>
      </div>
      <p className={styles.panelTitle}>Respuesta a un choque: pesos ψⱼ</p>
      <Correlogram
        values={psi.slice(1).map((p, j) => (j < index ? clip(p) : Number.NaN))}
        label="Pesos psi"
        yLabel="ψⱼ"
        xLabel="periodos después del choque j"
        highlight={index}
        domain={[-weightLimit(psi), weightLimit(psi)]}
        aspect={0.3}
        minHeight={150}
      />
      {theta[0] !== 0 && (
        <>
          <p className={styles.panelTitle}>
            Pesos πⱼ que recuperan el choque a partir de los datos
          </p>
          <Correlogram
            values={pi.slice(1).map((p, j) => (j < index ? clip(p) : Number.NaN))}
            label="Pesos pi"
            yLabel="πⱼ"
            xLabel="rezago j"
            highlight={index}
            color={DATA_COLORS.tertiary}
            domain={[-weightLimit(pi), weightLimit(pi)]}
            aspect={0.3}
            minHeight={150}
          />
        </>
      )}
    </VizFrame>
  );
}
