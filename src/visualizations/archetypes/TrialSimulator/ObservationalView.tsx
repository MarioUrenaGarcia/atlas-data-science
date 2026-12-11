import { scaleLinear } from 'd3-scale';
import { useCallback, useMemo } from 'react';
import { confoundedStudy, differenceInMeans, type Person } from '../../../lib/experiments/index.ts';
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
import type { ObservationalConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, pilotDomain, sdOf, useRepeatedTrials } from './useRepeatedTrials.ts';
import { axisTicks } from '../../shared/axisTicks.ts';

const DEFAULT_REPETITIONS = 300;
const MAX_DOTS = 400;

/** People with a confounder: self-selected treatment against randomized treatment. */
export function ObservationalView({
  config,
  title,
  conceptId,
}: {
  config: ObservationalConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'diseno',
        label: 'Cómo se asigna el tratamiento',
        options: [
          {
            value: 'observacional',
            label: `Cada quien elige (depende de ${config.confusor.nombre.toLowerCase()})`,
          },
          { value: 'experimental', label: 'Por sorteo' },
        ],
        default: config.diseno,
      },
      {
        type: 'number',
        key: 'efectoTratamiento',
        label: `Influencia de ${config.confusor.nombre.toLowerCase()} en quién recibe el tratamiento`,
        min: -3,
        max: 3,
        step: 0.1,
        default: config.confusor.efectoTratamiento,
        digits: 1,
        shownWhen: { key: 'diseno', values: ['observacional'] },
      },
    ],
    [config.diseno, config.confusor.nombre, config.confusor.efectoTratamiento],
  );
  const parameters = useParameters(definitions);
  const randomized = parameters.values.diseno === 'experimental';
  const gamma = Number(parameters.values.efectoTratamiento);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const spec = useMemo(
    () => ({
      n: config.n,
      effect: config.efecto,
      confounderOnOutcome: config.confusor.efectoRespuesta,
      confounderOnTreatment: gamma,
      noise: config.ruido,
      base: config.base,
    }),
    [config.n, config.efecto, config.confusor.efectoRespuesta, gamma, config.ruido, config.base],
  );
  const simulate = useCallback(
    (random: Random) => ({
      chosen: confoundedStudy(spec, randomized, random),
      other: confoundedStudy(spec, !randomized, random),
    }),
    [spec, randomized],
  );
  const measure = useCallback(
    (d: { chosen: Person[]; other: Person[] }) => [
      differenceInMeans(d.chosen),
      differenceInMeans(d.other),
    ],
    [],
  );
  const trials = useRepeatedTrials({
    key: `${randomized}|${gamma}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const domain = useMemo(
    () => pilotDomain(seed.seed, simulate, measure, [config.efecto, 0]),
    [seed.seed, simulate, measure, config.efecto],
  );
  const people = trials.current.chosen;
  const treated = people.filter((p) => p.treated);
  const control = people.filter((p) => !p.treated);
  const mT = averageOf(treated.map((p) => p.y));
  const mC = averageOf(control.map((p) => p.y));
  const zT = averageOf(treated.map((p) => p.z));
  const zC = averageOf(control.map((p) => p.z));
  const estimates = trials.series[0] ?? [];
  const others = trials.series[1] ?? [];
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const header = `\\bar{y}_{\\text{trat}} - \\bar{y}_{\\text{ctrl}} = ${f(mT)} - ${f(mC)} = ${f(mT - mC)}\\quad \\text{(efecto real } ${f(config.efecto)}\\text{)}`;
  const description =
    `${randomized ? 'Experimento con asignación por sorteo' : 'Estudio observacional'} con ${config.n} personas. ` +
    `Diferencia de medias ${f(mT - mC)} frente a un efecto real de ${f(config.efecto)}. ` +
    `${config.confusor.nombre} promedio: ${f(zT)} entre tratados y ${f(zC)} entre controles.`;

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Efecto real', value: `${f(config.efecto)}${unit}`, color: DATA_COLORS.primary },
        {
          label: 'Diferencia de medias en este estudio',
          value: `${f(mT - mC)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        {
          label: `${config.confusor.nombre} promedio de quienes ${config.tratamiento.toLowerCase()}`,
          value: f(zT),
        },
        {
          label: `${config.confusor.nombre} promedio de quienes ${config.control.toLowerCase()}`,
          value: f(zC),
        },
        { label: 'Estudios repetidos', value: String(trials.count) },
        {
          label: 'Promedio de las estimaciones',
          value: f(averageOf(estimates)),
          color: DATA_COLORS.secondary,
        },
        { label: 'Promedio con la otra forma de asignar', value: f(averageOf(others)) },
        { label: 'Error estándar observado', value: f(sdOf(estimates)) },
      ]}
      legend={[
        { label: config.tratamiento, color: DATA_COLORS.secondary, shape: 'circle' },
        { label: config.control, color: DATA_COLORS.primary, shape: 'circle' },
        {
          label: randomized ? 'Estimaciones con sorteo' : 'Estimaciones observacionales',
          color: DATA_COLORS.secondary,
        },
        {
          label: randomized ? 'Con elección propia' : 'Con sorteo',
          color: DATA_COLORS.text,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={360}
        margins={{ left: 56, bottom: 44, top: 12, right: 16 }}
      >
        {(box) => {
          const zs = people.map((p) => p.z);
          const ys = people.map((p) => p.y);
          const x = scaleLinear()
            .domain([Math.min(...zs), Math.max(...zs)])
            .nice()
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([Math.min(...ys), Math.max(...ys)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={`${config.variable}${unit ? ` (${config.unidad})` : ''}`}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={axisTicks(box.inner.width, 6)}
                label={`${config.confusor.nombre} (estandarizada)`}
              />
              <g aria-hidden="true">
                {people.slice(0, MAX_DOTS).map((p, i) => (
                  <circle
                    key={i}
                    cx={x(p.z)}
                    cy={y(p.y)}
                    r={3}
                    fill={p.treated ? DATA_COLORS.secondary : DATA_COLORS.primary}
                    fillOpacity={0.55}
                  />
                ))}
              </g>
              {[
                { m: mT, color: DATA_COLORS.secondary, label: 'media tratados' },
                { m: mC, color: DATA_COLORS.primary, label: 'media control' },
              ].map((g) => (
                <g key={g.label}>
                  <line
                    x1={box.inner.left}
                    x2={box.inner.left + box.inner.width}
                    y1={y(g.m)}
                    y2={y(g.m)}
                    stroke={g.color}
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                  <text
                    x={box.inner.left + box.inner.width - 4}
                    y={y(g.m) - 5}
                    textAnchor="end"
                    className={styles.label}
                  >
                    {g.label}
                  </text>
                </g>
              ))}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={estimates}
        compare={others}
        domain={domain}
        markers={[
          { value: config.efecto, label: 'efecto real', color: DATA_COLORS.primary },
          ...(estimates.length > 1
            ? [
                {
                  value: averageOf(estimates),
                  label: 'promedio',
                  color: DATA_COLORS.secondary,
                  dashed: true,
                },
              ]
            : []),
        ]}
        label={`Estimaciones del efecto en ${trials.count} estudios`}
        axisLabel={`Diferencia de medias${unit ? ` (${config.unidad})` : ''}`}
      />
    </VizFrame>
  );
}
