import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ABTestSimulator.module.css';
import type { NoveltyConfig } from './schema.ts';
import { TimeChart } from './TimeChart.tsx';

const DAYS_PER_SECOND = 3;

/**
 * A treatment effect that changes over time: a novelty effect starts high and
 * fades, a primacy effect starts low while users adapt. The running estimate
 * converges to the long-run effect only after the transient has passed.
 */
export function NoveltyView({
  config,
  title,
  conceptId,
}: {
  config: NoveltyConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'vida',
        label: 'Días para que la parte transitoria baje a 37 %',
        symbol: 'λ',
        min: 0.5,
        max: 20,
        step: 0.5,
        default: config.vidaMedia,
        digits: 1,
      },
    ],
    [config.vidaMedia],
  );
  const parameters = useParameters(definitions);
  const tau = Number(parameters.values.vida);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const truth = useMemo(
    () =>
      Array.from(
        { length: config.dias },
        (_, d) =>
          config.efectoFinal + (config.efectoInicial - config.efectoFinal) * Math.exp(-d / tau),
      ),
    [config.dias, config.efectoFinal, config.efectoInicial, tau],
  );
  const daily = useMemo(() => {
    const random = new Random(seed.seed + 7 * run);
    return truth.map((v) => v + config.ruido * random.normal());
  }, [truth, seed.seed, run, config.ruido]);
  const running = useMemo(
    () => daily.map((_, d) => daily.slice(0, d + 1).reduce((a, b) => a + b, 0) / (d + 1)),
    [daily],
  );
  const reducedMotion = useReducedMotion();
  const [shown, update] = useResettableState<number>(`${tau}|${seed.seed}|${run}`, () =>
    reducedMotion ? config.dias : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(config.dias, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: DAYS_PER_SECOND,
    done: shown >= config.dias,
  });
  const current = running[shown - 1] ?? 0;
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const header = `\\tau(t) = \\tau_\\infty + (\\tau_0 - \\tau_\\infty)\\,e^{-t/\\lambda} = ${f(config.efectoFinal)} + (${f(config.efectoInicial)} - ${f(config.efectoFinal)})\\,e^{-${shown - 1}/${formatNumber(tau, 1)}} = ${f(truth[shown - 1] ?? 0)}`;
  const description =
    `${config.tipo === 'novedad' ? 'Efecto de novedad' : 'Efecto de primacía'}: el efecto empieza en ${f(config.efectoInicial)} y tiende a ${f(config.efectoFinal)}. ` +
    `Tras ${shown} días, el promedio acumulado de los efectos diarios es ${f(current)}.`;
  const values = [...truth, ...daily, config.efectoFinal, 0];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo) * 0.1 || 1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Día', value: `${shown} de ${config.dias}` },
        {
          label: 'Efecto real ese día',
          value: `${f(truth[shown - 1] ?? 0)}${unit}`,
          color: DATA_COLORS.primary,
        },
        { label: 'Efecto observado ese día', value: `${f(daily[shown - 1] ?? 0)}${unit}` },
        {
          label: 'Estimación acumulada',
          value: `${f(current)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Efecto a largo plazo',
          value: `${f(config.efectoFinal)}${unit}`,
          color: DATA_COLORS.text,
        },
      ]}
      legend={[
        { label: 'Efecto real de cada día', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Efecto medido cada día', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Estimación acumulada desde el inicio',
          color: DATA_COLORS.highlight,
          shape: 'line',
        },
        { label: 'Efecto a largo plazo', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        {config.tipo === 'novedad'
          ? 'Los usuarios prueban lo nuevo por curiosidad y el efecto se desvanece'
          : 'Los usuarios tardan en acostumbrarse al cambio y el efecto aparece poco a poco'}
      </p>
      <TimeChart
        label={description}
        length={config.dias}
        yDomain={[lo - pad, hi + pad]}
        xLabel="Día del experimento"
        yLabel={`Efecto en ${config.metrica}`}
        references={[
          { value: config.efectoFinal, color: DATA_COLORS.text, label: 'largo plazo' },
          { value: 0, color: DATA_COLORS.muted },
        ]}
        series={[
          { values: daily.slice(0, shown), color: DATA_COLORS.neutral, width: 1.2 },
          { values: truth.slice(0, shown), color: DATA_COLORS.primary },
          { values: running.slice(0, shown), color: DATA_COLORS.highlight, width: 3 },
        ]}
      />
    </VizFrame>
  );
}
