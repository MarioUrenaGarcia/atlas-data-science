import { scaleLinear } from 'd3-scale';
import { area, line } from 'd3-shape';
import { useMemo } from 'react';
import { poisson } from '../../../lib/distributions/discrete.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  integrate,
  intensityProfile,
  thinnedArrivals,
  type IntensityId,
} from '../../../lib/stochastic/pointProcesses.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CountHistogram } from '../../shared/CountHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './PointProcessTimeline.module.css';
import { curvePoints, staircase } from './staircase.ts';
import { useRunClock } from './useRunClock.ts';

interface ThinningViewProps {
  title: string;
  profile: IntensityId;
  peak: number;
  horizon: number;
  runs: number;
  seed: number;
}

const PROFILE_OPTIONS = [
  { value: 'senoidal', label: 'Senoidal (ciclos diarios)' },
  { value: 'hora-pico', label: 'Dos horas pico' },
  { value: 'creciente', label: 'Creciente' },
  { value: 'escalon', label: 'Escalón' },
] as const;
const CURVE_SAMPLES = 200;
const SHOWN_PREVIOUS = 10;

/**
 * Lewis-Shedler thinning: candidates of a homogeneous process with rate
 * lambda* appear as points (t, U lambda*) in the rectangle; those under the
 * intensity curve are kept. The kept times count like the integral
 * Lambda(t) of the intensity, and N(T) is Poisson with mean Lambda(T).
 */
export function ThinningView({
  title,
  profile: initialProfile,
  peak,
  horizon,
  runs,
  seed: initialSeed,
}: ThinningViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'perfil',
          label: 'Función de intensidad',
          options: PROFILE_OPTIONS,
          default: initialProfile,
        },
        {
          type: 'number',
          key: 'pico',
          label: 'Intensidad máxima',
          symbol: 'λ*',
          min: 0.5,
          max: 8,
          step: 0.5,
          digits: 1,
          default: peak,
        },
      ]),
    [initialProfile, peak],
  );
  const parameters = useParameters(definitions);
  const profileId = parameters.values.perfil as IntensityId;
  const lambdaMax = parameters.values.pico;
  const T = horizon;
  const profile = useMemo(
    () => intensityProfile(profileId, lambdaMax, T),
    [profileId, lambdaMax, T],
  );
  const seed = useSeed(initialSeed);
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: runs }, () =>
      thinnedArrivals(profile.intensity, profile.max, T, random),
    );
  }, [profile, T, runs, seed.seed]);
  const clock = useRunClock({
    key: `${profileId}|${lambdaMax}|${T}|${runs}|${seed.seed}`,
    runs,
    horizon: T,
    secondsPerRun: 9,
  });
  const candidates = data[clock.current] ?? [];
  const shown = candidates.filter((c) => c.time <= clock.t);
  const accepted = shown.filter((c) => c.accepted);
  const acceptedTimes = candidates.filter((c) => c.accepted).map((c) => c.time);
  const cumulative = useMemo(() => {
    const points = [{ x: 0, y: 0 }];
    const step = T / CURVE_SAMPLES;
    let total = 0;
    for (let i = 1; i <= CURVE_SAMPLES; i += 1) {
      total += integrate(profile.intensity, (i - 1) * step, i * step, 4);
      points.push({ x: i * step, y: total });
    }
    return points;
  }, [profile, T]);
  const LambdaT = cumulative.at(-1)?.y ?? 0;
  const LambdaNow = integrate(profile.intensity, 0, clock.t, 200);
  const finals = useMemo(
    () => data.slice(0, clock.completed).map((run) => run.filter((c) => c.accepted).length),
    [data, clock.completed],
  );
  const simMean = finals.length > 0 ? finals.reduce((t, v) => t + v, 0) / finals.length : 0;
  const law = useMemo(() => poisson(LambdaT), [LambdaT]);
  const kMax = Math.max(8, Math.ceil(LambdaT + 4 * Math.sqrt(LambdaT) + 2));
  const last = shown.at(-1);
  const header = last
    ? `U\\lambda^* = ${formatNumber(last.height, 2)} ${last.accepted ? '<' : '\\ge'} \\lambda(${formatNumber(last.time, 2)}) = ${formatNumber(profile.intensity(last.time), 2)} \\;\\Rightarrow\\; \\text{${last.accepted ? 'se acepta' : 'se rechaza'}}, \\qquad \\Lambda(${formatNumber(clock.t, 2)}) = \\int_0^{t}\\lambda(s)\\,ds = ${formatNumber(LambdaNow, 2)}`
    : `\\Lambda(t) = \\int_0^{t}\\lambda(s)\\,ds, \\qquad \\lambda^* = ${formatNumber(lambdaMax, 1)}`;
  const previous = data
    .slice(Math.max(0, clock.current - SHOWN_PREVIOUS), clock.current)
    .map((run) => ({
      points: staircase(
        run.filter((c) => c.accepted).map((c) => c.time),
        T,
      ),
      color: DATA_COLORS.neutral,
      width: 1,
      step: true,
    }));
  const description =
    `Proceso de Poisson no homogéneo con intensidad ${PROFILE_OPTIONS.find((o) => o.value === profileId)?.label ?? ''} y máximo ${formatNumber(lambdaMax, 1)}. ` +
    `Corrida ${clock.current + 1}: ${shown.length} candidatos, ${accepted.length} aceptados hasta t = ${formatNumber(clock.t, 2)}; Λ(t) = ${formatNumber(LambdaNow, 2)}. ` +
    `Media simulada de N(T) ${formatNumber(simMean, 2)} frente a Λ(T) = ${formatNumber(LambdaT, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={clock.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Corrida', value: `${clock.current + 1} de ${runs}` },
        { label: 'Candidatos', value: String(shown.length) },
        { label: 'Aceptados N(t)', value: String(accepted.length), color: DATA_COLORS.primary },
        { label: 'Λ(t)', value: formatNumber(LambdaNow, 2) },
        {
          label: 'Fracción aceptada',
          value: formatNumber(shown.length > 0 ? accepted.length / shown.length : 0, 3),
        },
        { label: 'Λ(T) / (λ*T)', value: formatNumber(LambdaT / (lambdaMax * T), 3) },
        { label: 'Media simulada de N(T)', value: formatNumber(simMean, 2) },
        { label: 'Λ(T)', value: formatNumber(LambdaT, 2) },
      ]}
      legend={[
        { label: 'Intensidad λ(t)', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Candidato aceptado', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Candidato rechazado', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Λ(t)', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Poisson(Λ(T)) exacta', color: DATA_COLORS.tertiary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        aspect={0.36}
        minHeight={200}
        maxHeight={300}
        label={`Rectángulo de adelgazamiento con la curva de intensidad: ${accepted.length} candidatos aceptados bajo la curva y ${shown.length - accepted.length} rechazados.`}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, T])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, lambdaMax * 1.08])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const points = curvePoints(profile.intensity, 0, T, CURVE_SAMPLES);
          const curve = line<{ x: number; y: number }>()
            .x((p) => x(p.x))
            .y((p) => y(p.y))(points);
          const fill = area<{ x: number; y: number }>()
            .x((p) => x(p.x))
            .y0(y(0))
            .y1((p) => y(p.y))(points);
          return (
            <>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="λ(t)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="tiempo t"
              />
              <g aria-hidden="true">
                <rect
                  x={x(0)}
                  y={y(lambdaMax)}
                  width={x(T) - x(0)}
                  height={y(0) - y(lambdaMax)}
                  fill="none"
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="4 3"
                />
                {fill && <path d={fill} fill={DATA_COLORS.secondary} fillOpacity={0.15} />}
                {curve && (
                  <path d={curve} fill="none" stroke={DATA_COLORS.secondary} strokeWidth={2.5} />
                )}
                {shown.map((c, i) => {
                  const age = (clock.t - c.time) / (T / 40);
                  const r = age < 1 ? 7 - 3 * age : 4;
                  return c.accepted ? (
                    <g key={i}>
                      <circle cx={x(c.time)} cy={y(c.height)} r={r} fill={DATA_COLORS.primary} />
                      <line
                        x1={x(c.time)}
                        x2={x(c.time)}
                        y1={y(0)}
                        y2={y(0) - 8}
                        stroke={DATA_COLORS.primary}
                        strokeWidth={2}
                      />
                    </g>
                  ) : (
                    <circle
                      key={i}
                      cx={x(c.time)}
                      cy={y(c.height)}
                      r={r}
                      fill="none"
                      stroke={DATA_COLORS.neutral}
                      strokeWidth={1.5}
                    />
                  );
                })}
                <line
                  x1={x(clock.t)}
                  x2={x(clock.t)}
                  y1={y(0)}
                  y2={y(lambdaMax)}
                  stroke={DATA_COLORS.text}
                  strokeOpacity={0.4}
                  strokeDasharray="3 3"
                />
              </g>
            </>
          );
        }}
      </ChartSvg>
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Conteo N(t) frente a Λ(t)</p>
          <SeriesChart
            series={[
              ...previous,
              { points: cumulative, color: DATA_COLORS.highlight, dashed: true },
              {
                points: staircase(acceptedTimes, clock.t),
                color: DATA_COLORS.primary,
                width: 2.5,
                step: true,
              },
            ]}
            xDomain={[0, T]}
            yDomain={[0, kMax]}
            xLabel="tiempo t"
            yLabel="N(t)"
            aspect={0.62}
            label={`Conteo de aceptados ${accepted.length} frente a la curva Λ(t) = ${formatNumber(LambdaNow, 2)}.`}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>N(T) en {clock.completed} corridas</p>
          <CountHistogram
            values={finals}
            pmf={law.pmf}
            kMax={kMax}
            axisLabel="N(T)"
            label={`Histograma de N(T) frente a la masa Poisson con media Λ(T) = ${formatNumber(LambdaT, 2)}.`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
