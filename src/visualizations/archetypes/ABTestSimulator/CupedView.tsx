import { scaleLinear } from 'd3-scale';
import { useCallback, useMemo } from 'react';
import { cupedTheta } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import {
  averageOf,
  pilotDomain,
  sdOf,
  useRepeatedTrials,
} from '../TrialSimulator/useRepeatedTrials.ts';
import type { CupedConfig } from './schema.ts';
import { axisTicks } from '../../shared/axisTicks.ts';

const DEFAULT_REPETITIONS = 400;
const MAX_DOTS = 400;

interface Data {
  pre: number[];
  post: number[];
  treated: boolean[];
}

/** Raw and CUPED-adjusted differences in means, with the fitted coefficient. */
function analyze(d: Data) {
  const theta = cupedTheta(d.pre, d.post);
  const preMean = averageOf(d.pre);
  const adjusted = d.post.map((y, i) => y - theta * ((d.pre[i] ?? preMean) - preMean));
  const diff = (values: number[]) =>
    averageOf(values.filter((_, i) => d.treated[i])) -
    averageOf(values.filter((_, i) => !d.treated[i]));
  return { theta, raw: diff(d.post), cuped: diff(adjusted) };
}

/** CUPED: the outcome adjusted by its pre-experiment value removes predictable variation. */
export function CupedView({
  config,
  title,
  conceptId,
}: {
  config: CupedConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'rho',
        label: 'Correlación entre la métrica previa y la del experimento',
        symbol: 'ρ',
        min: 0,
        max: 0.95,
        step: 0.05,
        default: config.correlacion,
        digits: 2,
      },
    ],
    [config.correlacion],
  );
  const parameters = useParameters(definitions);
  const rho = Number(parameters.values.rho);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const simulate = useCallback(
    (random: Random): Data => {
      const n = 2 * config.usuariosPorVariante;
      const pre: number[] = [];
      const post: number[] = [];
      const treated: boolean[] = [];
      for (let i = 0; i < n; i += 1) {
        const z = random.normal();
        const t = i % 2 === 0;
        pre.push(config.media + config.desviacion * z);
        post.push(
          config.media +
            (t ? config.efecto : 0) +
            config.desviacion * (rho * z + Math.sqrt(1 - rho * rho) * random.normal()),
        );
        treated.push(t);
      }
      return { pre, post, treated };
    },
    [config.usuariosPorVariante, config.media, config.desviacion, config.efecto, rho],
  );
  const measure = useCallback((d: Data) => {
    const a = analyze(d);
    return [a.cuped, a.raw];
  }, []);
  const trials = useRepeatedTrials({
    key: `${rho}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const domain = useMemo(
    () => pilotDomain(seed.seed, simulate, measure, [config.efecto]),
    [seed.seed, simulate, measure, config.efecto],
  );
  const d = trials.current;
  const a = analyze(d);
  const cupedSeries = trials.series[0] ?? [];
  const rawSeries = trials.series[1] ?? [];
  const f = (v: number) => formatNumber(v, 3);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const reduction = 1 - (sdOf(cupedSeries) / sdOf(rawSeries)) ** 2;
  const header = `Y^{\\text{cv}} = Y - \\hat{\\theta}\\,(X - \\bar{X}),\\quad \\hat{\\theta} = \\frac{\\widehat{\\operatorname{Cov}}(X, Y)}{\\widehat{\\operatorname{Var}}(X)} = ${f(a.theta)},\\quad 1 - \\rho^2 = ${formatNumber(1 - rho * rho, 3)}`;
  const description =
    `Experimento con ${config.usuariosPorVariante} usuarios por variante y correlación ${formatNumber(rho, 2)} entre la métrica previa y la del experimento. ` +
    `Estimación sin ajuste ${f(a.raw)} y con CUPED ${f(a.cuped)}; efecto real ${f(config.efecto)}.`;

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Efecto real', value: `${f(config.efecto)}${unit}`, color: DATA_COLORS.primary },
        { label: 'Estimación sin ajuste', value: `${f(a.raw)}${unit}` },
        {
          label: 'Estimación con CUPED',
          value: `${f(a.cuped)}${unit}`,
          color: DATA_COLORS.secondary,
        },
        { label: 'Coeficiente θ', value: f(a.theta) },
        { label: 'Experimentos repetidos', value: String(trials.count) },
        { label: 'Error estándar sin ajuste', value: f(sdOf(rawSeries)) },
        {
          label: 'Error estándar con CUPED',
          value: f(sdOf(cupedSeries)),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Reducción de varianza observada',
          value: Number.isFinite(reduction) ? `${formatNumber(reduction * 100, 1)} %` : 'sin datos',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Variante B', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Variante A', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Estimaciones con CUPED', color: DATA_COLORS.secondary },
        { label: 'Estimaciones sin ajuste', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={340}
        margins={{ left: 56, bottom: 44, top: 12, right: 16 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([Math.min(...d.pre), Math.max(...d.pre)])
            .nice()
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([Math.min(...d.post), Math.max(...d.post)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const preMean = averageOf(d.pre);
          const postMean = averageOf(d.post);
          const [x0 = 0, x1 = 1] = x.domain();
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={`${config.metrica} durante el experimento`}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={axisTicks(box.inner.width, 6)}
                label={`${config.metrica} antes del experimento`}
              />
              <g aria-hidden="true">
                {d.pre.slice(0, MAX_DOTS).map((v, i) => (
                  <circle
                    key={i}
                    cx={x(v)}
                    cy={y(d.post[i] ?? 0)}
                    r={2.5}
                    fill={d.treated[i] ? DATA_COLORS.secondary : DATA_COLORS.primary}
                    fillOpacity={0.5}
                  />
                ))}
              </g>
              <line
                x1={x(x0)}
                x2={x(x1)}
                y1={y(postMean + a.theta * (x0 - preMean))}
                y2={y(postMean + a.theta * (x1 - preMean))}
                stroke={DATA_COLORS.text}
                strokeWidth={2.5}
              />
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={cupedSeries}
        compare={rawSeries}
        domain={domain}
        markers={[{ value: config.efecto, label: 'efecto real', color: DATA_COLORS.primary }]}
        label={`Estimaciones en ${trials.count} experimentos`}
        axisLabel={`Diferencia estimada en ${config.metrica}${unit ? ` (${config.unidad})` : ''}`}
      />
    </VizFrame>
  );
}
