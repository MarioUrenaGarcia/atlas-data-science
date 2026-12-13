import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  expectedExitTime,
  firstExit,
  hitUpperProbability,
  walkMaximumTail,
} from '../../../lib/stochastic/martingales.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { MartingaleCanvas, type ReferenceLine } from './MartingaleCanvas.tsx';
import styles from './MartingaleLab.module.css';
import type { ModeConfig } from './schema.ts';
import { SliceHistogram } from './SliceHistogram.tsx';
import { useReveal } from './useReveal.ts';

type Rule = ModeConfig<'paro-opcional'>['regla'];

const RULE_LABELS: Record<Rule, string> = {
  'tiempo-fijo': 'parar en un tiempo fijo',
  barreras: 'parar al llegar a +a o a −b',
  'ganar-uno': 'parar al ganar 1',
};

interface StoppingViewProps {
  title: string;
  config: ModeConfig<'paro-opcional'>;
  seed: number;
}

/**
 * Stopping rules applied to symmetric simple walks from 0. Each path is drawn
 * only until its stopping time, marked with a dot. With bounded rules the
 * average of the stopped values stays at M_0 = 0; the rule "stop when one
 * unit ahead" always stops at +1, at the price of an infinite expected time,
 * and the paths that have not stopped yet carry the compensating losses.
 */
export function StoppingView({ title, config, seed: initialSeed }: StoppingViewProps) {
  const rule = config.regla;
  const definitions = useMemo(() => {
    const list: ParameterDefinition[] = [];
    if (rule === 'barreras') {
      list.push(
        {
          type: 'number',
          key: 'a',
          label: 'Barrera superior',
          symbol: 'a',
          min: 1,
          max: 30,
          step: 1,
          default: config.a ?? 5,
        },
        {
          type: 'number',
          key: 'b',
          label: 'Barrera inferior (en valor absoluto)',
          symbol: 'b',
          min: 1,
          max: 30,
          step: 1,
          default: config.b ?? 5,
        },
      );
    }
    if (rule === 'tiempo-fijo') {
      list.push({
        type: 'number',
        key: 'tiempo',
        label: 'Tiempo de paro',
        symbol: 'T',
        min: 1,
        max: 400,
        step: 1,
        default: config.tiempo ?? 50,
      });
    }
    list.push(
      {
        type: 'number',
        key: 'horizonte',
        label: 'Horizonte de la simulación',
        symbol: 'H',
        min: 20,
        max: 2000,
        step: 10,
        default: config.horizonte ?? (rule === 'ganar-uno' ? 500 : 200),
      },
      {
        type: 'number',
        key: 'trayectorias',
        label: 'Trayectorias',
        symbol: 'K',
        min: 10,
        max: 400,
        step: 10,
        default: config.trayectorias ?? 200,
      },
    );
    return list;
  }, [rule, config.a, config.b, config.tiempo, config.horizonte, config.trayectorias]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const a = values.a ?? 5;
  const b = values.b ?? 5;
  const horizon = values.horizonte ?? 200;
  const fixedTime = Math.min(values.tiempo ?? 50, horizon);
  const count = values.trayectorias ?? 200;
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => {
      const path = new Float64Array(horizon + 1);
      for (let n = 1; n <= horizon; n += 1) {
        path[n] = (path[n - 1] ?? 0) + (random.bernoulli(0.5) ? 1 : -1);
      }
      return path;
    });
  }, [seed.seed, count, horizon]);
  const ends = useMemo(
    () =>
      paths.map((path) => {
        if (rule === 'tiempo-fijo') return fixedTime;
        if (rule === 'barreras') return firstExit(path, a, -b);
        return firstExit(path, 1, -Infinity);
      }),
    [paths, rule, fixedTime, a, b],
  );
  const colors = useMemo(
    () =>
      paths.map((path, index) => {
        const end = ends[index];
        if (end === null || end === undefined) return null;
        if (rule === 'tiempo-fijo') return DATA_COLORS.primary;
        return (path[end] ?? 0) > 0 ? DATA_COLORS.positive : DATA_COLORS.negative;
      }),
    [paths, ends, rule],
  );
  const { revealed, playback } = useReveal(
    `${seed.seed}|${rule}|${a}|${b}|${fixedTime}|${horizon}|${count}`,
    horizon + 1,
  );
  const n = revealed - 1;

  const stoppedValues: number[] = [];
  const runningValues: number[] = [];
  const all = paths.map((path, index) => {
    const end = ends[index];
    if (end !== null && end !== undefined && end <= n) {
      stoppedValues.push(path[end] ?? 0);
      return path[end] ?? 0;
    }
    runningValues.push(path[n] ?? 0);
    return path[n] ?? 0;
  });
  const average = (list: readonly number[]) =>
    list.length > 0 ? list.reduce((sum, value) => sum + value, 0) / list.length : Number.NaN;
  const overall = average(all);
  const stoppedMean = average(stoppedValues);
  const runningMean = average(runningValues);
  const stoppedShare = stoppedValues.length / Math.max(1, count);
  const upperShare =
    stoppedValues.filter((value) => value > 0).length / Math.max(1, stoppedValues.length);

  const references = useMemo<ReferenceLine[]>(() => {
    if (rule === 'barreras') {
      return [
        { value: a, color: DATA_COLORS.positive, label: `+a = ${a}` },
        { value: -b, color: DATA_COLORS.negative, label: `−b = −${b}` },
        { value: 0, color: DATA_COLORS.muted, dashed: true },
      ];
    }
    if (rule === 'ganar-uno') {
      return [
        { value: 1, color: DATA_COLORS.positive, label: 'meta +1' },
        { value: 0, color: DATA_COLORS.muted, dashed: true },
      ];
    }
    return [{ value: 0, color: DATA_COLORS.muted, dashed: true, label: 'M₀ = 0' }];
  }, [rule, a, b]);

  const spread = Math.ceil(3.2 * Math.sqrt(horizon));
  const yDomain: [number, number] =
    rule === 'barreras'
      ? [-b - 1, a + 1]
      : rule === 'ganar-uno'
        ? [-spread, Math.max(4, spread / 4)]
        : [-Math.ceil(3.2 * Math.sqrt(fixedTime)) - 1, Math.ceil(3.2 * Math.sqrt(fixedTime)) + 1];
  const histogramDomain: [number, number] = [yDomain[0] - 0.5, yDomain[1] + 0.5];

  const exactStopped = rule === 'ganar-uno' ? walkMaximumTail(n, 1) : null;
  const header =
    rule === 'ganar-uno'
      ? `\\bar{M}_{\\tau \\wedge ${n}} = ${formatNumber(overall, 3)}, \\qquad M_\\tau = 1 \\text{ en los } ${stoppedValues.length} \\text{ detenidos}, \\qquad P(\\tau \\le ${n}) = ${formatNumber(exactStopped ?? 0, 3)}`
      : rule === 'barreras'
        ? `\\bar{M}_{\\tau \\wedge ${n}} = ${formatNumber(overall, 3)} \\approx M_0 = 0, \\qquad P(M_\\tau = a) = \\frac{b}{a + b} = \\frac{${b}}{${a + b}} = ${formatNumber(hitUpperProbability(a, b), 3)}`
        : `\\bar{M}_{\\tau \\wedge ${n}} = \\frac{1}{${count}}\\sum_{k} M^{(k)}_{${Math.min(n, fixedTime)}} = ${formatNumber(overall, 3)} \\approx M_0 = 0`;

  const description =
    `Regla: ${RULE_LABELS[rule]}. En n = ${n} se han detenido ${stoppedValues.length} de ${count} caminatas. ` +
    `El promedio de los valores detenidos o actuales es ${formatNumber(overall, 3)}; ` +
    `entre las detenidas, ${formatNumber(stoppedMean, 3)}; entre las que siguen, ${formatNumber(runningMean, 3)}.`;

  const readouts = [
    { label: 'Tiempo n', value: String(n) },
    { label: 'Detenidas', value: `${stoppedValues.length} de ${count}` },
    {
      label: 'Promedio de M en τ ∧ n (todas)',
      value: formatNumber(overall, 3),
      color: DATA_COLORS.highlight,
    },
    { label: 'Promedio de M_τ (detenidas)', value: formatNumber(stoppedMean, 3) },
    { label: 'Promedio de Mₙ (sin detenerse)', value: formatNumber(runningMean, 3) },
  ];
  if (rule === 'barreras') {
    readouts.push(
      {
        label: 'Detenidas arriba / P exacta b/(a+b)',
        value: `${formatNumber(upperShare, 3)} / ${formatNumber(hitUpperProbability(a, b), 3)}`,
      },
      { label: 'E[τ] = ab', value: String(expectedExitTime(a, b)) },
    );
  }
  if (rule === 'ganar-uno') {
    readouts.push({
      label: 'Fracción detenida / P(τ ≤ n) exacta',
      value: `${formatNumber(stoppedShare, 3)} / ${formatNumber(exactStopped ?? 0, 3)}`,
    });
  }

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={readouts}
      legend={[
        {
          label: rule === 'tiempo-fijo' ? 'Trayectoria detenida' : 'Detenida arriba',
          color: rule === 'tiempo-fijo' ? DATA_COLORS.primary : DATA_COLORS.positive,
          shape: 'line',
        },
        ...(rule === 'barreras'
          ? [{ label: 'Detenida abajo', color: DATA_COLORS.negative, shape: 'line' as const }]
          : []),
        { label: 'Aún sin detenerse', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Instante de paro τ', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        ends={ends}
        colors={colors}
        horizon={horizon}
        yDomain={yDomain}
        references={references}
        markEnds
        label={description}
        xLabel="tiempo n"
      />
      <p className={styles.panelTitle}>Valores M en τ ∧ n de todas las trayectorias</p>
      <SliceHistogram
        values={all}
        domain={histogramDomain}
        lattice={{ spacing: 1, origin: 0 }}
        markers={[
          { value: 0, color: DATA_COLORS.muted, dashed: true },
          { value: Number.isFinite(overall) ? overall : 0, color: DATA_COLORS.highlight },
        ]}
        label={`Histograma de los valores detenidos o actuales. ${description}`}
        axisLabel="valor de M"
        aspect={0.28}
      />
    </VizFrame>
  );
}
