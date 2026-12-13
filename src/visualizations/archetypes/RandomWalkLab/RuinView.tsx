import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import {
  absorbingDistribution,
  expectedRuinDuration,
  ruinProbability,
} from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import styles from './RandomWalkLab.module.css';

const SWEEP_SECONDS = 10;
const DRAWN_PATHS = 20;
/** The simulation stops once almost every player is absorbed; this caps the remaining mass. */
const SURVIVAL_TOLERANCE = 1e-3;

interface RuinViewProps {
  title: string;
  capital: number;
  target: number;
  p: number;
  players: number;
  seed: number;
}

/**
 * The gambler's ruin as a process: many players start with capital k and
 * bet one unit at a time until they reach 0 or the target N. The capital
 * distribution after n bets drains into the two absorbing barriers; the
 * fractions absorbed at each barrier and the mean duration converge to the
 * exact ruin probability and expected duration, shown also as functions of k.
 */
export function RuinView({
  title,
  capital,
  target: initialTarget,
  p: initialP,
  players: initialPlayers,
  seed: initialSeed,
}: RuinViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'capital',
          label: 'Capital inicial',
          symbol: 'k',
          min: 1,
          max: 29,
          step: 1,
          default: capital,
        },
        {
          type: 'number',
          key: 'meta',
          label: 'Meta',
          symbol: 'N',
          min: 2,
          max: 30,
          step: 1,
          default: initialTarget,
        },
        {
          type: 'number',
          key: 'p',
          label: 'Probabilidad de ganar cada apuesta',
          symbol: 'p',
          min: 0.05,
          max: 0.95,
          step: 0.01,
          digits: 2,
          default: initialP,
        },
        {
          type: 'number',
          key: 'jugadores',
          label: 'Jugadores',
          symbol: 'K',
          min: 20,
          max: 2000,
          step: 10,
          default: initialPlayers,
        },
      ]),
    [capital, initialTarget, initialP, initialPlayers],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values;
  const target = values.meta;
  const k = Math.min(values.capital, target - 1);
  const { p, jugadores: count } = values;

  // Horizon long enough that the probability of still playing is below the tolerance.
  const horizon = useMemo(() => {
    let steps = 1;
    while (steps < 20000) {
      const distribution = absorbingDistribution(k, target, p, steps);
      const alive = 1 - (distribution[0] ?? 0) - (distribution[target] ?? 0);
      if (alive < SURVIVAL_TOLERANCE) return steps;
      steps = Math.ceil(steps * 1.25) + 1;
    }
    return steps;
  }, [k, target, p]);

  const seed = useSeed(initialSeed);
  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => {
      const path = new Int32Array(horizon + 1);
      path[0] = k;
      for (let i = 1; i <= horizon; i += 1) {
        const previous = path[i - 1] ?? 0;
        path[i] =
          previous <= 0 || previous >= target
            ? previous
            : previous + (random.bernoulli(p) ? 1 : -1);
      }
      return path;
    });
  }, [count, horizon, k, target, p, seed.seed]);
  const absorption = useMemo(
    () =>
      paths.map((path) => {
        for (let i = 0; i < path.length; i += 1)
          if ((path[i] ?? 0) === 0 || (path[i] ?? 0) === target) return i;
        return -1;
      }),
    [paths, target],
  );
  const { shown: n, playback } = useReveal(
    horizon,
    horizon / SWEEP_SECONDS,
    `${k}|${target}|${p}|${count}|${seed.seed}`,
    0,
  );
  const times = useMemo(() => Float64Array.from({ length: horizon + 1 }, (_, i) => i), [horizon]);

  const exact = absorbingDistribution(k, target, p, n);
  const capitals = paths.map((path) => path[n] ?? 0);
  const bars = Array.from({ length: target + 1 }, (_, c) => ({
    x: c,
    value: capitals.filter((value) => value === c).length / count,
    exact: exact[c] ?? 0,
    color: c === 0 ? DATA_COLORS.negative : c === target ? DATA_COLORS.positive : undefined,
  }));
  const ruined = capitals.filter((value) => value === 0).length / count;
  const won = capitals.filter((value) => value === target).length / count;
  const durations = absorption.filter((d) => d >= 0 && d <= n);
  const ruinCurve = Array.from({ length: target + 1 }, (_, c) => ({
    x: c,
    y: ruinProbability(c, target, p),
  }));
  const durationCurve = Array.from({ length: target + 1 }, (_, c) => ({
    x: c,
    y: expectedRuinDuration(c, target, p),
  }));
  const maxDuration = Math.max(1, ...durationCurve.map(({ y }) => y));
  const q = ruinProbability(k, target, p);
  const expectedDuration = expectedRuinDuration(k, target, p);

  const description =
    `${count} jugadores con capital inicial ${k}, meta ${target} y p = ${formatNumber(p, 2)}. Tras ${n} apuestas, ${formatNumber(ruined, 3)} se arruinaron y ${formatNumber(won, 3)} llegaron a la meta. ` +
    `Probabilidad exacta de ruina ${formatNumber(q, 3)} y duración esperada ${formatNumber(expectedDuration, 1)} apuestas.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Apuestas n', value: `${n} de ${horizon}` },
        {
          label: 'Fracción arruinada',
          value: formatNumber(ruined, 3),
          color: DATA_COLORS.negative,
        },
        { label: 'Probabilidad de ruina exacta', value: formatNumber(q, 4) },
        {
          label: 'Fracción que llegó a la meta',
          value: formatNumber(won, 3),
          color: DATA_COLORS.positive,
        },
        {
          label: 'Duración media de los terminados',
          value: durations.length > 0 ? formatNumber(mean(durations), 1) : 'sin datos',
        },
        { label: 'Duración esperada exacta', value: formatNumber(expectedDuration, 1) },
      ]}
      legend={[
        { label: 'Capital de algunos jugadores', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Ruina (capital 0)', color: DATA_COLORS.negative },
        { label: 'Meta (capital N)', color: DATA_COLORS.positive },
        {
          label: 'Probabilidad exacta del capital en n',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
      ]}
      description={description}
    >
      <FormulaLine
        tex={
          Math.abs(p - 0.5) < 1e-9
            ? `q_{${k}} = 1 - \\frac{${k}}{${target}} = ${formatNumber(q, 4)}, \\qquad \\mathbb{E}[D_{${k}}] = ${k}(${target} - ${k}) = ${formatNumber(expectedDuration, 1)}`
            : `q_{${k}} = \\frac{r^{${k}} - r^{${target}}}{1 - r^{${target}}},\\ r = \\tfrac{${formatNumber(1 - p, 2)}}{${formatNumber(p, 2)}} \\ \\Rightarrow\\ q_{${k}} = ${formatNumber(q, 4)}, \\qquad \\mathbb{E}[D_{${k}}] = ${formatNumber(expectedDuration, 1)}`
        }
      />
      <ProcessCanvas
        times={times}
        paths={paths.slice(0, DRAWN_PATHS)}
        revealed={n + 1}
        yDomain={[-1.5, target + 1.5]}
        label={`Capital de ${Math.min(DRAWN_PATHS, count)} jugadores hasta la apuesta ${n}`}
        xLabel="n (apuestas)"
        levels={[
          { y: 0, color: DATA_COLORS.negative, label: 'ruina' },
          { y: target, color: DATA_COLORS.positive, label: 'meta' },
        ]}
        aspect={0.32}
        maxHeight={260}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Capital después de {n} apuestas</p>
          <DiscreteBars
            bars={bars}
            domain={[0, target]}
            label={`Distribución del capital después de ${n} apuestas`}
            xLabel="capital"
            aspect={0.6}
            minTop={0.1}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Ruina y duración según el capital inicial</p>
          <SeriesChart
            series={[
              { points: ruinCurve, color: DATA_COLORS.negative, width: 2 },
              {
                points: durationCurve.map(({ x, y }) => ({ x, y: y / maxDuration })),
                color: DATA_COLORS.tertiary,
                width: 2,
                dashed: true,
              },
            ]}
            xDomain={[0, target]}
            yDomain={[0, 1]}
            label={`Probabilidad de ruina y duración esperada relativa como funciones del capital inicial; el capital ${k} está marcado`}
            xLabel="capital inicial"
            aspect={0.6}
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                <circle cx={x(k)} cy={y(q)} r={5} fill={DATA_COLORS.negative} />
                <circle
                  cx={x(k)}
                  cy={y(expectedDuration / maxDuration)}
                  r={5}
                  fill={DATA_COLORS.tertiary}
                />
              </g>
            )}
          </SeriesChart>
          <p className={styles.caption}>
            Línea continua: probabilidad de ruina. Punteada: duración esperada dividida entre su
            máximo ({formatNumber(maxDuration, 1)}).
          </p>
        </div>
      </div>
    </VizFrame>
  );
}
