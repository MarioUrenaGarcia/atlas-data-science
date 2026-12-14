import { useMemo } from 'react';
import { binomial, standardNormalCdf } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { brownianPath, embeddedWalk, walkAtGrid } from '../../../lib/stochastic/brownian.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binMasses, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './BrownianLimit.module.css';

/** Fine Brownian path: 2^19 steps over [0, 2.5], far finer than the smallest walk step. */
const FINE_STEPS = 2 ** 19;
const PATH_HORIZON = 2.5;
const FINE_DT = PATH_HORIZON / FINE_STEPS;
const UNIT_INDEX = Math.round(1 / FINE_DT);
/** Animation substeps used to draw each walk from left to right. */
const SUBSTEPS = 24;
const SUBSTEPS_PER_SECOND = 24;
const WINDOW: [number, number] = [-4, 4];

interface Level {
  n: number;
  /** S^(n)(k / n) for k = 0..n. */
  values: Float64Array;
  /** sup over t in [0, 1] of |S^(n)(t) - W_t|. */
  distance: number;
  /** Kolmogorov distance between the law of S^(n)(1) and N(0, 1). */
  kolmogorov: number;
}

function kolmogorovDistance(n: number): number {
  const law = binomial(n, 0.5);
  let cumulative = 0;
  let best = 0;
  for (let k = 0; k <= n; k += 1) {
    const z = (2 * k - n) / Math.sqrt(n);
    const phi = standardNormalCdf(z);
    best = Math.max(best, Math.abs(cumulative - phi));
    cumulative += law.pmf(k);
    best = Math.max(best, Math.abs(cumulative - phi));
  }
  return best;
}

interface RefinementViewProps {
  title: string;
  maxLevel: number;
  seed: number;
}

/**
 * One Brownian path and, embedded in it, simple random walks with steps of
 * size 1 / sqrt(n): each step is the first time the path moves that far from
 * the walk. Plotted at times k / n (Donsker's rescaling), every walk is an
 * ordinary fair walk, and as n doubles the staircases close in on the path.
 */
export function RefinementView({ title, maxLevel, seed: initialSeed }: RefinementViewProps) {
  const seed = useSeed(initialSeed);
  const path = useMemo(
    () => brownianPath(FINE_STEPS, PATH_HORIZON, new Random(seed.seed)),
    [seed.seed],
  );
  const levels = useMemo<Level[]>(
    () =>
      Array.from({ length: maxLevel + 1 }, (_, level) => {
        const n = 2 ** level;
        const walk = embeddedWalk(path, PATH_HORIZON, 1 / Math.sqrt(n));
        const values = Float64Array.from({ length: n + 1 }, (_, k) => walkAtGrid(walk, k / n, n));
        let distance = 0;
        for (let i = 0; i <= UNIT_INDEX; i += 1) {
          const k = Math.min(n, Math.floor(i * FINE_DT * n + 1e-9));
          distance = Math.max(distance, Math.abs((values[k] ?? 0) - (path[i] ?? 0)));
        }
        return { n, values, distance, kolmogorov: kolmogorovDistance(n) };
      }),
    [path, maxLevel],
  );

  const total = (maxLevel + 1) * SUBSTEPS;
  const { index: tick, playback } = useStepTimeline({
    count: total,
    rate: SUBSTEPS_PER_SECOND,
    resetKey: `${seed.seed}|${maxLevel}`,
  });

  const stage = Math.min(maxLevel, Math.floor(tick / SUBSTEPS));
  const fraction = tick >= total ? 1 : (tick - stage * SUBSTEPS) / SUBSTEPS;
  const current = levels[stage] ?? levels[0];
  const n = current?.n ?? 1;
  const shown = Math.max(1, Math.ceil(fraction * n)) + 1;
  const completed = levels.slice(0, fraction >= 1 ? stage + 1 : stage);

  const w1 = path[UNIT_INDEX] ?? 0;
  const s1 = current?.values[n] ?? 0;
  const yMax = useMemo(() => {
    let best = 1;
    for (let i = 0; i <= UNIT_INDEX; i += 64) best = Math.max(best, Math.abs(path[i] ?? 0));
    for (const level of levels) for (const v of level.values) best = Math.max(best, Math.abs(v));
    return Math.ceil(best * 1.15 * 4) / 4;
  }, [path, levels]);

  const series = useMemo<CanvasSeries[]>(
    () => [
      {
        values: path.subarray(0, UNIT_INDEX + 1),
        x0: 0,
        dx: FINE_DT,
        color: DATA_COLORS.neutral,
        width: 1,
        alpha: 0.9,
      },
      {
        values: current?.values ?? new Float64Array(1),
        x0: 0,
        dx: 1 / n,
        count: shown,
        color: DATA_COLORS.primary,
        width: 2,
        step: true,
      },
    ],
    [path, current, n, shown],
  );

  const bins = makeBins(WINDOW[0], WINDOW[1], {
    spacing: 2 / Math.sqrt(n),
    origin: (n % 2) / Math.sqrt(n),
  });
  const law = binomial(n, 0.5);
  const masses = Array.from({ length: n + 1 }, (_, k) => ({
    z: (2 * k - n) / Math.sqrt(n),
    mass: law.pmf(k),
  }));
  const densities = binMasses(masses, bins);
  const normalCurve = useMemo(
    () => [
      {
        f: (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI),
        color: DATA_COLORS.tertiary,
      },
    ],
    [],
  );

  const distancePoints = completed.map((level) => ({ x: level.n, y: level.distance }));
  const nMax = 2 ** maxLevel;

  const description =
    `Caminata con n = ${n} pasos de tamaño ${formatNumber(1 / Math.sqrt(n), 3)} incrustada en una trayectoria browniana fija. ` +
    `En t = 1 la caminata vale ${formatNumber(s1, 3)} y la trayectoria ${formatNumber(w1, 3)}; ` +
    `la mayor distancia entre ambas en [0, 1] es ${formatNumber(current?.distance ?? 0, 3)}. ` +
    `La distribución exacta de la caminata en t = 1 está a distancia de Kolmogorov ${formatNumber(current?.kolmogorov ?? 0, 3)} de la normal estándar.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Número de pasos n', value: String(n) },
        { label: 'Tamaño del paso 1/√n', value: formatNumber(1 / Math.sqrt(n), 4) },
        { label: 'Caminata en t = 1', value: formatNumber(s1, 3), color: DATA_COLORS.primary },
        { label: 'Trayectoria W₁', value: formatNumber(w1, 3), color: DATA_COLORS.neutral },
        {
          label: 'Distancia máxima en [0, 1]',
          value: formatNumber(current?.distance ?? 0, 3),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Distancia de Kolmogorov a la normal en t = 1',
          value: formatNumber(current?.kolmogorov ?? 0, 4),
        },
      ]}
      legend={[
        { label: 'Trayectoria browniana W', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Caminata reescalada', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Ley exacta de la caminata en t = 1', color: DATA_COLORS.secondary },
        { label: 'Densidad normal estándar', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`n = ${n}:\\quad S^{(${n})}(t) = \\frac{S_{\\lfloor ${n} t \\rfloor}}{\\sqrt{${n}}},\\quad \\text{pasos de } \\pm ${formatNumber(1 / Math.sqrt(n), 4)},\\quad \\sup_{t \\le 1} \\big|S^{(${n})}(t) - W_t\\big| = ${formatNumber(current?.distance ?? 0, 3)}`}
      />
      <p className={styles.panelTitle}>Caminata reescalada dentro de una trayectoria browniana</p>
      <LineCanvas
        series={series}
        xDomain={[0, 1]}
        yDomain={[-yMax, yMax]}
        label={description}
        aspect={0.45}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Distancia máxima contra n</p>
          <SeriesChart
            series={[
              {
                points: distancePoints,
                color: DATA_COLORS.secondary,
                width: 2,
              },
              { points: distancePoints, color: DATA_COLORS.secondary, dots: true },
            ]}
            xDomain={[1, nMax]}
            yDomain={[0.01, 4]}
            logX
            logY
            xLabel="Número de pasos n"
            label={`Distancia máxima entre caminata y trayectoria para n de 1 a ${n}.`}
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Ley de la caminata en t = 1</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={densities}
            curves={normalCurve}
            domain={WINDOW}
            label={`Distribución exacta de S_n / √n con n = ${n} contra la normal estándar.`}
            axisLabel="Valor en t = 1"
            aspect={0.7}
          />
        </div>
      </div>
    </VizFrame>
  );
}
