import { scaleLinear } from 'd3-scale';
import { pluralize } from '../../../lib/format/plural.ts';
import { useCallback, useMemo } from 'react';
import { nestedComponents, nestedData } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { FitText } from '../../shared/FitText.tsx';
import { estimateWidth } from '../../shared/textFit.ts';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import type { NestedConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, pilotDomain, useRepeatedTrials } from './useRepeatedTrials.ts';

const DEFAULT_REPETITIONS = 300;

/** A nested design: subgroups inside groups and replicates inside subgroups, with variance components. */
export function NestedView({
  config,
  title,
  conceptId,
}: {
  config: NestedConfig;
  title: string;
  conceptId: string;
}) {
  const [gName, sName, rName] = config.nombres;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'sdGrupo',
        label: `Variación entre ${pluralize(gName.toLowerCase())}`,
        symbol: 'σ_A',
        min: 0,
        max: Math.max(1, config.sdGrupo * 3),
        step: Math.max(0.05, config.sdGrupo / 20),
        default: config.sdGrupo,
        digits: 2,
      },
      {
        type: 'number',
        key: 'sdSub',
        label: `Variación entre ${pluralize(sName.toLowerCase())} del mismo ${gName.toLowerCase()}`,
        symbol: 'σ_B',
        min: 0,
        max: Math.max(1, config.sdSubgrupo * 3),
        step: Math.max(0.05, config.sdSubgrupo / 20),
        default: config.sdSubgrupo,
        digits: 2,
      },
    ],
    [gName, sName, config.sdGrupo, config.sdSubgrupo],
  );
  const parameters = useParameters(definitions);
  const sdA = Number(parameters.values.sdGrupo);
  const sdB = Number(parameters.values.sdSub);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const simulate = useCallback(
    (random: Random) =>
      nestedData(
        {
          groups: config.grupos,
          subgroupsPerGroup: config.subgrupos,
          replicates: config.replicas,
          groupSd: sdA,
          subgroupSd: sdB,
          errorSd: config.sdError,
          base: config.base,
        },
        random,
      ),
    [config.grupos, config.subgrupos, config.replicas, sdA, sdB, config.sdError, config.base],
  );
  const measure = useCallback((v: number[][][]) => {
    const c = nestedComponents(v);
    return [c.group, c.subgroup, c.error];
  }, []);
  const trials = useRepeatedTrials({
    key: `${sdA}|${sdB}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const domain = useMemo(() => {
    const [, hi] = pilotDomain(seed.seed, simulate, measure, [
      sdA ** 2,
      sdB ** 2,
      config.sdError ** 2,
    ]);
    return [0, hi] as [number, number];
  }, [seed.seed, simulate, measure, sdA, sdB, config.sdError]);
  const values = trials.current;
  const c = nestedComponents(values);
  const f = (v: number) => formatNumber(v, 3);
  const total = c.group + c.subgroup + c.error;
  const header = `\\hat{\\sigma}^2_A = ${f(c.group)},\\quad \\hat{\\sigma}^2_{B(A)} = ${f(c.subgroup)},\\quad \\hat{\\sigma}^2 = ${f(c.error)}`;
  const description =
    `${config.grupos} ${pluralize(gName.toLowerCase())} con ${config.subgrupos} ${pluralize(sName.toLowerCase())} cada uno y ${config.replicas} ${pluralize(rName.toLowerCase())} por ${sName.toLowerCase()}. ` +
    `Componentes de varianza estimados: ${f(c.group)} entre ${pluralize(gName.toLowerCase())}, ${f(c.subgroup)} entre ${pluralize(sName.toLowerCase())} y ${f(c.error)} de ${rName.toLowerCase()}.`;
  const groupSeries = trials.series[0] ?? [];
  const subSeries = trials.series[1] ?? [];
  const unit = config.unidad ? ` ${config.unidad}` : '';

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: `Varianza entre ${pluralize(gName.toLowerCase())} (real ${f(sdA ** 2)})`,
          value: f(c.group),
          color: DATA_COLORS.secondary,
        },
        {
          label: `Varianza entre ${pluralize(sName.toLowerCase())} (real ${f(sdB ** 2)})`,
          value: f(c.subgroup),
          color: DATA_COLORS.text,
        },
        {
          label: `Varianza de ${rName.toLowerCase()} (real ${f(config.sdError ** 2)})`,
          value: f(c.error),
        },
        {
          label: `Proporción de la variación debida a ${pluralize(gName.toLowerCase())}`,
          value: `${formatNumber((c.group / (total || 1)) * 100, 1)} %`,
        },
        { label: 'Repeticiones del estudio', value: String(trials.count) },
        {
          label: `Promedio de la varianza entre ${pluralize(gName.toLowerCase())}`,
          value: f(averageOf(groupSeries)),
        },
      ]}
      legend={[
        ...Array.from({ length: config.grupos }, (_, g) => ({
          label: `${gName} ${g + 1}`,
          color: seriesColor(g),
          shape: 'circle' as const,
        })),
        { label: `Media de cada ${sName.toLowerCase()}`, color: DATA_COLORS.text, shape: 'line' },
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
          const all = values.flat(2);
          const y = scaleLinear()
            .domain([Math.min(...all), Math.max(...all)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const groupWidth = box.inner.width / config.grupos;
          const subWidth = groupWidth / config.subgrupos;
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
              {values.map((group, g) => {
                const left = box.inner.left + g * groupWidth;
                const gm = averageOf(group.flat());
                return (
                  <g key={g}>
                    <rect
                      x={left + 2}
                      y={box.inner.top}
                      width={groupWidth - 4}
                      height={box.inner.height}
                      rx={6}
                      fill={seriesColor(g)}
                      fillOpacity={0.06}
                    />
                    <line
                      x1={left + 4}
                      x2={left + groupWidth - 4}
                      y1={y(gm)}
                      y2={y(gm)}
                      stroke={seriesColor(g)}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                    />
                    {group.map((sub, s) => {
                      const sx = left + (s + 0.5) * subWidth;
                      return (
                        <g key={s} aria-hidden="true">
                          {sub.map((v, r) => (
                            <circle
                              key={r}
                              cx={sx + (r - (sub.length - 1) / 2) * 2.5}
                              cy={y(v)}
                              r={2.5}
                              fill={seriesColor(g)}
                            />
                          ))}
                          <line
                            x1={sx - subWidth * 0.3}
                            x2={sx + subWidth * 0.3}
                            y1={y(averageOf(sub))}
                            y2={y(averageOf(sub))}
                            stroke={DATA_COLORS.text}
                            strokeWidth={2}
                          />
                        </g>
                      );
                    })}
                    <FitText
                      x={left + groupWidth / 2}
                      y={box.inner.top + box.inner.height + 16}
                      // Narrow groups keep only their number, so neighboring labels never overlap.
                      text={
                        estimateWidth(`${gName} ${g + 1}`, 11) <= groupWidth - 4
                          ? `${gName} ${g + 1}`
                          : String(g + 1)
                      }
                      maxWidth={groupWidth - 4}
                      fontSize={11}
                      minFontSize={9}
                      maxLines={1}
                      className={styles.labelMuted}
                    />
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={groupSeries}
        compare={subSeries}
        domain={domain}
        markers={[
          {
            value: sdA ** 2,
            label: `real entre ${pluralize(gName.toLowerCase())}`,
            color: DATA_COLORS.secondary,
          },
          {
            value: sdB ** 2,
            label: `real entre ${pluralize(sName.toLowerCase())}`,
            color: DATA_COLORS.text,
            dashed: true,
          },
        ]}
        label={`Componentes de varianza estimados en ${trials.count} estudios`}
        axisLabel="Componente de varianza estimado"
      />
    </VizFrame>
  );
}
