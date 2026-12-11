import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { normalLogLikelihood2, normalProfileLogLikelihood } from '../../../lib/inference/robust.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation, sum } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './LikelihoodLab.module.css';
import { polyline } from './models.ts';

const CELLS = 40;
const SWEEP = 50;
const STEPS_PER_SECOND = 6;
const CURVE_POINTS = 200;
/** Half of the 95 % chi-square quantile with one degree of freedom. */
const CUTOFF = 1.92;
const LOG_FLOOR = -8;
const MU_SPAN_SE = 4;

interface ProfileViewProps {
  title: string;
  n: number;
  mu: number;
  sigma: number;
  seed: SeedState;
}

/**
 * Normal log-likelihood in (mu, sigma) as a shaded map, with the ridge
 * sigma-hat(mu) that maximizes it for each mu. Walking along the ridge gives
 * the profile log-likelihood of mu, whose drop of 1.92 from the top marks an
 * approximate 95 % interval that accounts for the unknown sigma.
 */
export function ProfileView({ title, n: n0, mu: mu0, sigma: s0, seed }: ProfileViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 3,
        max: 100,
        step: 1,
        default: n0,
      },
    ],
    [n0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => random.normal(mu0, s0));
  }, [seed.seed, n, mu0, s0]);
  const xbar = mean(data);
  const s = standardDeviation(data);
  const muLo = xbar - (MU_SPAN_SE * s) / Math.sqrt(n);
  const muHi = xbar + (MU_SPAN_SE * s) / Math.sqrt(n);
  const sigmaLo = 0.35 * s;
  const sigmaHi = 2.2 * s;
  const sigmaHat = (m: number) => Math.sqrt(sum(data.map((x) => (x - m) ** 2)) / n);
  const top = normalProfileLogLikelihood(data, xbar);
  const cells = useMemo(() => {
    const out: { m: number; sg: number; rel: number }[] = [];
    const peak = normalLogLikelihood2(
      data,
      xbar,
      Math.sqrt(sum(data.map((x) => (x - xbar) ** 2)) / n),
    );
    for (let i = 0; i < CELLS; i += 1)
      for (let j = 0; j < CELLS; j += 1) {
        const m = muLo + ((muHi - muLo) * (i + 0.5)) / CELLS;
        const sg = sigmaLo + ((sigmaHi - sigmaLo) * (j + 0.5)) / CELLS;
        out.push({ m, sg, rel: normalLogLikelihood2(data, m, sg) - peak });
      }
    return out;
  }, [data, n, xbar, muLo, muHi, sigmaLo, sigmaHi]);
  const mus = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => muLo + ((muHi - muLo) * i) / CURVE_POINTS,
  );
  const ridge = mus.map(sigmaHat);
  const profile = mus.map((m) => Math.max(LOG_FLOOR, normalProfileLogLikelihood(data, m) - top));
  // The profile drops below the cutoff where n/2 log(1 + (xbar - mu)^2 / s2hat) = 1.92.
  const s2hat = sigmaHat(xbar) ** 2;
  const halfWidth = Math.sqrt(s2hat * (Math.exp((2 * CUTOFF) / n) - 1));
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, setStep] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () =>
    reducedMotion ? SWEEP : 0,
  );
  const playback = usePlayback({
    step: () => setStep((v) => Math.min(SWEEP, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= SWEEP,
  });
  const done = step >= SWEEP;
  const mu = done ? xbar : muLo + ((muHi - muLo) * step) / SWEEP;
  const sg = sigmaHat(mu);
  const rel = normalProfileLogLikelihood(data, mu) - top;
  const header = `\\mu = ${formatNumber(mu, 3)}:\\quad \\hat{\\sigma}(\\mu) = \\sqrt{\\tfrac{1}{n}\\sum (x_i - \\mu)^2} = ${formatNumber(sg, 3)},\\quad \\ell_p(\\mu) - \\ell_p(\\hat{\\mu}) = -\\tfrac{n}{2}\\log\\frac{\\hat{\\sigma}^2(\\mu)}{\\hat{\\sigma}^2(\\hat{\\mu})} = ${formatNumber(rel, 3)}`;
  const description =
    `Muestra normal de ${n} datos con media ${formatNumber(xbar, 3)}. Para mu = ${formatNumber(mu, 3)} la desviación que maximiza la verosimilitud es ${formatNumber(sg, 3)} ` +
    `y la log-verosimilitud perfil relativa es ${formatNumber(rel, 3)}. El intervalo perfil al 95 % va de ${formatNumber(xbar - halfWidth, 3)} a ${formatNumber(xbar + halfWidth, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'μ evaluada', value: formatNumber(mu, 3) },
        { label: 'σ̂(μ) en la cresta', value: formatNumber(sg, 3), color: DATA_COLORS.tertiary },
        {
          label: 'Log-verosimilitud perfil relativa',
          value: formatNumber(rel, 3),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Intervalo perfil al 95 %',
          value: `${formatNumber(xbar - halfWidth, 3)} a ${formatNumber(xbar + halfWidth, 3)}`,
        },
      ]}
      legend={[
        { label: 'Log-verosimilitud conjunta (más oscuro, más alta)', color: DATA_COLORS.primary },
        { label: 'Cresta σ̂(μ)', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Verosimilitud perfil', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Corte de 1.92', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={`Mapa de la log-verosimilitud en mu y sigma con la cresta sigma gorro de mu. ${description}`}
          aspect={0.8}
          minHeight={220}
          maxHeight={360}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([muLo, muHi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([sigmaLo, sigmaHi])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            const w = box.inner.width / CELLS + 0.5;
            const h = box.inner.height / CELLS + 0.5;
            return (
              <g>
                <Axis scale={y} orientation="left" position={box.inner.left} ticks={5} label="σ" />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="μ"
                />
                <g aria-hidden="true">
                  {cells.map((cell, i) => (
                    <rect
                      key={i}
                      x={x(cell.m) - w / 2}
                      y={y(cell.sg) - h / 2}
                      width={w}
                      height={h}
                      fill={DATA_COLORS.primary}
                      opacity={Math.max(0.03, Math.exp(Math.max(LOG_FLOOR, cell.rel) / 2.5))}
                    />
                  ))}
                  <polyline
                    points={polyline(mus, ridge, x, y)}
                    fill="none"
                    stroke={DATA_COLORS.tertiary}
                    strokeWidth={3}
                  />
                  <line
                    x1={x(mu)}
                    x2={x(mu)}
                    y1={box.inner.top}
                    y2={box.inner.top + box.inner.height}
                    stroke={DATA_COLORS.highlight}
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={x(mu)}
                    cy={y(Math.min(sigmaHi, sg))}
                    r={6}
                    fill={DATA_COLORS.tertiary}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Log-verosimilitud perfil de mu; el intervalo al 95 % va de ${formatNumber(xbar - halfWidth, 3)} a ${formatNumber(xbar + halfWidth, 3)}.`}
          aspect={0.8}
          minHeight={220}
          maxHeight={360}
          margins={{ top: 12, right: 16, bottom: 46, left: 52 }}
        >
          {(box) => {
            const x = scaleLinear()
              .domain([muLo, muHi])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const y = scaleLinear()
              .domain([LOG_FLOOR, 0.5])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="ℓp(μ) - ℓp(μ̂)"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={5}
                  label="μ"
                />
                <g aria-hidden="true">
                  <rect
                    x={x(xbar - halfWidth)}
                    width={x(xbar + halfWidth) - x(xbar - halfWidth)}
                    y={box.inner.top}
                    height={box.inner.height}
                    fill={DATA_COLORS.positive}
                    opacity={0.12}
                  />
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(-CUTOFF)}
                    y2={y(-CUTOFF)}
                    stroke={DATA_COLORS.muted}
                    strokeDasharray="5 4"
                  />
                  <polyline
                    points={polyline(mus, profile, x, y)}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={3}
                  />
                  <circle
                    cx={x(mu)}
                    cy={y(Math.max(LOG_FLOOR, rel))}
                    r={6}
                    fill={DATA_COLORS.tertiary}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
