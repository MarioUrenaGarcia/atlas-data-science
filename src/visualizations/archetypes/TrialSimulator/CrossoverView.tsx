import { scaleLinear } from 'd3-scale';
import { useCallback, useMemo } from 'react';
import {
  crossoverEstimate,
  crossoverTrial,
  type CrossoverSubject,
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
import { FitText } from '../../shared/FitText.tsx';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import type { CrossoverConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, pilotDomain, sdOf, useRepeatedTrials } from './useRepeatedTrials.ts';

const DEFAULT_REPETITIONS = 300;

// Period labels sit 0.6 of a panel apart within a sequence and 0.4 across sequences.
const PERIOD_LABEL_SHARE = 0.34;
const LARGE_SPAN = 5;
const COARSE_STEP = 0.25;
const FINE_STEP = 0.05;

/** Two-sequence, two-period crossover: each subject receives both treatments, in random order. */
export function CrossoverView({
  config,
  title,
  conceptId,
}: {
  config: CrossoverConfig;
  title: string;
  conceptId: string;
}) {
  // A whole-number range with a round step keeps typical values such as -4 reachable.
  const span = Math.max(2, Math.ceil(Math.abs(config.efecto) * 1.5));
  const step = span >= LARGE_SPAN ? COARSE_STEP : FINE_STEP;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'arrastre',
        label: 'Efecto de arrastre del primer periodo',
        symbol: 'λ',
        min: -span,
        max: span,
        step,
        default: config.arrastre,
        digits: 2,
      },
    ],
    [span, step, config.arrastre],
  );
  const parameters = useParameters(definitions);
  const carryover = Number(parameters.values.arrastre);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const simulate = useCallback(
    (random: Random) =>
      crossoverTrial(
        {
          perSequence: config.porSecuencia,
          effect: config.efecto,
          periodEffect: config.efectoPeriodo,
          carryover,
          between: config.entreSujetos,
          within: config.dentro,
          base: config.base,
        },
        random,
      ),
    [
      config.porSecuencia,
      config.efecto,
      config.efectoPeriodo,
      carryover,
      config.entreSujetos,
      config.dentro,
      config.base,
    ],
  );
  const measure = useCallback((d: CrossoverSubject[]) => [crossoverEstimate(d)], []);
  const trials = useRepeatedTrials({
    key: `${carryover}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const domain = useMemo(
    () => pilotDomain(seed.seed, simulate, measure, [config.efecto, config.efecto - span / 2]),
    [seed.seed, simulate, measure, config.efecto, span],
  );
  const subjects = trials.current;
  const diff = (s: CrossoverSubject) => s.period2 - s.period1;
  const dAB = averageOf(subjects.filter((s) => s.sequence === 'AB').map(diff));
  const dBA = averageOf(subjects.filter((s) => s.sequence === 'BA').map(diff));
  const estimate = (dAB - dBA) / 2;
  const [nameA, nameB] = config.tratamientos;
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const header = `\\hat{\\tau} = \\frac{\\bar{d}_{AB} - \\bar{d}_{BA}}{2} = \\frac{${f(dAB)} - (${f(dBA)})}{2} = ${f(estimate)}\\quad (\\tau = ${f(config.efecto)},\\ \\lambda = ${f(carryover)})`;
  const description =
    `Diseño cruzado con ${config.porSecuencia} sujetos por secuencia. Diferencia media del periodo 2 menos el 1: ${f(dAB)} en la secuencia AB y ${f(dBA)} en la BA. ` +
    `Efecto estimado ${f(estimate)}; efecto real ${f(config.efecto)}; arrastre ${f(carryover)}.`;
  const estimates = trials.series[0] ?? [];

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Efecto real', value: `${f(config.efecto)}${unit}`, color: DATA_COLORS.primary },
        { label: 'Efecto estimado', value: `${f(estimate)}${unit}`, color: DATA_COLORS.highlight },
        { label: 'Efecto del periodo', value: `${f(config.efectoPeriodo)}${unit}` },
        {
          label: 'Sesgo esperado por arrastre',
          value: `${f(-carryover / 2)}${unit}`,
          color: DATA_COLORS.negative,
        },
        { label: 'Ensayos repetidos', value: String(trials.count) },
        {
          label: 'Promedio de las estimaciones',
          value: f(averageOf(estimates)),
          color: DATA_COLORS.secondary,
        },
        { label: 'Error estándar observado', value: f(sdOf(estimates)) },
      ]}
      legend={[
        {
          label: `Secuencia AB: ${nameA} y luego ${nameB}`,
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        {
          label: `Secuencia BA: ${nameB} y luego ${nameA}`,
          color: DATA_COLORS.secondary,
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
        maxHeight={340}
        margins={{ left: 56, bottom: 58, top: 12, right: 16 }}
      >
        {(box) => {
          const all = subjects.flatMap((s) => [s.period1, s.period2]);
          const y = scaleLinear()
            .domain([Math.min(...all), Math.max(...all)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const panel = box.inner.width / 2;
          const x = (seq: number, period: number) =>
            box.inner.left + seq * panel + panel * (period === 1 ? 0.2 : 0.8);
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
              {(['AB', 'BA'] as const).map((seq, k) => {
                const color = k === 0 ? DATA_COLORS.primary : DATA_COLORS.secondary;
                const group = subjects.filter((s) => s.sequence === seq);
                const first = seq === 'AB' ? nameA : nameB;
                const second = seq === 'AB' ? nameB : nameA;
                return (
                  <g key={seq}>
                    <g aria-hidden="true">
                      {group.map((s, i) => (
                        <line
                          key={i}
                          x1={x(k, 1)}
                          x2={x(k, 2)}
                          y1={y(s.period1)}
                          y2={y(s.period2)}
                          stroke={color}
                          strokeOpacity={0.35}
                        />
                      ))}
                    </g>
                    <line
                      x1={x(k, 1)}
                      x2={x(k, 2)}
                      y1={y(averageOf(group.map((s) => s.period1)))}
                      y2={y(averageOf(group.map((s) => s.period2)))}
                      stroke={color}
                      strokeWidth={4}
                    />
                    <FitText
                      x={x(k, 1)}
                      y={box.inner.top + box.inner.height + 10}
                      text={`P1: ${first}`}
                      maxWidth={panel * PERIOD_LABEL_SHARE}
                      fontSize={11}
                      minFontSize={9}
                      maxLines={3}
                      verticalAlign="top"
                      className={styles.labelMuted}
                    />
                    <FitText
                      x={x(k, 2)}
                      y={box.inner.top + box.inner.height + 10}
                      text={`P2: ${second}`}
                      maxWidth={panel * PERIOD_LABEL_SHARE}
                      fontSize={11}
                      minFontSize={9}
                      maxLines={3}
                      verticalAlign="top"
                      className={styles.labelMuted}
                    />
                    <text
                      x={box.inner.left + k * panel + panel / 2}
                      y={box.inner.top + 12}
                      textAnchor="middle"
                      className={styles.label}
                    >{`Secuencia ${seq}`}</text>
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={estimates}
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
        label={`Estimaciones en ${trials.count} ensayos`}
        axisLabel={`Efecto estimado de ${nameB}${unit ? ` (${config.unidad})` : ''}`}
      />
    </VizFrame>
  );
}
