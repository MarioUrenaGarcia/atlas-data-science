import { scaleLinear } from 'd3-scale';
import { useCallback, useMemo } from 'react';
import {
  conditionContrast,
  independentGroups,
  repeatedMeasures,
} from '../../../lib/experiments/index.ts';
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
import type { RepeatedConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, pilotDomain, sdOf, useRepeatedTrials } from './useRepeatedTrials.ts';

const DEFAULT_REPETITIONS = 300;

type Data = { chosen: number[][]; other: number[][] };

/** Subjects measured under every condition against independent groups with the same number of measurements. */
export function RepeatedView({
  config,
  title,
  conceptId,
}: {
  config: RepeatedConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'diseno',
        label: 'Diseño',
        options: [
          {
            value: 'repetidas',
            label: 'Medidas repetidas: cada sujeto pasa por todas las condiciones',
          },
          {
            value: 'independientes',
            label: 'Grupos independientes: un sujeto distinto por medición',
          },
        ],
        default: config.diseno,
      },
      {
        type: 'number',
        key: 'entre',
        label: 'Variación entre sujetos',
        symbol: 'σ_s',
        min: 0,
        max: Math.max(1, config.entreSujetos * 3),
        step: Math.max(0.1, config.entreSujetos / 20),
        default: config.entreSujetos,
        digits: 1,
      },
    ],
    [config.diseno, config.entreSujetos],
  );
  const parameters = useParameters(definitions);
  const repeated = parameters.values.diseno === 'repetidas';
  const between = Number(parameters.values.entre);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const spec = useMemo(
    () => ({
      subjects: config.sujetos,
      conditions: config.condiciones.length,
      means: config.medias,
      between,
      within: config.dentro,
    }),
    [config.sujetos, config.condiciones.length, config.medias, between, config.dentro],
  );
  const simulate = useCallback(
    (random: Random) =>
      repeated
        ? { chosen: repeatedMeasures(spec, random), other: independentGroups(spec, random) }
        : { chosen: independentGroups(spec, random), other: repeatedMeasures(spec, random) },
    [spec, repeated],
  );
  const measure = useCallback(
    (d: Data) => [conditionContrast(d.chosen), conditionContrast(d.other)],
    [],
  );
  const trials = useRepeatedTrials({
    key: `${repeated}|${between}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const truth = (config.medias[config.medias.length - 1] ?? 0) - (config.medias[0] ?? 0);
  const domain = useMemo(
    () => pilotDomain(seed.seed, simulate, measure, [truth]),
    [seed.seed, simulate, measure, truth],
  );
  const rows = trials.current.chosen;
  const estimate = conditionContrast(rows);
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const last = config.condiciones.length - 1;
  const header = repeated
    ? `\\bar{d} = \\frac{1}{n}\\sum_{i=1}^{n} (y_{i${last + 1}} - y_{i1}) = ${f(estimate)},\\quad s_d = ${f(sdOf(rows.map((r) => (r[last] ?? 0) - (r[0] ?? 0))))}`
    : `\\bar{y}_{${last + 1}} - \\bar{y}_{1} = ${f(averageOf(rows.map((r) => r[last] ?? 0)))} - ${f(averageOf(rows.map((r) => r[0] ?? 0)))} = ${f(estimate)}`;
  const description =
    `${repeated ? 'Medidas repetidas' : 'Grupos independientes'} con ${config.sujetos} ${repeated ? 'sujetos' : 'mediciones por condición'}. ` +
    `Diferencia estimada entre ${config.condiciones[last]} y ${config.condiciones[0]}: ${f(estimate)}; real ${f(truth)}.`;
  const estimates = trials.series[0] ?? [];
  const others = trials.series[1] ?? [];

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Diferencia real', value: `${f(truth)}${unit}`, color: DATA_COLORS.primary },
        {
          label: 'Diferencia estimada',
          value: `${f(estimate)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Estudios repetidos', value: String(trials.count) },
        {
          label: `Error estándar con ${repeated ? 'medidas repetidas' : 'grupos independientes'}`,
          value: f(sdOf(estimates)),
          color: DATA_COLORS.secondary,
        },
        {
          label: `Error estándar con ${repeated ? 'grupos independientes' : 'medidas repetidas'}`,
          value: f(sdOf(others)),
        },
      ]}
      legend={[
        {
          label: repeated ? 'Un sujeto en todas las condiciones' : 'Medición de un sujeto distinto',
          color: DATA_COLORS.primary,
          shape: repeated ? 'line' : 'circle',
        },
        { label: 'Media de cada condición', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Estimaciones del diseño elegido', color: DATA_COLORS.secondary },
        { label: 'Estimaciones del otro diseño', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={340}
        margins={{ left: 56, bottom: 36, top: 12, right: 16 }}
      >
        {(box) => {
          const all = rows.flat();
          const y = scaleLinear()
            .domain([Math.min(...all), Math.max(...all)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const x = (c: number) =>
            box.inner.left + ((c + 0.5) / config.condiciones.length) * box.inner.width;
          const means = config.condiciones.map((_, c) => averageOf(rows.map((r) => r[c] ?? 0)));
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
              {config.condiciones.map((name, c) => (
                <text
                  key={c}
                  x={x(c)}
                  y={box.inner.top + box.inner.height + 20}
                  textAnchor="middle"
                  className={styles.label}
                >
                  {name}
                </text>
              ))}
              <g aria-hidden="true">
                {rows.map((r, i) =>
                  repeated ? (
                    <polyline
                      key={i}
                      points={r.map((v, c) => `${x(c)},${y(v)}`).join(' ')}
                      fill="none"
                      stroke={DATA_COLORS.primary}
                      strokeOpacity={0.45}
                    />
                  ) : (
                    r.map((v, c) => (
                      <circle
                        key={`${i}-${c}`}
                        cx={x(c) + ((i * 7) % 24) - 12}
                        cy={y(v)}
                        r={3}
                        fill={DATA_COLORS.primary}
                        fillOpacity={0.55}
                      />
                    ))
                  ),
                )}
              </g>
              <polyline
                points={means.map((m, c) => `${x(c)},${y(m)}`).join(' ')}
                fill="none"
                stroke={DATA_COLORS.highlight}
                strokeWidth={4}
              />
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={estimates}
        compare={others}
        domain={domain}
        markers={[{ value: truth, label: 'diferencia real', color: DATA_COLORS.primary }]}
        label={`Estimaciones en ${trials.count} estudios`}
        axisLabel={`Diferencia estimada${unit ? ` (${config.unidad})` : ''}`}
      />
    </VizFrame>
  );
}
