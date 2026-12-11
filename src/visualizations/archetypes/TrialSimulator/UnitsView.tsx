import { scaleLinear } from 'd3-scale';
import { pluralize } from '../../../lib/format/plural.ts';
import { useCallback, useMemo } from 'react';
import {
  clusteredAnalysis,
  clusteredExperiment,
  type ClusteredData,
} from '../../../lib/experiments/index.ts';
import { standardNormalQuantile, studentT } from '../../../lib/distributions/index.ts';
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
import type { UnitsConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, useRepeatedTrials } from './useRepeatedTrials.ts';

const DEFAULT_REPETITIONS = 400;
const CRITICAL = 1.96;
const Z_DOMAIN: [number, number] = [-8, 8];

/**
 * Treatments applied to experimental units (tanks, classrooms) with several
 * observations each. Analyzing observations as independent inflates the
 * statistic; the histogram shows both statistics under the same data.
 */
export function UnitsView({
  config,
  title,
  conceptId,
}: {
  config: UnitsConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'efecto',
        label: 'Efecto real del tratamiento',
        symbol: 'τ',
        min: -3 * config.sdUnidad - 1,
        max: 3 * config.sdUnidad + 1,
        step: 0.1,
        default: config.efecto,
        digits: 1,
      },
      {
        type: 'number',
        key: 'obs',
        label: `${pluralize(config.nombreObservacion)} por ${config.nombreUnidad.toLowerCase()}`,
        min: 2,
        max: 40,
        step: 1,
        default: config.observacionesPorUnidad,
      },
    ],
    [
      config.sdUnidad,
      config.efecto,
      config.nombreObservacion,
      config.nombreUnidad,
      config.observacionesPorUnidad,
    ],
  );
  const parameters = useParameters(definitions);
  const effect = Number(parameters.values.efecto);
  const per = Number(parameters.values.obs);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const simulate = useCallback(
    (random: Random) =>
      clusteredExperiment(
        {
          unitsPerArm: config.unidadesPorBrazo,
          observationsPerUnit: per,
          effect,
          unitSd: config.sdUnidad,
          observationSd: config.sdObservacion,
          base: config.base,
        },
        random,
      ),
    [config.unidadesPorBrazo, per, effect, config.sdUnidad, config.sdObservacion, config.base],
  );
  // The unit-level statistic has a t distribution with 2u - 2 degrees of freedom; it is mapped to
  // the normal quantile with the same tail probability so one band at ±1.96 serves both analyses.
  const tUnits = useMemo(
    () => studentT(Math.max(1, 2 * config.unidadesPorBrazo - 2)),
    [config.unidadesPorBrazo],
  );
  const measure = useCallback(
    (d: ClusteredData) => {
      const a = clusteredAnalysis(d);
      const t = a.estimate / a.seUnits;
      const p = Math.min(1 - 1e-12, Math.max(1e-12, tUnits.cdf(t)));
      return [standardNormalQuantile(p), a.estimate / a.seNaive];
    },
    [tUnits],
  );
  const trials = useRepeatedTrials({
    key: `${effect}|${per}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const data = trials.current;
  const analysis = clusteredAnalysis(data);
  const zUnits = trials.series[0] ?? [];
  const zNaive = trials.series[1] ?? [];
  const reject = (list: number[]) =>
    list.filter((z) => Math.abs(z) > CRITICAL).length / Math.max(1, list.length);
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const header = `\\hat{\\tau} = ${f(analysis.estimate)},\\quad \\operatorname{EE}_{\\text{${pluralize(config.nombreUnidad.toLowerCase())}}} = ${f(analysis.seUnits)},\\quad \\operatorname{EE}_{\\text{${pluralize(config.nombreObservacion.toLowerCase())}}} = ${f(analysis.seNaive)}`;
  const nUnits = 2 * config.unidadesPorBrazo;
  const description =
    `${nUnits} ${pluralize(config.nombreUnidad.toLowerCase())} con ${per} ${pluralize(config.nombreObservacion.toLowerCase())} cada uno. Efecto estimado ${f(analysis.estimate)}. ` +
    `Error estándar correcto ${f(analysis.seUnits)} y error estándar contando ${pluralize(config.nombreObservacion.toLowerCase())} como independientes ${f(analysis.seNaive)}. ` +
    `Proporción de experimentos con resultado significativo: ${formatNumber(reject(zUnits) * 100, 1)} % con el análisis correcto y ${formatNumber(reject(zNaive) * 100, 1)} % con el incorrecto.`;

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Unidades experimentales', value: String(nUnits) },
        { label: 'Observaciones totales', value: String(nUnits * per) },
        {
          label: 'Efecto estimado',
          value: `${f(analysis.estimate)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        {
          label: `Error estándar con ${pluralize(config.nombreUnidad.toLowerCase())}`,
          value: f(analysis.seUnits),
          color: DATA_COLORS.secondary,
        },
        {
          label: `Error estándar con ${pluralize(config.nombreObservacion.toLowerCase())}`,
          value: f(analysis.seNaive),
        },
        { label: 'Experimentos repetidos', value: String(trials.count) },
        {
          label: 'Significativos con el análisis correcto',
          value: `${formatNumber(reject(zUnits) * 100, 1)} %`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Significativos con el análisis incorrecto',
          value: `${formatNumber(reject(zNaive) * 100, 1)} %`,
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        {
          label: `${config.nombreObservacion} con tratamiento`,
          color: DATA_COLORS.secondary,
          shape: 'circle',
        },
        {
          label: `${config.nombreObservacion} de control`,
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
        {
          label: `Estadístico con ${pluralize(config.nombreUnidad.toLowerCase())} como unidad`,
          color: DATA_COLORS.secondary,
        },
        {
          label: `Estadístico con ${pluralize(config.nombreObservacion.toLowerCase())} como unidad`,
          color: DATA_COLORS.text,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.42}
        minHeight={220}
        maxHeight={320}
        margins={{ left: 56, bottom: 30, top: 12, right: 12 }}
      >
        {(box) => {
          const all = data.units.flat();
          const y = scaleLinear()
            .domain([Math.min(...all), Math.max(...all)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const width = box.inner.width / nUnits;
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
              {data.units.map((obs, u) => {
                const color = data.treated[u] ? DATA_COLORS.secondary : DATA_COLORS.primary;
                const left = box.inner.left + u * width;
                const m = averageOf(obs);
                return (
                  <g key={u}>
                    <rect
                      x={left + 3}
                      y={box.inner.top}
                      width={width - 6}
                      height={box.inner.height}
                      rx={6}
                      fill={color}
                      fillOpacity={0.06}
                      stroke={color}
                      strokeOpacity={0.4}
                    />
                    <g aria-hidden="true">
                      {obs.map((v, i) => (
                        <circle
                          key={i}
                          cx={left + width / 2 + (((i * 5) % 17) - 8) * (width / 40)}
                          cy={y(v)}
                          r={2.5}
                          fill={color}
                          fillOpacity={0.7}
                        />
                      ))}
                    </g>
                    <line
                      x1={left + 6}
                      x2={left + width - 6}
                      y1={y(m)}
                      y2={y(m)}
                      stroke={color}
                      strokeWidth={3}
                    />
                    <text
                      x={left + width / 2}
                      y={box.inner.top + box.inner.height + 16}
                      textAnchor="middle"
                      className={styles.labelMuted}
                    >
                      {u + 1}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={zUnits}
        compare={zNaive}
        domain={Z_DOMAIN}
        band={{ from: -CRITICAL, to: CRITICAL, color: DATA_COLORS.positive }}
        markers={[{ value: 0, label: 'sin efecto', color: DATA_COLORS.primary }]}
        label={`Estadísticos de prueba en ${trials.count} experimentos`}
        axisLabel="Estadístico de prueba en escala normal (franja: no significativo al 5 %)"
      />
    </VizFrame>
  );
}
