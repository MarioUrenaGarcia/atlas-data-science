import { scaleLinear } from 'd3-scale';
import { useCallback, useMemo } from 'react';
import { average, beforeAfter } from '../../../lib/experiments/index.ts';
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
import { FitText } from '../../shared/FitText.tsx';
import { separate } from '../../shared/textFit.ts';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import type { ControlConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, pilotDomain, sdOf, useRepeatedTrials } from './useRepeatedTrials.ts';

// Each moment label may use 60 % of the width between the two columns of points.
const MOMENT_LABEL_SHARE = 0.6;
const END_LABEL_GAP = 15;

const DEFAULT_REPETITIONS = 300;

type Data = { treated: [number, number][]; control: [number, number][] };

/** Before and after measurements of a treated group and a control group. */
export function ControlView({
  config,
  title,
  conceptId,
}: {
  config: ControlConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'tendencia',
        label: 'Cambio que ocurre a todos sin tratamiento',
        min: -Math.abs(config.tendencia) * 3 - 5,
        max: Math.abs(config.tendencia) * 3 + 5,
        step: 0.5,
        default: config.tendencia,
        digits: 1,
      },
    ],
    [config.tendencia],
  );
  const parameters = useParameters(definitions);
  const trend = Number(parameters.values.tendencia);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const simulate = useCallback(
    (random: Random) =>
      beforeAfter(
        {
          perArm: config.porBrazo,
          effect: config.efecto,
          trend,
          noise: config.ruido,
          base: config.base,
        },
        random,
      ),
    [config.porBrazo, config.efecto, trend, config.ruido, config.base],
  );
  const change = (rows: [number, number][]) => average(rows.map(([a, b]) => b - a));
  const measure = useCallback(
    (d: Data) => [change(d.treated) - change(d.control), change(d.treated)],
    [],
  );
  const trials = useRepeatedTrials({
    key: `${trend}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const domain = useMemo(
    () => pilotDomain(seed.seed, simulate, measure, [config.efecto, 0]),
    [seed.seed, simulate, measure, config.efecto],
  );
  const d = trials.current;
  const cT = change(d.treated);
  const cC = change(d.control);
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const header = `\\hat{\\tau} = \\Delta_{\\text{trat}} - \\Delta_{\\text{ctrl}} = ${f(cT)} - (${f(cC)}) = ${f(cT - cC)}\\quad\\text{sin control: } \\Delta_{\\text{trat}} = ${f(cT)}`;
  const [m0, m1] = config.momentos;
  const description = `Grupo tratado: cambio promedio ${f(cT)}; grupo control: ${f(cC)}. Efecto estimado con control ${f(cT - cC)}; sin control se atribuiría todo el cambio ${f(cT)} al tratamiento. Efecto real ${f(config.efecto)}.`;
  const estimates = trials.series[0] ?? [];
  const naive = trials.series[1] ?? [];

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Efecto real del tratamiento',
          value: `${f(config.efecto)}${unit}`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Cambio del grupo tratado',
          value: `${f(cT)}${unit}`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Cambio del grupo control',
          value: `${f(cC)}${unit}`,
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Estimación con grupo control',
          value: `${f(cT - cC)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Promedio con control', value: f(averageOf(estimates)) },
        { label: 'Promedio sin control', value: f(averageOf(naive)) },
        { label: 'Error estándar con control', value: f(sdOf(estimates)) },
      ]}
      legend={[
        { label: 'Grupo tratado', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Grupo control', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Estimaciones con control', color: DATA_COLORS.secondary },
        { label: 'Antes y después sin control', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={340}
        margins={{ left: 56, bottom: 40, top: 12, right: 120 }}
      >
        {(box) => {
          const all = [...d.treated, ...d.control].flat();
          const y = scaleLinear()
            .domain([Math.min(...all), Math.max(...all)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const x = (k: number) => box.inner.left + (k === 0 ? 0.15 : 0.85) * box.inner.width;
          const groups = [
            { rows: d.treated, color: DATA_COLORS.secondary, name: 'tratado' },
            { rows: d.control, color: DATA_COLORS.tertiary, name: 'control' },
          ];
          // The two group names at the end of the lines are pushed apart when the lines end close together.
          const ends = groups.map((g) => y(average(g.rows.map((r) => r[1]))));
          const endLabelY = separate(ends, END_LABEL_GAP);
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
              <FitText
                x={x(0)}
                y={box.inner.top + box.inner.height + 14}
                text={m0}
                maxWidth={box.inner.width * MOMENT_LABEL_SHARE}
                fontSize={12}
                minFontSize={9}
                verticalAlign="top"
                className={styles.label}
              />
              <FitText
                x={x(1)}
                y={box.inner.top + box.inner.height + 14}
                text={m1}
                maxWidth={box.inner.width * MOMENT_LABEL_SHARE}
                fontSize={12}
                minFontSize={9}
                verticalAlign="top"
                className={styles.label}
              />
              {groups.map((g, gi) => (
                <g key={g.name}>
                  <g aria-hidden="true">
                    {g.rows.slice(0, 60).map(([a, b], i) => (
                      <line
                        key={i}
                        x1={x(0) + (gi - 0.5) * 10}
                        x2={x(1) + (gi - 0.5) * 10}
                        y1={y(a)}
                        y2={y(b)}
                        stroke={g.color}
                        strokeOpacity={0.18}
                      />
                    ))}
                  </g>
                  <line
                    x1={x(0)}
                    x2={x(1)}
                    y1={y(average(g.rows.map((r) => r[0])))}
                    y2={y(average(g.rows.map((r) => r[1])))}
                    stroke={g.color}
                    strokeWidth={4}
                  />
                  <text
                    x={x(1) + 10}
                    y={endLabelY[gi]}
                    dominantBaseline="middle"
                    className={styles.label}
                  >{`grupo ${g.name}`}</text>
                </g>
              ))}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={estimates}
        compare={naive}
        domain={domain}
        markers={[{ value: config.efecto, label: 'efecto real', color: DATA_COLORS.primary }]}
        label={`Estimaciones en ${trials.count} estudios`}
        axisLabel={`Efecto estimado${unit ? ` (${config.unidad})` : ''}`}
      />
    </VizFrame>
  );
}
